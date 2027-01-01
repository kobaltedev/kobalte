import { existsSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
	BundleSizeResults,
	SizeMetrics,
	TargetSizeEntry,
} from "./build.ts";
import { RESULTS_DIR, SCENARIOS, TARGETS } from "./config.ts";
import type { MemoryResults, MemoryUse } from "./memory.ts";
import { readStageMeta, STAGES } from "./meta.ts";
import type { RuntimeResults } from "./runtime.ts";
import type { SsrResults } from "./ssr.ts";
import { formatBytes, formatRatio, leaders } from "./stats.ts";

function readJsonIfExists<T>(filePath: string): T | undefined {
	if (!existsSync(filePath)) return undefined;
	return JSON.parse(readFileSync(filePath, "utf8")) as T;
}

function mdTable(headers: string[], rows: string[][]): string {
	const sep = headers.map((_, i) => (i === 0 ? "---" : "---:"));
	return [
		`| ${headers.join(" | ")} |`,
		`| ${sep.join(" | ")} |`,
		...rows.map((r) => `| ${r.join(" | ")} |`),
	].join("\n");
}

export function generateReport(): string {
	const sizes = readJsonIfExists<BundleSizeResults>(
		path.join(RESULTS_DIR, "bundle-sizes.json"),
	);
	const runtime = readJsonIfExists<RuntimeResults>(
		path.join(RESULTS_DIR, "runtime.json"),
	);
	const memory = readJsonIfExists<MemoryResults>(
		path.join(RESULTS_DIR, "memory.json"),
	);
	const ssr = readJsonIfExists<SsrResults>(path.join(RESULTS_DIR, "ssr.json"));

	const stages = Object.fromEntries(
		STAGES.flatMap((stage) => {
			const meta = readStageMeta(stage);
			return meta ? [[stage, meta] as const] : [];
		}),
	);
	const metas = Object.values(stages);
	const distinct = (pick: (m: (typeof metas)[number]) => string) => [
		...new Set(metas.map(pick)),
	];
	const builds = distinct((m) => `${m.kobalte} / harness ${m.harness}`);
	const cpus = os.cpus();

	const lines: string[] = [
		"# Kobalte Benchmark Report",
		"",
		`Generated: ${new Date().toISOString()}`,
		"",
		"## Environment & Methodology",
		"",
		`- **Machine:** ${cpus[0]?.model ?? "unknown"} (${cpus.length} cores), ${(os.totalmem() / 1024 ** 3).toFixed(0)} GB RAM, ${os.platform()} ${os.arch()}`,
		`- **Runtime:** Node ${distinct((m) => m.node).join(", ")}, Chromium ${distinct(
			(m) => m.chromium ?? "",
		)
			.filter(Boolean)
			.join(", ")}`,
		`- **Measured build:** Kobalte ${builds.join("; ")}`,
		...(builds.length > 1
			? ["- **Warning:** stages below were measured on different builds."]
			: []),
		`- **Stages:** ${Object.entries(stages)
			.map(([k, m]) => `${k} ${m.at} (${m.mode})`)
			.join(", ")}`,
		`- **Packages:** ${distinct((m) =>
			Object.entries(m.versions)
				.map(([k, v]) => `\`${k}@${v}\``)
				.join(", "),
		).join(" | ")}`,
		"- **Timing:** Interactions are timed in-page from the triggering event to DOM updated (`:dom`) and to the next frame showing it (`:paint`). Target order rotates every iteration.",
		"",
	];

	// 1. Bundle sizes
	if (sizes) {
		const presentTargets = TARGETS.filter((t) => sizes[t.id]);
		lines.push("## 1. Bundle Size (Production Vite 8 / Rolldown)", "");

		const headers = ["Scenario", ...presentTargets.map((t) => t.label)];
		const sizeTable = (
			title: string,
			note: string,
			pick: (entry: TargetSizeEntry) => SizeMetrics | undefined,
		) => {
			const rows = SCENARIOS.flatMap((s) => {
				const of = (id: string) => {
					const entry = sizes[id]?.[s.id];
					return entry && pick(entry);
				};
				if (!presentTargets.some((t) => of(t.id))) return [];
				return [
					[
						s.label,
						...presentTargets.map((t) => {
							const size = of(t.id);
							if (!size) return "—";
							const ratio =
								t.id === "kobalte"
									? ""
									: ` (${formatRatio(size.brotli, of("kobalte")?.brotli ?? 0)})`;
							return `${formatBytes(size.brotli)} br / ${formatBytes(size.gzip)} gz${ratio}`;
						}),
					],
				];
			});
			lines.push(`### ${title}`, "", note, "", mdTable(headers, rows), "");
		};
		sizeTable(
			"Total App JS",
			"Framework + library + scenario: what a page built only from this ships.",
			(e) => e.standaloneJs,
		);
		sizeTable(
			"Added to an Empty App",
			"Total minus an empty app on the same framework: what adopting the library costs a small app.",
			(e) => e.overEmptyApp,
		);
		sizeTable(
			"Library-Only JS",
			"Framework packages external, fully minified. Assumes the app already ships every framework export the library uses, which favours Solid because its runtime tree-shakes and React's does not.",
			(e) => e.libOnlyJs,
		);
		sizeTable(
			"Hydratable Client JS",
			"The composite app built for hydration: what an SSR page ships.",
			(e) => e.hydrateJs,
		);
	}

	// 2. Runtime performance
	if (runtime) {
		lines.push(
			"## 2. Runtime Performance (Median ms, 95% CI)",
			"",
			"`:dom` is event to DOM in the expected state. `:paint` is event to the frame showing it: it adds follow-up work, style and layout, but also idle time until the next frame (`fr` = frames waited), so small `:paint` gaps are not library cost. **Bold** marks the lowest median and everything whose 95% CI overlaps it: several bold cells are a tie.",
			"",
		);

		for (const rateKey of Object.keys(runtime)) {
			const rateData = runtime[rateKey];
			const presentTargets = TARGETS.filter((t) => rateData[t.id]);
			const metrics = Array.from(
				new Set(
					presentTargets.flatMap((t) => Object.keys(rateData[t.id] ?? {})),
				),
			);
			if (metrics.length === 0) continue;

			lines.push(`### CPU Throttle: ${rateKey}`, "");
			const headers = ["Metric", ...presentTargets.map((t) => t.label)];
			const rows = metrics.map((metric) => {
				const kBase = rateData.kobalte?.[metric]?.ms.median ?? 0;
				const best = leaders(
					presentTargets.flatMap((t) => {
						const stat = rateData[t.id]?.[metric]?.ms;
						return stat ? [{ id: t.id, stat }] : [];
					}),
				);
				return [
					`\`${metric}\``,
					...presentTargets.map((t) => {
						const m = rateData[t.id]?.[metric];
						if (!m) return "—";
						const ratio =
							t.id === "kobalte" ? "" : ` (${formatRatio(m.ms.median, kBase)})`;
						const value = `${m.ms.median.toFixed(1)} ms`;
						const frames = m.frames === undefined ? "" : `, ${m.frames} fr`;
						return `${best.has(t.id) ? `**${value}**` : value} [${m.ms.ci95Low.toFixed(1)}–${m.ms.ci95High.toFixed(1)}${frames}]${ratio}`;
					}),
				];
			});
			lines.push(mdTable(headers, rows), "");
		}
	}

	// 3. Memory & Leaks
	if (memory) {
		const presentTargets = TARGETS.filter((t) => memory.targets[t.id]);
		const use = (m?: MemoryUse) =>
			m
				? `${formatBytes(m.jsBytes)} + ${formatBytes(m.blinkBytes)} / ${m.nodes} / ${m.listeners}`
				: "—";
		lines.push(
			"## 3. Memory Footprint (Post-GC)",
			"",
			"JS heap + Blink (DOM) heap / nodes / listeners, each minus the empty page. Nodes include detached ones.",
			"",
			mdTable(
				[
					"Target",
					"Switch ×1,000",
					"Select, never opened",
					"Select, open",
					"Select, closed after one open",
				],
				presentTargets.map((t) => {
					const m = memory.targets[t.id];
					return [
						t.label,
						use(m.switch1000),
						use(m.select500?.neverOpened),
						use(m.select500?.open),
						use(m.select500?.afterClose),
					];
				}),
			),
			"",
			"### Leak Check",
			"",
			`JS heap growth per cycle between cycle ${memory.leakCheckpoints.join(" and ")} / nodes gained / listeners gained. Controls: no-op clicks ${memory.controls.noop.heapBytesPerCycle} B/cycle; a planted 10,000 B/cycle leak reads ${memory.controls.planted.heapBytesPerCycle} B/cycle.${memory.leakCheckpoints[0] < 100 ? " **Quick mode: heap is still warming up, so heap growth here says nothing about leaks.**" : ""}`,
			"",
			mdTable(
				[
					"Target",
					"Dialog open/close",
					"Select open/close",
					"Composite mount/unmount",
				],
				presentTargets.map((t) => [
					t.label,
					...(
						["dialog-1000-siblings", "select-500", "composite-app"] as const
					).map((id) => {
						const l = memory.targets[t.id].leaks?.[id];
						return l
							? `${l.heapBytesPerCycle} B / ${l.nodes} / ${l.listeners}`
							: "—";
					}),
				]),
			),
			"",
		);
	}

	// 4. SSR & Hydration
	if (ssr) {
		const presentTargets = TARGETS.filter((t) => ssr[t.id]);
		lines.push(
			"## 4. SSR Throughput & Post-Paint Client Hydration (Composite App)",
			"",
		);
		const headers = [
			"Target",
			"SSR Median",
			"SSR Throughput",
			"SSR HTML Size",
			"Hydrate (1× CPU)",
			"Hydrate (4× CPU)",
		];
		const rows = presentTargets.map((t) => {
			const s = ssr[t.id];
			return [
				t.label,
				`${s.ssrRenderMs.median.toFixed(3)} ms (p95 ${s.ssrRenderMs.p95.toFixed(3)})`,
				`${s.ssrOpsPerSec.toFixed(0)} ops/s`,
				formatBytes(s.ssrHtmlBytes),
				`${s.hydrate1xMs.median.toFixed(1)} ms [${s.hydrate1xMs.ci95Low.toFixed(1)}–${s.hydrate1xMs.ci95High.toFixed(1)}]`,
				`${s.hydrate4xMs.median.toFixed(1)} ms [${s.hydrate4xMs.ci95Low.toFixed(1)}–${s.hydrate4xMs.ci95High.toFixed(1)}]`,
			];
		});
		lines.push(mdTable(headers, rows), "");
	}

	const markdown = `${lines.join("\n")}\n`;
	writeFileSync(path.join(RESULTS_DIR, "report.md"), markdown);

	const combined = {
		generatedAt: new Date().toISOString(),
		environment: {
			cpu: cpus[0]?.model,
			cores: cpus.length,
			totalMemBytes: os.totalmem(),
			platform: os.platform(),
			arch: os.arch(),
			node: process.version,
		},
		stages,
		sizes,
		runtime,
		memory,
		ssr,
	};
	writeFileSync(
		path.join(RESULTS_DIR, "results.json"),
		JSON.stringify(combined, null, 2),
	);

	return markdown;
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const md = generateReport();
	console.log(md);
}
