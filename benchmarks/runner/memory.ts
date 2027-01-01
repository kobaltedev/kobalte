import { writeFileSync } from "node:fs";
import path from "node:path";
import type { CDPSession, Page } from "playwright";
import { launchBenchBrowser } from "./browser.ts";
import {
	parseCliFilters,
	RESULTS_DIR,
	type ScenarioConfig,
	type ScenarioId,
	type TargetConfig,
} from "./config.ts";
import { writeStageMeta } from "./meta.ts";
import { startStaticServer } from "./server.ts";
import { formatBytes, round, summarize } from "./stats.ts";

export interface MemoryUse {
	/** V8 heap. */
	jsBytes: number;
	/** Blink's garbage-collected heap: DOM nodes, styles, listeners. */
	blinkBytes: number;
	/** Includes detached nodes that something still references. */
	nodes: number;
	listeners: number;
}

export interface LeakResult {
	/** Heap growth per cycle between the two checkpoints, after warm-up. */
	heapBytesPerCycle: number;
	/** Nodes and listeners gained between the two checkpoints. */
	nodes: number;
	listeners: number;
}

export interface TargetMemoryResult {
	switch1000?: MemoryUse;
	select500?: {
		neverOpened: MemoryUse;
		open: MemoryUse;
		/** Closed again after one open: what the library keeps alive. */
		afterClose: MemoryUse;
	};
	leaks?: Partial<Record<ScenarioId, LeakResult>>;
}

export interface MemoryResults {
	leakCheckpoints: [number, number];
	/** No-op clicks, and a page that deliberately keeps 10 kB per cycle. */
	controls: { noop: LeakResult; planted: LeakResult };
	targets: Record<string, TargetMemoryResult>;
}

const PLANTED_LEAK_BYTES = 10_000;

async function forceGC(page: Page, cdp: CDPSession) {
	for (let i = 0; i < 3; i++) {
		await cdp.send("HeapProfiler.collectGarbage");
		await page.evaluate(
			() =>
				new Promise<void>((resolve) =>
					setTimeout(() => {
						(globalThis as { gc?: () => void }).gc?.();
						resolve();
					}, 30),
				),
		);
	}
}

async function capture(page: Page, cdp: CDPSession): Promise<MemoryUse> {
	await forceGC(page, cdp);
	const heap = (await cdp.send("Runtime.getHeapUsage")) as {
		usedSize: number;
		embedderHeapUsedSize?: number;
	};
	const dom = await cdp.send("Memory.getDOMCounters");
	return {
		jsBytes: heap.usedSize,
		blinkBytes: heap.embedderHeapUsedSize ?? 0,
		nodes: dom.nodes,
		listeners: dom.jsEventListeners,
	};
}

const KEYS = ["jsBytes", "blinkBytes", "nodes", "listeners"] as const;

function minus(a: MemoryUse, b: MemoryUse): MemoryUse {
	return Object.fromEntries(
		KEYS.map((k) => [k, a[k] - b[k]]),
	) as unknown as MemoryUse;
}

function medianUse(uses: MemoryUse[]): MemoryUse {
	return Object.fromEntries(
		KEYS.map((k) => [k, summarize(uses.map((u) => u[k])).median]),
	) as unknown as MemoryUse;
}

/**
 * Raw mouse input: Playwright's locators inject a helper script into the page
 * that would be counted as about 0.5 MB of library heap.
 */
async function clickAt(page: Page, testId: string) {
	const [x, y] = await page.evaluate((id) => {
		const r = document
			.querySelector(`[data-testid="${id}"]`)!
			.getBoundingClientRect();
		return [r.x + r.width / 2, r.y + r.height / 2];
	}, testId);
	await page.mouse.click(x, y);
}

