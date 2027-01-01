import { writeFileSync } from "node:fs";
import path from "node:path";
import type { CDPSession, Page } from "playwright";
import type { EventTiming, TimedEvent } from "../shared/harness.ts";
import { launchBenchBrowser } from "./browser.ts";
import {
	parseCliFilters,
	RESULTS_DIR,
	rotate,
	type ScenarioConfig,
	SELECT_STEPS,
	type TargetConfig,
} from "./config.ts";
import { writeStageMeta } from "./meta.ts";
import { startStaticServer } from "./server.ts";
import { type SummaryStats, summarize } from "./stats.ts";

export interface RuntimeMetric {
	ms: SummaryStats;
	/** Median animation frames waited for (`:paint` metrics only). */
	frames?: number;
	layoutCount?: number;
	recalcStyleCount?: number;
}

export type RuntimeResults = Record<
	string, // throttle ("1x" | "4x")
	Record<
		string, // targetId
		Record<string, RuntimeMetric> // metricKey
	>
>;

/**
 * Measures mount/unmount called directly inside the page through browser paint
 * (zero Playwright IPC overhead).
 */
async function measureMountOp(
	page: Page,
	op: "mount" | "unmount",
): Promise<number> {
	return page.evaluate(
		(method) =>
			new Promise<number>((resolve) => {
				const t0 = performance.now();
				window.__bench![method]();
				requestAnimationFrame(() => {
					const ch = new MessageChannel();
					ch.port1.onmessage = () =>
						resolve(Math.max(0, performance.now() - t0));
					ch.port2.postMessage(null);
				});
			}),
		op,
	);
}

/**
 * Measures a trusted Playwright interaction from its in-page capture-phase
 * event to (a) the DOM reaching the expected state and (b) that state's frame.
 */
async function measureEvent(
	page: Page,
	eventType: TimedEvent,
	checks: { dom: string; paint: string },
	trigger: () => Promise<void>,
): Promise<EventTiming> {
	await page.evaluate(
		({ type, dom, paint }) => {
			// Kept inline: tsx rewrites named functions in a way that breaks in-page.
			window.__eventPaint!.arm(
				type,
				new Function(`return (${dom})`) as () => boolean,
				new Function(`return (${paint})`) as () => boolean,
			);
		},
		{ type: eventType, ...checks },
	);
	await trigger();
	return page.evaluate(() => window.__eventPaint!.wait());
}

/**
 * Opened: rendered, visible, and holding focus. Some libraries move focus a
 * frame or two after showing the popup, and keyboard users wait for that too.
 */
function opened(selector: string) {
	const state = (layout: string) => `(() => {
		const el = document.querySelector('${selector}');
		const active = document.activeElement;
		if (!el || !active || active === document.body) return false;
		return (el.contains(active) || active.contains(el)) ${layout};
	})()`;
	return {
		dom: state(""),
		paint: state(
			`&& el.getBoundingClientRect().height > 0 && getComputedStyle(el).visibility === "visible"`,
		),
	};
}

/** Closed: removed or hidden, and focus is back on the trigger. */
function closed(selector: string, triggerTestId: string) {
	const state = (isHidden: string) => `(() => {
		const el = document.querySelector('${selector}');
		if (document.activeElement?.getAttribute("data-testid") !== "${triggerTestId}") return false;
		return !el || ${isHidden};
	})()`;
	return {
		dom: state(`Boolean(el.closest("[hidden]"))`),
		paint: state(`el.getBoundingClientRect().height === 0`),
	};
}
const same = (code: string) => ({ dom: code, paint: code });

// The styled control, not the native input: a native checkbox flips `checked`
// before the framework has rendered anything.
const SWITCH_0_OFF = `!document.querySelector('[data-testid="switch-toggle-0"]').matches('[data-checked], [data-state="checked"], [data-selected], [aria-checked="true"]')`;

function median(values: number[]): number {
	return summarize(values).median;
}

async function getLayoutCounters(cdp: CDPSession) {
	const { metrics } = await cdp.send("Performance.getMetrics");
	const byName = new Map(metrics.map((m) => [m.name, m.value]));
	return {
		layoutCount: byName.get("LayoutCount") ?? 0,
		recalcStyleCount: byName.get("RecalcStyleCount") ?? 0,
	};
}

const ACTIVE_OPTION_EXPR = `(
	document.querySelector('[role="option"][data-highlighted], [role="option"][data-focused], [role="option"][data-focus]') ??
	(document.activeElement?.getAttribute("role") === "option" ? document.activeElement : null)
)?.textContent?.trim() ?? ""`;

