import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Browser, Page } from "playwright";
import { launchBenchBrowser } from "./browser.ts";
import {
	DIST_DIR,
	parseCliFilters,
	type ScenarioConfig,
	type ScenarioId,
	SELECT_STEPS,
	type TargetConfig,
} from "./config.ts";
import { startStaticServer } from "./server.ts";

/** A failed expectation, as opposed to the gate itself crashing. */
class ParityError extends Error {}

function assert(cond: unknown, message: string): asserts cond {
	if (!cond) throw new ParityError(message);
}

const ACTIVE_OPTION = `(
	document.querySelector('[role="option"][data-highlighted], [role="option"][data-focused], [role="option"][data-focus]') ??
	(document.activeElement?.getAttribute("role") === "option" ? document.activeElement : null)
)`;

async function verifySwitch1000(page: Page) {
	const count = await page.getByRole("switch").count();
	assert(count === 1000, `expected 1000 switches, got ${count}`);

	const form = await page.evaluate(() => {
		const el = document.querySelector("form");
		return el
			? [...new FormData(el).keys()].filter((k) => /^switch-\d+$/.test(k))
					.length
			: -1;
	});
	assert(
		form === 334,
		`expected 334 checked switches in FormData, got ${form}`,
	);

	const first = page.getByRole("switch", { name: "Setting 1", exact: true });
	assert(await first.isChecked(), "switch 0 should start checked");
	await page.getByTestId("switch-toggle-0").click();
	assert(!(await first.isChecked()), "switch 0 should toggle to false");

	const second = page.getByRole("switch", { name: "Setting 2", exact: true });
	assert(!(await second.isChecked()), "switch 1 should start unchecked");
	await page.getByText("Setting 2", { exact: true }).click();
	assert(await second.isChecked(), "clicking the label should toggle switch 1");
}

async function verifyDialog1000(page: Page) {
	const siblings = await page
		.locator('[data-testid="siblings-grid"] .sibling-cell')
		.count();
	assert(siblings === 1000, `expected 1000 siblings, got ${siblings}`);

	const trigger = page.getByTestId("dialog-trigger");
	const dialog = page.getByRole("dialog");
	const focusInside = () =>
		page.evaluate(() =>
			Boolean(
				document
					.querySelector('[role="dialog"]')
					?.contains(document.activeElement),
			),
		);

	await trigger.click();
	await dialog.waitFor({ state: "visible", timeout: 3000 });
	await page.waitForFunction(
		() =>
			document
				.querySelector('[role="dialog"]')
				?.contains(document.activeElement),
		undefined,
		{ timeout: 2000 },
	);

	for (const key of ["Tab", "Shift+Tab"]) {
		for (let i = 0; i < 6; i++) {
			await page.keyboard.press(key);
			assert(
				await focusInside(),
				`${key} #${i + 1} moved focus out of the dialog`,
			);
		}
	}

	const state = await page.evaluate(() => {
		const el = document.querySelector('[role="dialog"]')!;
		const [title, description] = ["aria-labelledby", "aria-describedby"].map(
			(attr) =>
				(el.getAttribute(attr) ?? "")
					.split(" ")
					.map((id) => document.getElementById(id)?.textContent ?? "")
					.join(" "),
		);
		const grid = document.querySelector('[data-testid="siblings-grid"]')!;
		const cell = grid.querySelector(".sibling-cell")!.getBoundingClientRect();
		const hit = document.elementFromPoint(cell.x + 5, cell.y + 5);
		return {
			title,
			description,
			backgroundHidden: Boolean(grid.closest('[aria-hidden="true"], [inert]')),
			backgroundClickable: Boolean(hit && grid.contains(hit)),
			canScroll: document.documentElement.scrollHeight > window.innerHeight,
		};
	});
	assert(
		state.title.includes("Benchmark Dialog"),
		"title not wired to aria-labelledby",
	);
	assert(
		state.description.includes("Confirm benchmark action"),
		"description not wired to aria-describedby",
	);
	assert(state.backgroundHidden, "background is not aria-hidden or inert");
	assert(!state.backgroundClickable, "background can still be clicked");
	assert(state.canScroll, "page is too short to test scroll lock");
	await page.mouse.move(40, 400);
	await page.mouse.wheel(0, 300);
	await page.waitForTimeout(100);
	assert(
		(await page.evaluate(() => window.scrollY)) === 0,
		"scroll is not locked",
	);

	await page.keyboard.press("Escape");
	await dialog.waitFor({ state: "hidden", timeout: 3000 });
	await page.waitForFunction(
		() =>
			document.activeElement?.getAttribute("data-testid") === "dialog-trigger",
		undefined,
		{ timeout: 2000 },
	);

	await trigger.click();
	await dialog.waitFor({ state: "visible", timeout: 3000 });
	await page.getByTestId("dialog-close").click();
	await dialog.waitFor({ state: "hidden", timeout: 3000 });
}