/** Popup shown with focus inside, or hidden with focus back on the trigger. */
async function waitPopup(page: Page, role: string, open: boolean) {
	await page.waitForFunction(
		([r, wantOpen]) => {
			const el = document.querySelector(`[role="${r}"]`);
			const shown = Boolean(el && el.getBoundingClientRect().height > 0);
			const active = document.activeElement;
			if (!wantOpen) {
				return (
					!shown &&
					Boolean(active?.getAttribute("data-testid")?.endsWith("-trigger"))
				);
			}
			return (
				shown &&
				active !== document.body &&
				Boolean(el!.contains(active) || active?.contains(el))
			);
		},
		[role, open] as const,
		{ timeout: 5000 },
	);
}

/** Runs `cycle`, comparing two checkpoints that are both past warm-up. */
async function measureLeak(
	page: Page,
	cdp: CDPSession,
	[from, to]: [number, number],
	cycle: () => Promise<void>,
): Promise<LeakResult> {
	for (let i = 0; i < from; i++) await cycle();
	const first = await capture(page, cdp);
	for (let i = from; i < to; i++) await cycle();
	const grown = minus(await capture(page, cdp), first);
	return {
		heapBytesPerCycle: round(grown.jsBytes / (to - from), 1),
		nodes: grown.nodes,
		listeners: grown.listeners,
	};
}

