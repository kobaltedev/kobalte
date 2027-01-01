import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BENCH_ROOT, KOBALTE_ROOT, RESULTS_DIR } from "./config.ts";

/** What produced one stage's numbers, recorded when they were measured. */
export interface StageMeta {
	at: string;
	mode: "quick" | "full" | "n/a";
	kobalte: string;
	harness: string;
	chromium?: string;
	node: string;
	versions: Record<string, string>;
}

export const STAGES = ["bundle-sizes", "runtime", "memory", "ssr"] as const;
export type Stage = (typeof STAGES)[number];

function gitRef(dir: string, paths: string[] = ["."]): string {
	try {
		const git = (...args: string[]) =>
			execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" }).trim();
		const dirty = git("status", "--porcelain", "--", ...paths) !== "";
		return `${git("rev-parse", "--abbrev-ref", "HEAD")}@${git("rev-parse", "--short", "HEAD")}${dirty ? "-dirty" : ""}`;
	} catch {
		return "unknown";
	}
}

function installed(root: string, name: string): string {
	return JSON.parse(
		readFileSync(path.join(root, "node_modules", name, "package.json"), "utf8"),
	).version;
}

export function writeStageMeta(
	stage: Stage,
	chromium?: string,
	quick?: boolean,
) {
	const core = JSON.parse(
		readFileSync(path.join(KOBALTE_ROOT, "packages/core/package.json"), "utf8"),
	);
	const meta: StageMeta = {
		at: new Date().toISOString(),
		mode: quick === undefined ? "n/a" : quick ? "quick" : "full",
		kobalte: gitRef(KOBALTE_ROOT, ["packages/core", "packages/utils"]),
		harness: gitRef(BENCH_ROOT),
		chromium,
		node: process.version,
		versions: {
			"@kobalte/core": core.version,
			...Object.fromEntries(
				[
					"solid-js",
					"react",
					"radix-ui",
					"@base-ui/react",
					"react-aria-components",
					"@headlessui/react",
					"vite",
					"playwright",
				].map((name) => [name, installed(BENCH_ROOT, name)]),
			),
		},
	};
	mkdirSync(RESULTS_DIR, { recursive: true });
	writeFileSync(
		path.join(RESULTS_DIR, `${stage}.meta.json`),
		JSON.stringify(meta, null, 2),
	);
}

export function readStageMeta(stage: Stage): StageMeta | undefined {
	const file = path.join(RESULTS_DIR, `${stage}.meta.json`);
	return existsSync(file)
		? (JSON.parse(readFileSync(file, "utf8")) as StageMeta)
		: undefined;
}