async function verifySelect500(page: Page) {
	const trigger = page.getByTestId("select-trigger");
	await trigger.click();
	const listbox = page.getByRole("listbox");
	await listbox.waitFor({ state: "visible", timeout: 3000 });
	await page.waitForTimeout(100);

	const optionCount = await page.getByRole("option").count();
	assert(optionCount === 500, `expected 500 options, got ${optionCount}`);

	const box = await page.evaluate(() => {
		const el = document.querySelector('[role="listbox"]')!;
		const popup = (el.closest(".select-content") ?? el).getBoundingClientRect();
		const t = document
			.querySelector('[data-testid="select-trigger"]')!
			.getBoundingClientRect();
		const active = document.activeElement;
		return {
			height: popup.height,
			dx: Math.abs(popup.left - t.left),
			gap: Math.max(popup.top - t.bottom, t.top - popup.bottom),
			focused:
				active !== document.body &&
				Boolean(el.contains(active) || active?.contains(el)),
		};
	});
	assert(
		Math.abs(box.height - 280) <= 2,
		`expected a 280px popup, got ${box.height}px`,
	);
	assert(
		box.dx < 40 && box.gap < 20,
		`popup is not next to the trigger (dx ${box.dx}, gap ${box.gap})`,
	);
	assert(box.focused, "focus did not move into the popup");

	const active = () =>
		page.evaluate((expr) => {
			const el = new Function(`return ${expr}`)() as Element | null;
			if (!el) return { text: "", inView: true };
			const r = el.getBoundingClientRect();
			const clip = (
				el.closest(".select-content") ?? document.documentElement
			).getBoundingClientRect();
			return {
				text: el.textContent?.trim() ?? "",
				inView:
					r.top >= clip.top - 1 &&
					r.bottom <= clip.bottom + 1 &&
					r.bottom <= window.innerHeight + 1,
			};
		}, ACTIVE_OPTION);

	let prev = (await active()).text;
	const initialIndex = prev ? Number.parseInt(prev.replace(/\D+/g, ""), 10) : 0;
	for (let step = 1; step <= SELECT_STEPS; step++) {
		await page.keyboard.press("ArrowDown");
		await page.waitForFunction(
			([expr, last]) => {
				const text = (
					new Function(`return ${expr}`)() as Element | null
				)?.textContent?.trim();
				return Boolean(text) && text !== last;
			},
			[ACTIVE_OPTION, prev] as const,
			{ timeout: 2000 },
		);
		// Scrolling may land on the next frame.
		await page.waitForTimeout(40);
		const now = await active();
		assert(now.inView, `"${now.text}" is scrolled out of view at step ${step}`);
		prev = now.text;
	}

	const expected = `Option ${String(initialIndex + SELECT_STEPS).padStart(3, "0")}`;
	assert(
		prev === expected,
		`expected "${expected}" highlighted, got "${prev}"`,
	);

	await page.keyboard.press("Enter");
	await listbox.waitFor({ state: "hidden", timeout: 3000 });
	const triggerText = (await trigger.textContent())?.trim() ?? "";
	assert(
		triggerText.includes(expected),
		`expected trigger to display "${expected}", got "${triggerText}"`,
	);

	await trigger.click();
	await listbox.waitFor({ state: "visible", timeout: 3000 });
	const selected = await page
		.locator('[role="option"][aria-selected="true"]')
		.allTextContents();
	assert(
		selected.length === 1 && selected[0].trim() === expected,
		`expected only "${expected}" to be aria-selected, got ${JSON.stringify(selected)}`,
	);
	await page.keyboard.press("Escape");
	await listbox.waitFor({ state: "hidden", timeout: 3000 });
}