export async function runMemoryBenchmarks(
	targets: TargetConfig[],
	scenarios: ScenarioConfig[],
	options: { quick?: boolean } = {},
): Promise<MemoryResults> {
	const reps = options.quick ? 1 : 3;
	// Heaps are still warming up (JIT, caches) for the first ~100 cycles, so the
	// quick heap slope only proves the check runs; nodes and listeners are valid.
	const leakCheckpoints: [number, number] = options.quick
		? [16, 48]
		: [128, 384];
	const server = await startStaticServer();
	const browser = await launchBenchBrowser();
	const browserVersion = browser.version();
	const wants = (id: ScenarioId) => scenarios.some((s) => s.id === id);

	const withPage = async <T>(
		url: string,
		run: (page: Page, cdp: CDPSession) => Promise<T>,
	): Promise<T> => {
		const context = await browser.newContext();
		try {
			const page = await context.newPage();
			const cdp = await context.newCDPSession(page);
			await cdp.send("HeapProfiler.enable");
			await page.goto(url, { waitUntil: "load" });
			return await run(page, cdp);
		} finally {
			await context.close();
		}
	};
	const pageUrl = (target: TargetConfig, scenario: ScenarioId, query = "") =>
		`${server.url}/client/${target.id}/${scenario}/index.html${query}`;

	console.log(
		`\n[memory] reps=${reps}, leak checkpoints=${leakCheckpoints.join(" → ")} cycles`,
	);

	try {
		const control = (keep: number) =>
			withPage(
				`data:text/html,<button data-testid=c-trigger onclick="(window.kept??=[]).push(${keep} ? Array.from({length:${keep / 8}},(_,i)=>i+.5) : 0)">x</button>`,
				(page, cdp) =>
					measureLeak(page, cdp, leakCheckpoints, async () => {
						await clickAt(page, "c-trigger");
						await page.keyboard.press("Escape");
					}),
			);
		const results: MemoryResults = {
			leakCheckpoints,
			controls: {
				noop: await control(0),
				planted: await control(PLANTED_LEAK_BYTES),
			},
			targets: {},
		};
		const { noop, planted } = results.controls;
		console.log(
			`  controls     noop=${noop.heapBytesPerCycle} B/cycle  planted(${PLANTED_LEAK_BYTES} B)=${planted.heapBytesPerCycle} B/cycle`,
		);
		if (planted.heapBytesPerCycle < PLANTED_LEAK_BYTES / 2) {
			throw new Error(
				"Leak check missed a planted leak; its results mean nothing.",
			);
		}

		for (const target of targets) {
			const result: TargetMemoryResult = {};
			results.targets[target.id] = result;
			const log = (label: string, use: MemoryUse) =>
				console.log(
					`  ${target.id.padEnd(12)} ${label.padEnd(20)} js=${formatBytes(use.jsBytes)}  blink=${formatBytes(use.blinkBytes)}  nodes=${use.nodes}  listeners=${use.listeners}`,
				);

			if (wants("switch-1000")) {
				const uses: MemoryUse[] = [];
				for (let i = 0; i < reps; i++) {
					uses.push(
						await withPage(
							pageUrl(target, "switch-1000", "?autorun=0"),
							async (page, cdp) => {
								const empty = await capture(page, cdp);
								await page.evaluate(() => window.__bench!.mount());
								await page.waitForTimeout(50);
								return minus(await capture(page, cdp), empty);
							},
						),
					);
				}
				result.switch1000 = medianUse(uses);
				log("switch-1000", result.switch1000);
			}

			if (wants("select-500")) {
				const runs: { closed: MemoryUse; open: MemoryUse; after: MemoryUse }[] =
					[];
				for (let i = 0; i < reps; i++) {
					runs.push(
						await withPage(
							pageUrl(target, "select-500", "?autorun=0"),
							async (page, cdp) => {
								const empty = await capture(page, cdp);
								await page.evaluate(() => window.__bench!.mount());
								await page.waitForTimeout(50);
								const closed = minus(await capture(page, cdp), empty);
								await clickAt(page, "select-trigger");
								await waitPopup(page, "listbox", true);
								const open = minus(await capture(page, cdp), empty);
								await page.keyboard.press("Escape");
								await waitPopup(page, "listbox", false);
								await page.waitForTimeout(50);
								const after = minus(await capture(page, cdp), empty);
								return { closed, open, after };
							},
						),
					);
				}
				result.select500 = {
					neverOpened: medianUse(runs.map((r) => r.closed)),
					open: medianUse(runs.map((r) => r.open)),
					afterClose: medianUse(runs.map((r) => r.after)),
				};
				log("select never opened", result.select500.neverOpened);
				log("select open", result.select500.open);
				log("select after close", result.select500.afterClose);
			}

			const openClose = (id: ScenarioId, trigger: string, role: string) =>
				withPage(pageUrl(target, id), (page, cdp) =>
					measureLeak(page, cdp, leakCheckpoints, async () => {
						await clickAt(page, trigger);
						await waitPopup(page, role, true);
						await page.keyboard.press("Escape");
						await waitPopup(page, role, false);
					}),
				);
			const leaks: TargetMemoryResult["leaks"] = {};
			if (wants("dialog-1000-siblings")) {
				leaks["dialog-1000-siblings"] = await openClose(
					"dialog-1000-siblings",
					"dialog-trigger",
					"dialog",
				);
			}
			if (wants("select-500")) {
				leaks["select-500"] = await openClose(
					"select-500",
					"select-trigger",
					"listbox",
				);
			}
			if (wants("composite-app")) {
				leaks["composite-app"] = await withPage(
					pageUrl(target, "composite-app", "?autorun=0"),
					(page, cdp) =>
						measureLeak(page, cdp, leakCheckpoints, async () => {
							await page.evaluate(() => window.__bench!.mount());
							await page.evaluate(() => window.__bench!.unmount());
						}),
				);
			}
			result.leaks = leaks;
			for (const [id, leak] of Object.entries(leaks)) {
				console.log(
					`  ${target.id.padEnd(12)} leak ${id.padEnd(22)} ${leak.heapBytesPerCycle} B/cycle  nodes=${leak.nodes}  listeners=${leak.listeners}`,
				);
			}
		}

		writeStageMeta("memory", browserVersion, options.quick);
		writeFileSync(
			path.join(RESULTS_DIR, "memory.json"),
			JSON.stringify(results, null, 2),
		);
		return results;
	} finally {
		await browser.close();
		await server.close();
	}
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const { targets, scenarios, quick } = parseCliFilters();
	await runMemoryBenchmarks(targets, scenarios, { quick });
}
