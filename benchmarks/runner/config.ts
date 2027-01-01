import path from "node:path";

export const BENCH_ROOT = path.resolve(import.meta.dirname, "..");
export const KOBALTE_ROOT = path.resolve(BENCH_ROOT, "..");
export const DIST_DIR = path.join(BENCH_ROOT, "dist");
export const GENERATED_DIR = path.join(BENCH_ROOT, ".generated");
export const RESULTS_DIR = path.join(BENCH_ROOT, "results");

export type TargetId =
	"kobalte" | "radix-ui" | "base-ui" | "react-aria" | "headless-ui";

export type ScenarioId =
	"switch-1000" | "dialog-1000-siblings" | "select-500" | "composite-app";

export interface TargetConfig {
	id: TargetId;
	label: string;
	framework: "solid" | "react";
	packageName: string;
}

export const TARGETS: TargetConfig[] = [
	{
		id: "kobalte",
		label: "Kobalte (Solid 2.0)",
		framework: "solid",
		packageName: "@kobalte/core",
	},
	{
		id: "radix-ui",
		label: "Radix UI (React 19)",
		framework: "react",
		packageName: "radix-ui",
	},
	{
		id: "base-ui",
		label: "Base UI (React 19)",
		framework: "react",
		packageName: "@base-ui/react",
	},
	{
		id: "react-aria",
		label: "React Aria (React 19)",
		framework: "react",
		packageName: "react-aria-components",
	},
	{
		id: "headless-ui",
		label: "Headless UI (React 19)",
		framework: "react",
		packageName: "@headlessui/react",
	},
];

export interface ScenarioConfig {
	id: ScenarioId;
	exportName: string;
	label: string;
}

export const SCENARIOS: ScenarioConfig[] = [
	{
		id: "switch-1000",
		exportName: "Switch1000",
		label: "Switch ×1,000",
	},
	{
		id: "dialog-1000-siblings",
		exportName: "Dialog1000Siblings",
		label: "Dialog (1,000 siblings)",
	},
	{
		id: "select-500",
		exportName: "Select500",
		label: "Select (500 options)",
	},
	{
		id: "composite-app",
		exportName: "CompositeApp",
		label: "Composite App (9 components)",
	},
];

export function parseCliFilters(argv = process.argv.slice(2)) {
	const getArg = (flag: string) => {
		const idx = argv.indexOf(flag);
		return idx !== -1 ? argv[idx + 1] : undefined;
	};
	const targetFilter = getArg("--targets")
		?.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
	const scenarioFilter = getArg("--scenarios")
		?.split(",")
		.map((s) => s.trim())
		.filter(Boolean);

	for (const [flag, given, known] of [
		["--targets", targetFilter, TARGETS],
		["--scenarios", scenarioFilter, SCENARIOS],
	] as const) {
		const unknown = given?.filter((id) => !known.some((k) => k.id === id));
		if (given?.length === 0 || unknown?.length) {
			throw new Error(
				`${flag}: unknown or empty value "${unknown?.join(", ")}". Known: ${known.map((k) => k.id).join(", ")}`,
			);
		}
	}

	return {
		quick: argv.includes("--quick"),
		skipBuild: argv.includes("--skip-build"),
		targets: targetFilter
			? TARGETS.filter((t) => targetFilter.includes(t.id))
			: TARGETS,
		scenarios: scenarioFilter
			? SCENARIOS.filter((s) => scenarioFilter.includes(s.id))
			: SCENARIOS,
	};
}

/** Rotates run order so each target occupies every position equally often. */
export function rotate<T>(items: T[], by: number): T[] {
	const k = items.length ? by % items.length : 0;
	return [...items.slice(k), ...items.slice(0, k)];
}

/** ArrowDown presses per page load; the parity gate checks this same range. */
export const SELECT_STEPS = 20;