async function verifyCompositeApp(page: Page) {
	const url = page.url();
	const formKeys = () =>
		page.evaluate(() => {
			const form = document.querySelector("form");
			return form ? [...new FormData(form).keys()].join(" ") : "";
		});
	const submitted = await formKeys();
	for (const name of ["notifications", "tier", "region"]) {
		assert(
			submitted.includes(name),
			`"${name}" missing from FormData: ${submitted}`,
		);
	}
	assert(!submitted.includes("terms"), "unchecked checkbox should not submit");

	// Tabs
	assert(
		await page.getByTestId("panel-general").isVisible(),
		"general panel hidden",
	);
	await page.getByRole("tab", { name: "Security" }).click();
	await page
		.getByTestId("panel-security")
		.waitFor({ state: "visible", timeout: 2000 });
	// Base UI hides the old panel a frame later.
	await page
		.getByTestId("panel-general")
		.waitFor({ state: "hidden", timeout: 2000 });

	// Switch, Checkbox, RadioGroup
	const sw = page.getByRole("switch", { name: "Enable notifications" });
	assert(await sw.isChecked(), "switch should start on");
	await page.getByTestId("composite-switch").click();
	assert(!(await sw.isChecked()), "switch should toggle off");
	await page.getByTestId("composite-checkbox").click();
	assert(
		await page.getByRole("checkbox", { name: "Accept terms" }).isChecked(),
		"checkbox should toggle on",
	);
	assert(
		(await formKeys()).includes("terms"),
		"checked checkbox should submit",
	);
	await page.getByText("Performance", { exact: true }).click();
	assert(
		await page.getByRole("radio", { name: "Performance" }).isChecked(),
		"radio should select through its label",
	);

	// Select
	await page.getByTestId("composite-select").click();
	await page.getByRole("option", { name: "Region 2", exact: true }).click();
	await page.getByRole("listbox").waitFor({ state: "hidden", timeout: 3000 });
	const region = await page.getByTestId("composite-select").textContent();
	assert(region?.trim() === "Region 2", `select shows "${region}"`);

	// Menu
	await page.getByTestId("composite-menu-trigger").click();
	await page.getByRole("menu").waitFor({ state: "visible", timeout: 3000 });
	const items = await page.getByRole("menuitem").count();
	assert(items === 4, `expected 4 menu items, got ${items}`);
	await page.keyboard.press("Escape");
	await page.getByRole("menu").waitFor({ state: "hidden", timeout: 3000 });

	// Collapsible / Disclosure
	const content = page.getByTestId("composite-collapsible-content");
	const toggle = page.getByTestId("composite-collapsible-trigger");
	// Via aria-expanded: React Aria keeps an empty padded box while closed.
	const expanded = () => toggle.getAttribute("aria-expanded");
	assert((await expanded()) === "false", "collapsible should start closed");
	await toggle.click();
	await content.waitFor({ state: "visible", timeout: 3000 });
	assert((await expanded()) === "true", "collapsible should open");

	// Dialog
	await page.getByTestId("composite-dialog-trigger").click();
	const dialog = page.getByRole("dialog");
	await dialog.waitFor({ state: "visible", timeout: 3000 });
	await page.keyboard.press("Escape");
	await dialog.waitFor({ state: "hidden", timeout: 3000 });

	// Popover
	const popover = page.getByTestId("composite-popover-content");
	await page.getByTestId("composite-popover-trigger").click();
	await popover.waitFor({ state: "visible", timeout: 3000 });
	await page.keyboard.press("Escape");
	await popover.waitFor({ state: "hidden", timeout: 3000 });

	assert(page.url() === url, "a control submitted the form");
}

const VERIFY: Record<ScenarioId, (page: Page) => Promise<void>> = {
	"switch-1000": verifySwitch1000,
	"dialog-1000-siblings": verifyDialog1000,
	"select-500": verifySelect500,
	"composite-app": verifyCompositeApp,
};

/** Runs one check on a fresh page; returns the failure message, if any. */
async function check(
	browser: Browser,
	url: string,
	scenario: ScenarioId,
	hydrated = false,
): Promise<{ message: string; expected: boolean } | undefined> {
	const context = await browser.newContext();
	try {
		const page = await context.newPage();
		const errors: string[] = [];
		page.on("pageerror", (err) => errors.push(err.message));
		page.on("console", (msg) => {
			if (msg.type() === "error") errors.push(msg.text());
		});
		if (hydrated) {
			// Remember the server-rendered root, to prove hydration reused it.
			await page.addInitScript(() => {
				new MutationObserver((_, observer) => {
					const el = document.querySelector('[data-testid="composite-root"]');
					if (!el) return;
					(window as { __serverRoot?: Element }).__serverRoot = el;
					observer.disconnect();
				}).observe(document, { childList: true, subtree: true });
			});
		}
		await page.goto(url, { waitUntil: "load" });
		await page.waitForFunction(
			(h) =>
				h ? typeof window.__hydrateMs === "number" : Boolean(window.__bench),
			hydrated,
		);
		if (hydrated) {
			assert(
				await page.evaluate(() => {
					const el = (window as { __serverRoot?: Element }).__serverRoot;
					return Boolean(el?.isConnected);
				}),
				"hydration replaced the server-rendered DOM",
			);
		}
		await VERIFY[scenario](page);
		assert(errors.length === 0, `page errors: ${errors.join("; ")}`);
		return undefined;
	} catch (err) {
		return {
			message: err instanceof Error ? err.message.split("\n")[0] : String(err),
			expected: err instanceof ParityError,
		};
	} finally {
		await context.close();
	}
}