export async function runRuntimeBenchmarks(
	targets: TargetConfig[],
	scenarios: ScenarioConfig[],
	options: { quick?: boolean } = {},
): Promise<RuntimeResults> {
	const warmup = options.quick ? 2 : 5;
	const iterations = options.quick ? 10 : 20;
	const throttles = [1, 4];

	const server = await startStaticServer();
	const browser = await launchBenchBrowser();
	const browserVersion = browser.version();
	const results: RuntimeResults = {};

	try {
		for (const rate of throttles) {
			const rateKey = `${rate}x`;
			results[rateKey] = {};
			for (const t of targets) results[rateKey][t.id] = {};

			console.log(
				`\n[runtime ${rateKey}] warmup=${warmup}, iterations=${iterations} (in-page event-to-paint)`,
			);

			const samples: Record<string, Record<string, number[]>> = {};
			const counters: Record<
				string,
				Record<string, { layout: number[]; style: number[] }>
			> = {};

			const frames: Record<string, Record<string, number[]>> = {};

			const record = (
				targetId: string,
				metric: string,
				ms: number,
				layoutDelta?: number,
				styleDelta?: number,
			) => {
				samples[targetId] ??= {};
				samples[targetId][metric] ??= [];
				samples[targetId][metric].push(ms);
				if (layoutDelta !== undefined && styleDelta !== undefined) {
					counters[targetId] ??= {};
					counters[targetId][metric] ??= { layout: [], style: [] };
					counters[targetId][metric].layout.push(layoutDelta);
					counters[targetId][metric].style.push(styleDelta);
				}
			};

			const recordEvent = (
				targetId: string,
				metric: string,
				timing: EventTiming,
				layoutDelta?: number,
				styleDelta?: number,
			) => {
				record(targetId, `${metric}:dom`, timing.domMs);
				record(
					targetId,
					`${metric}:paint`,
					timing.paintMs,
					layoutDelta,
					styleDelta,
				);
				frames[targetId] ??= {};
				(frames[targetId][`${metric}:paint`] ??= []).push(timing.frames);
			};

			const openPage = async (url: string) => {
				const context = await browser.newContext();
				const page = await context.newPage();
				const cdp = await context.newCDPSession(page);
				await cdp.send("Performance.enable");
				if (rate > 1) {
					await cdp.send("Emulation.setCPUThrottlingRate", { rate });
				}
				await page.goto(url, { waitUntil: "load" });
				await page.waitForFunction(() => Boolean(window.__bench));
				return { context, page, cdp };
			};

			for (let iter = 0; iter < warmup + iterations; iter++) {
				const isMeasured = iter >= warmup;

				for (const target of rotate(targets, iter)) {
					// 1. switch-1000: cold mount + toggle 1st switch + unmount
					if (scenarios.some((s) => s.id === "switch-1000")) {
						const { context, page, cdp } = await openPage(
							`${server.url}/client/${target.id}/switch-1000/index.html?autorun=0`,
						);
						try {
							const c0 = await getLayoutCounters(cdp);
							const mountMs = await measureMountOp(page, "mount");
							const c1 = await getLayoutCounters(cdp);

							const toggle = await measureEvent(
								page,
								"pointerup",
								same(SWITCH_0_OFF),
								() => page.getByTestId("switch-toggle-0").click(),
							);

							const unmountMs = await measureMountOp(page, "unmount");

							if (isMeasured) {
								record(
									target.id,
									"switch-1000:mount",
									mountMs,
									c1.layoutCount - c0.layoutCount,
									c1.recalcStyleCount - c0.recalcStyleCount,
								);
								recordEvent(target.id, "switch-1000:toggle", toggle);
								record(target.id, "switch-1000:unmount", unmountMs);
							}
						} finally {
							await context.close();
						}
					}

					// 2. dialog-1000-siblings: open (until dialog visible & focused) + close
					if (scenarios.some((s) => s.id === "dialog-1000-siblings")) {
						const { context, page, cdp } = await openPage(
							`${server.url}/client/${target.id}/dialog-1000-siblings/index.html`,
						);
						try {
							const c0 = await getLayoutCounters(cdp);
							const open = await measureEvent(
								page,
								"pointerup",
								opened('[role="dialog"]'),
								() => page.getByTestId("dialog-trigger").click(),
							);
							const c1 = await getLayoutCounters(cdp);

							const close = await measureEvent(
								page,
								"keydown",
								closed('[role="dialog"]', "dialog-trigger"),
								() => page.keyboard.press("Escape"),
							);

							if (isMeasured) {
								recordEvent(
									target.id,
									"dialog:open",
									open,
									c1.layoutCount - c0.layoutCount,
									c1.recalcStyleCount - c0.recalcStyleCount,
								);
								recordEvent(target.id, "dialog:close", close);
							}
						} finally {
							await context.close();
						}
					}

					// 3. select-500: open + per-keystroke ArrowDown (each verified through paint!) + select-close
					if (scenarios.some((s) => s.id === "select-500")) {
						const { context, page, cdp } = await openPage(
							`${server.url}/client/${target.id}/select-500/index.html`,
						);
						try {
							const c0 = await getLayoutCounters(cdp);
							const open = await measureEvent(
								page,
								"pointerdown",
								opened('[role="listbox"]'),
								() => page.getByTestId("select-trigger").click(),
							);
							const c1 = await getLayoutCounters(cdp);

							const stepCount = SELECT_STEPS;
							const stepTimes: EventTiming[] = [];
							let prevOption = await page.evaluate(
								(expr) => new Function(`return (${expr})`)() as string,
								ACTIVE_OPTION_EXPR,
							);

							const c2 = await getLayoutCounters(cdp);
							for (let k = 0; k < stepCount; k++) {
								const step = await measureEvent(
									page,
									"keydown",
									same(
										`(${ACTIVE_OPTION_EXPR}) !== "" && (${ACTIVE_OPTION_EXPR}) !== ${JSON.stringify(prevOption)}`,
									),
									() => page.keyboard.press("ArrowDown"),
								);
								stepTimes.push(step);
								prevOption = await page.evaluate(
									(expr) => new Function(`return (${expr})`)() as string,
									ACTIVE_OPTION_EXPR,
								);
							}
							const c3 = await getLayoutCounters(cdp);

							const select = await measureEvent(
								page,
								"keydown",
								closed('[role="listbox"]', "select-trigger"),
								() => page.keyboard.press("Enter"),
							);

							if (isMeasured) {
								recordEvent(
									target.id,
									"select-500:open",
									open,
									c1.layoutCount - c0.layoutCount,
									c1.recalcStyleCount - c0.recalcStyleCount,
								);
								// One value per page load: steps within a page are not independent.
								recordEvent(
									target.id,
									"select-500:arrow-per-step",
									{
										domMs: median(stepTimes.map((t) => t.domMs)),
										paintMs: median(stepTimes.map((t) => t.paintMs)),
										frames: median(stepTimes.map((t) => t.frames)),
									},
									(c3.layoutCount - c2.layoutCount) / stepCount,
									(c3.recalcStyleCount - c2.recalcStyleCount) / stepCount,
								);
								recordEvent(target.id, "select-500:select-close", select);
							}
						} finally {
							await context.close();
						}
					}

					// 4. composite-app: cold mount
					if (scenarios.some((s) => s.id === "composite-app")) {
						const { context, page, cdp } = await openPage(
							`${server.url}/client/${target.id}/composite-app/index.html?autorun=0`,
						);
						try {
							const c0 = await getLayoutCounters(cdp);
							const mountMs = await measureMountOp(page, "mount");
							const c1 = await getLayoutCounters(cdp);
							if (isMeasured) {
								record(
									target.id,
									"composite:mount",
									mountMs,
									c1.layoutCount - c0.layoutCount,
									c1.recalcStyleCount - c0.recalcStyleCount,
								);
							}
						} finally {
							await context.close();
						}
					}
				}
			}

			for (const target of targets) {
				const targetSamples = samples[target.id] ?? {};
				for (const [metric, values] of Object.entries(targetSamples)) {
					const stat = summarize(values);
					const c = counters[target.id]?.[metric];
					results[rateKey][target.id][metric] = {
						ms: stat,
						frames: frames[target.id]?.[metric]
							? median(frames[target.id][metric])
							: undefined,
						layoutCount: c ? summarize(c.layout).median : undefined,
						recalcStyleCount: c ? summarize(c.style).median : undefined,
					};
					console.log(
						`  ${target.id.padEnd(12)} ${metric.padEnd(26)} median=${stat.median.toFixed(2).padStart(7)}ms  p95=${stat.p95.toFixed(2).padStart(7)}ms`,
					);
				}
			}
		}
	} finally {
		await browser.close();
		await server.close();
	}

	writeStageMeta("runtime", browserVersion, options.quick);
	writeFileSync(
		path.join(RESULTS_DIR, "runtime.json"),
		JSON.stringify(results, null, 2),
	);

	return results;
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const { targets, scenarios, quick } = parseCliFilters();
	await runRuntimeBenchmarks(targets, scenarios, { quick });
}
