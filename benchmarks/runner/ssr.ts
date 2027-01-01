import { writeFileSync } from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { launchBenchBrowser } from "./browser.ts";
import {
	DIST_DIR,
	parseCliFilters,
	RESULTS_DIR,
	rotate,
	type TargetConfig,
} from "./config.ts";
import { writeStageMeta } from "./meta.ts";
import { startStaticServer } from "./server.ts";
import { round, type SummaryStats, summarize } from "./stats.ts";

export interface TargetSsrResult {
	ssrHtmlBytes: number;
	ssrRenderMs: SummaryStats;
	ssrOpsPerSec: number;
	hydrate1xMs: SummaryStats;
	hydrate4xMs: SummaryStats;
}

export type SsrResults = Record<string, TargetSsrResult>;

export async function runSsrBenchmarks(
	targets: TargetConfig[],
	options: { quick?: boolean } = {},
): Promise<SsrResults> {
	const ssrWarmup = options.quick ? 20 : 100;
	const ssrIters = options.quick ? 100 : 500;
	const hydrateWarmup = options.quick ? 2 : 5;
	const hydrateIters = options.quick ? 10 : 20;

	const results: SsrResults = {};

	console.log(
		`\n[ssr] Node renderToString (iters=${ssrIters}) + browser hydrate (iters=${hydrateIters})`,
	);

	// 1. Node SSR throughput
	const ssrData: Record<
		string,
		{ htmlBytes: number; samples: number[]; opsPerSec: number }
	> = {};

	for (const target of targets) {
		const modPath = path.join(DIST_DIR, "ssr", target.id, "composite-app.mjs");
		const mod = await import(`${modPath}?t=${Date.now()}`);
		const renderComposite: () => string = mod.renderComposite;

		let lastHtml = "";
		for (let i = 0; i < ssrWarmup; i++) {
			lastHtml = renderComposite();
		}

		const samples: number[] = [];
		const batchStart = performance.now();
		for (let i = 0; i < ssrIters; i++) {
			const t0 = performance.now();
			lastHtml = renderComposite();
			samples.push(performance.now() - t0);
		}
		const batchMs = performance.now() - batchStart;

		ssrData[target.id] = {
			// Includes the hydration bootstrap script Solid needs in <head>.
			htmlBytes: Buffer.byteLength(lastHtml + mod.getHeadScript(), "utf8"),
			samples,
			opsPerSec: round((ssrIters / batchMs) * 1000, 1),
		};
	}

	// 2. Browser hydration timing (1x and 4x CPU)
	const server = await startStaticServer();
	const browser = await launchBenchBrowser();
	const browserVersion = browser.version();

	const hydrateSamples: Record<string, Record<string, number[]>> = {
		"1x": {},
		"4x": {},
	};

	try {
		for (const rate of [1, 4]) {
			const rateKey = `${rate}x`;
			for (const target of targets) hydrateSamples[rateKey][target.id] = [];

			for (let i = 0; i < hydrateWarmup + hydrateIters; i++) {
				const isMeasured = i >= hydrateWarmup;
				for (const target of rotate(targets, i)) {
					const context = await browser.newContext();
					const page = await context.newPage();
					const cdp = await context.newCDPSession(page);
					if (rate > 1) {
						await cdp.send("Emulation.setCPUThrottlingRate", { rate });
					}
					try {
						await page.goto(`${server.url}/hydrate/${target.id}/index.html`, {
							waitUntil: "load",
						});
						await page.waitForFunction(
							() => typeof window.__hydrateMs === "number",
						);
						const ms = await page.evaluate(() => window.__hydrateMs!);
						if (isMeasured) {
							hydrateSamples[rateKey][target.id].push(ms);
						}
					} finally {
						await context.close();
					}
				}
			}
		}
	} finally {
		await browser.close();
		await server.close();
	}

	for (const target of targets) {
		const ssr = ssrData[target.id];
		const ssrRenderMs = summarize(ssr.samples);
		const hydrate1xMs = summarize(hydrateSamples["1x"][target.id]);
		const hydrate4xMs = summarize(hydrateSamples["4x"][target.id]);

		results[target.id] = {
			ssrHtmlBytes: ssr.htmlBytes,
			ssrRenderMs,
			ssrOpsPerSec: ssr.opsPerSec,
			hydrate1xMs,
			hydrate4xMs,
		};

		console.log(
			`  ${target.id.padEnd(12)} ssr=${ssrRenderMs.median.toFixed(3).padStart(7)}ms (${String(ssr.opsPerSec).padStart(7)} ops/s)  html=${ssr.htmlBytes}B  hydrate1x=${hydrate1xMs.median.toFixed(2)}ms  hydrate4x=${hydrate4xMs.median.toFixed(2)}ms`,
		);
	}

	writeStageMeta("ssr", browserVersion, options.quick);
	writeFileSync(
		path.join(RESULTS_DIR, "ssr.json"),
		JSON.stringify(results, null, 2),
	);

	return results;
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const { targets, quick } = parseCliFilters();
	await runSsrBenchmarks(targets, { quick });
}
