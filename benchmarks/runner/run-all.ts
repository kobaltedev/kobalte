import { buildAll } from "./build.ts";
import { parseCliFilters } from "./config.ts";
import { runMemoryBenchmarks } from "./memory.ts";
import { runParityGate } from "./parity.ts";
import { generateReport } from "./report.ts";
import { runRuntimeBenchmarks } from "./runtime.ts";
import { runSsrBenchmarks } from "./ssr.ts";

const { targets, scenarios, quick, skipBuild } = parseCliFilters();

console.log(
	`Targets:   ${targets.map((t) => t.id).join(", ")}\nScenarios: ${scenarios.map((s) => s.id).join(", ")}\nMode:      ${quick ? "quick" : "full"}`,
);

if (!skipBuild) {
	console.log("\n=== 1/5 Building targets & measuring bundle sizes ===");
	await buildAll(targets, scenarios);
}

console.log("\n=== 2/5 Running Playwright parity gate ===");
await runParityGate(targets, scenarios);

console.log("\n=== 3/5 Running runtime benchmarks (1x & 4x CPU) ===");
await runRuntimeBenchmarks(targets, scenarios, { quick });

console.log("\n=== 4/5 Running CDP memory & leak benchmarks ===");
await runMemoryBenchmarks(targets, scenarios, { quick });

if (scenarios.some((s) => s.id === "composite-app")) {
	console.log("\n=== 5/5 Running SSR & hydration benchmarks ===");
	await runSsrBenchmarks(targets, { quick });
}

console.log("\n=== Generating report ===");
const markdown = generateReport();
console.log(`\n${markdown}`);