/**
 * Plain HTML with no library behind it: no focus trap, labels, scroll lock,
 * positioning or hidden background. It passed the first version of this gate,
 * so the gate now has to reject it on every scenario.
 */
function writeStub(): string {
	const dir = path.join(DIST_DIR, "client", "_stub");
	const write = (scenario: ScenarioId, html: string) => {
		mkdirSync(path.join(dir, scenario), { recursive: true });
		writeFileSync(
			path.join(dir, scenario, "index.html"),
			`<!doctype html><body>${html}<script>window.__bench={mount(){},unmount(){}};window.__hydrateMs=0</script>`,
		);
	};
	write(
		"switch-1000",
		`<form id=f></form><script>f.innerHTML=Array.from({length:1000},(_,i)=>'<input type=checkbox role=switch '+(i<1?'checked name=switch-0 data-testid=switch-toggle-0':'')+'>').join('')</script>`,
	);
	write(
		"dialog-1000-siblings",
		`<div data-testid=siblings-grid id=g></div><button data-testid=dialog-trigger id=t>o</button><div role=dialog id=d style="display:none">Benchmark Dialog<button data-testid=dialog-close id=c>x</button></div><script>g.innerHTML='<i class=sibling-cell></i>'.repeat(1000);const s=o=>{d.style.display=o?'block':'none';(o?c:t).focus()};t.onclick=()=>s(1);c.onclick=()=>s(0);onkeydown=e=>e.key=='Escape'&&s(0)</script>`,
	);
	write(
		"select-500",
		`<button data-testid=select-trigger id=t>p</button><div role=listbox id=l style="display:none;position:fixed;top:2000px"></div><script>l.innerHTML=Array.from({length:500},(_,i)=>'<p role=option>Option '+String(i+1).padStart(3,0)+'</p>').join('');t.onclick=()=>l.style.display='block'</script>`,
	);
	write(
		"composite-app",
		`<div data-testid=composite-root><button data-testid=tab-security>s</button><p data-testid=panel-security>always visible</p></div>`,
	);
	return "_stub";
}

export async function runParityGate(
	targets: TargetConfig[],
	scenarios: ScenarioConfig[],
): Promise<boolean> {
	const stub = writeStub();
	const server = await startStaticServer();
	const browser = await launchBenchBrowser();
	const failures: string[] = [];
	const url = (target: string, scenario: ScenarioId) =>
		`${server.url}/client/${target}/${scenario}/index.html`;

	try {
		// Functional checks only, so targets can run side by side.
		await Promise.all([
			...targets.map(async (target) => {
				const report = (name: string, result?: { message: string }) => {
					const failure = result?.message;
					if (failure) failures.push(`${target.id}/${name}: ${failure}`);
					console.log(
						`  ${failure ? "✗" : "✓"} parity ${target.id.padEnd(12)} ${name}${failure ? ` — ${failure}` : ""}`,
					);
				};
				for (const { id } of scenarios) {
					report(id, await check(browser, url(target.id, id), id));
				}
				if (scenarios.some((s) => s.id === "composite-app")) {
					report(
						"hydrate-composite",
						await check(
							browser,
							`${server.url}/hydrate/${target.id}/index.html`,
							"composite-app",
							true,
						),
					);
				}
			}),
			(async () => {
				for (const { id } of scenarios) {
					const result = await check(browser, url(stub, id), id);
					// A crash or timeout in the gate doesn't count as a rejection.
					const failure = result?.expected ? result.message : undefined;
					if (!failure)
						failures.push(
							`gate did not reject the library-free stub: ${id} (${result?.message ?? "passed"})`,
						);
					console.log(
						`  ${failure ? "✓ stub rejected" : "✗ stub ACCEPTED"} ${id}${failure ? ` (${failure})` : ""}`,
					);
				}
			})(),
		]);
	} finally {
		await browser.close();
		await server.close();
	}

	if (failures.length > 0) {
		throw new Error(
			`Parity gate failed (${failures.length}):\n${failures.map((f) => `  - ${f}`).join("\n")}`,
		);
	}

	return true;
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const { targets, scenarios } = parseCliFilters();
	console.log("Running Playwright parity gate...");
	await runParityGate(targets, scenarios);
	console.log("All parity checks passed.");
}
