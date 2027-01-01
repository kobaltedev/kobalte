import {
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import solidPlugin from "@solidjs/vite-plugin";
import reactPlugin from "@vitejs/plugin-react";
import { type InlineConfig, minifySync, build as viteBuild } from "vite";
import {
	BENCH_ROOT,
	DIST_DIR,
	GENERATED_DIR,
	KOBALTE_ROOT,
	parseCliFilters,
	RESULTS_DIR,
	type ScenarioConfig,
	type TargetConfig,
} from "./config.ts";
import { writeStageMeta } from "./meta.ts";
import { formatBytes } from "./stats.ts";

export interface SizeMetrics {
	raw: number;
	gzip: number;
	brotli: number;
}

export interface TargetSizeEntry {
	standaloneJs: SizeMetrics;
	libOnlyJs: SizeMetrics;
	/** Standalone minus an empty app on the same framework. */
	overEmptyApp: SizeMetrics;
	/** Hydratable client build (composite-app only). */
	hydrateJs?: SizeMetrics;
	css: SizeMetrics;
}

export type BundleSizeResults = Record<string, Record<string, TargetSizeEntry>>;

const SOLID_EXTERNALS = [
	"solid-js",
	/^solid-js\//,
	"@solidjs/web",
	"@solidjs/signals",
];
const REACT_EXTERNALS = ["react", "react-dom", /^react\//, /^react-dom\//];

function measureBytes(content: Buffer): SizeMetrics {
	const gzip = gzipSync(content, { level: 9 }).byteLength;
	const brotli = brotliCompressSync(content, {
		params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
	}).byteLength;
	return { raw: content.byteLength, gzip, brotli };
}

function collectFiles(dir: string, ext: string): Buffer {
	const chunks: Buffer[] = [];
	const walk = (current: string) => {
		for (const entry of readdirSync(current)) {
			const full = path.join(current, entry);
			if (statSync(full).isDirectory()) {
				walk(full);
			} else if (full.endsWith(ext)) {
				chunks.push(readFileSync(full));
			}
		}
	};
	walk(dir);
	return Buffer.concat(chunks);
}

/** Vite leaves whitespace and path comments in ES library builds. */
function minifyFully(code: Buffer): Buffer {
	const result = minifySync("index.js", code.toString("utf8"), {
		module: true,
		compress: true,
		mangle: true,
		codegen: { removeWhitespace: true },
	});
	if (result.errors.length > 0) {
		throw new Error(`Minifying lib-only output: ${result.errors[0].message}`);
	}
	return Buffer.from(result.code);
}

function getKobalteAliases() {
	return [
		{
			find: /^@kobalte\/core\/(.+)$/,
			replacement: path.join(KOBALTE_ROOT, "packages/core/dist/$1/index.jsx"),
		},
		{
			find: "@kobalte/core",
			replacement: path.join(KOBALTE_ROOT, "packages/core/dist/index.jsx"),
		},
		{
			find: "@kobalte/utils",
			replacement: path.join(KOBALTE_ROOT, "packages/utils/dist/index.js"),
		},
	];
}

function createBaseViteConfig(
	target: TargetConfig,
	mode: "client" | "hydrate" | "ssr",
): InlineConfig {
	if (target.framework === "solid") {
		return {
			configFile: false,
			logLevel: "error",
			define: {
				"process.env.NODE_ENV": '"production"',
			},
			plugins: [
				solidPlugin({
					refresh: false,
					solid: {
						generate: mode === "ssr" ? "ssr" : "dom",
						hydratable: mode !== "client",
						omitNestedClosingTags: false,
						moduleName: "@solidjs/web",
					},
				}),
			],
			resolve: {
				alias: [
					{ find: "solid-js/web", replacement: "@solidjs/web" },
					...getKobalteAliases(),
				],
				conditions:
					mode === "ssr"
						? ["solid", "node", "import"]
						: ["solid", "browser", "import"],
				dedupe: ["solid-js", "@solidjs/web", "@solidjs/signals"],
			},
		};
	}

	return {
		configFile: false,
		logLevel: "error",
		define: {
			"process.env.NODE_ENV": '"production"',
		},
		plugins: [reactPlugin()],
		// Kobalte's root tsconfig points JSX at Solid and would otherwise apply here.
		oxc: { jsx: { runtime: "automatic", importSource: "react" } },
		resolve: {
			dedupe: ["react", "react-dom"],
		},
	};
}

function writeGeneratedClientEntry(
	target: TargetConfig,
	scenario: ScenarioConfig,
) {
	const dir = path.join(GENERATED_DIR, "client", target.id, scenario.id);
	mkdirSync(dir, { recursive: true });

	const scenarioFile = path.join(
		BENCH_ROOT,
		"targets",
		target.id,
		"src",
		`${scenario.id}.tsx`,
	);
	const stylesFile = path.join(BENCH_ROOT, "shared/styles.css");

	const entryCode =
		target.framework === "solid"
			? `import ${JSON.stringify(stylesFile)};
import { createSolidEntry } from ${JSON.stringify(path.join(BENCH_ROOT, "targets/kobalte/src/mount.tsx"))};
import { ${scenario.exportName} } from ${JSON.stringify(scenarioFile)};
createSolidEntry(${JSON.stringify(scenario.id)}, ${scenario.exportName});
`
			: `import ${JSON.stringify(stylesFile)};
import { createReactEntry } from ${JSON.stringify(path.join(BENCH_ROOT, "targets/_react/mount.tsx"))};
import { ${scenario.exportName} } from ${JSON.stringify(scenarioFile)};
createReactEntry(${JSON.stringify(target.id)}, ${JSON.stringify(scenario.id)}, ${scenario.exportName});
`;

	const entryPath = path.join(dir, "main.tsx");
	writeFileSync(entryPath, entryCode);

	const htmlPath = path.join(dir, "index.html");
	writeFileSync(
		htmlPath,
		`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${target.id} — ${scenario.id}</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="./main.tsx"></script>
</body>
</html>
`,
	);

	return { dir, htmlPath, scenarioFile };
}

function writeGeneratedHydrateAndSsr(target: TargetConfig) {
	const dir = path.join(GENERATED_DIR, "ssr", target.id);
	mkdirSync(dir, { recursive: true });

	const compositeFile = path.join(
		BENCH_ROOT,
		"targets",
		target.id,
		"src/composite-app.tsx",
	);
	const stylesFile = path.join(BENCH_ROOT, "shared/styles.css");

	const ssrEntry = path.join(dir, "ssr-entry.tsx");
	const hydrateEntry = path.join(dir, "hydrate-entry.tsx");

	if (target.framework === "solid") {
		writeFileSync(
			ssrEntry,
			`export { renderComposite, getHeadScript } from ${JSON.stringify(path.join(BENCH_ROOT, "targets/kobalte/src/ssr.tsx"))};\n`,
		);
		writeFileSync(
			hydrateEntry,
			`import ${JSON.stringify(stylesFile)};
import ${JSON.stringify(path.join(BENCH_ROOT, "targets/kobalte/src/hydrate.tsx"))};
`,
		);
	} else {
		writeFileSync(
			ssrEntry,
			`import { renderReactToString } from ${JSON.stringify(path.join(BENCH_ROOT, "targets/_react/ssr.tsx"))};
import { CompositeApp } from ${JSON.stringify(compositeFile)};
export function renderComposite() { return renderReactToString(CompositeApp); }
export function getHeadScript() { return ""; }
`,
		);
		writeFileSync(
			hydrateEntry,
			`import ${JSON.stringify(stylesFile)};
import { hydrateReactEntry } from ${JSON.stringify(path.join(BENCH_ROOT, "targets/_react/hydrate.tsx"))};
import { CompositeApp } from ${JSON.stringify(compositeFile)};
hydrateReactEntry(CompositeApp);
`,
		);
	}

	return { dir, ssrEntry, hydrateEntry };
}

/** The cost of the framework alone: same entry code, one static element. */
async function buildEmptyApp(target: TargetConfig): Promise<SizeMetrics> {
	const { framework } = target;
	const dir = path.join(GENERATED_DIR, "empty", framework);
	mkdirSync(dir, { recursive: true });
	const entry =
		framework === "solid"
			? `import { createSolidEntry } from ${JSON.stringify(path.join(BENCH_ROOT, "targets/kobalte/src/mount.tsx"))};
createSolidEntry("empty", () => <div />);
`
			: `import { createReactEntry } from ${JSON.stringify(path.join(BENCH_ROOT, "targets/_react/mount.tsx"))};
createReactEntry("react", "empty", () => <div />);
`;
	writeFileSync(path.join(dir, "main.tsx"), entry);
	const htmlPath = path.join(dir, "index.html");
	writeFileSync(
		htmlPath,
		`<!doctype html><div id="root"></div><script type="module" src="./main.tsx"></script>`,
	);
	const outDir = path.join(DIST_DIR, "empty", framework);
	await viteBuild({
		...createBaseViteConfig(target, "client"),
		root: dir,
		base: "./",
		build: {
			outDir,
			emptyOutDir: true,
			minify: true,
			rollupOptions: { input: htmlPath },
		},
	});
	return measureBytes(collectFiles(outDir, ".js"));
}

export async function buildAll(
	targets: TargetConfig[],
	scenarios: ScenarioConfig[],
): Promise<BundleSizeResults> {
	rmSync(GENERATED_DIR, { recursive: true, force: true });
	mkdirSync(DIST_DIR, { recursive: true });
	mkdirSync(RESULTS_DIR, { recursive: true });

	const results: BundleSizeResults = {};
	const emptyApps: Partial<Record<TargetConfig["framework"], SizeMetrics>> = {};

	for (const target of targets) {
		results[target.id] = {};
		const externals =
			target.framework === "solid" ? SOLID_EXTERNALS : REACT_EXTERNALS;

		const empty = (emptyApps[target.framework] ??= await buildEmptyApp(target));

		for (const scenario of scenarios) {
			const { dir, htmlPath, scenarioFile } = writeGeneratedClientEntry(
				target,
				scenario,
			);

			// 1. Standalone production app (framework + library + scenario)
			const clientOut = path.join(DIST_DIR, "client", target.id, scenario.id);
			await viteBuild({
				...createBaseViteConfig(target, "client"),
				root: dir,
				base: "./",
				build: {
					outDir: clientOut,
					emptyOutDir: true,
					minify: true,
					cssMinify: true,
					rollupOptions: {
						input: htmlPath,
					},
				},
			});

			// 2. Library-only bundle (framework runtime externalized)
			const libOut = path.join(DIST_DIR, "lib-only", target.id, scenario.id);
			await viteBuild({
				...createBaseViteConfig(target, "client"),
				root: BENCH_ROOT,
				build: {
					outDir: libOut,
					emptyOutDir: true,
					minify: true,
					lib: {
						entry: scenarioFile,
						formats: ["es"],
						fileName: () => "index.js",
					},
					rollupOptions: {
						external: externals,
					},
				},
			});

			const standaloneJs = measureBytes(collectFiles(clientOut, ".js"));
			const libOnlyJs = measureBytes(minifyFully(collectFiles(libOut, ".js")));
			const css = measureBytes(collectFiles(clientOut, ".css"));

			results[target.id][scenario.id] = {
				standaloneJs,
				libOnlyJs,
				overEmptyApp: {
					raw: standaloneJs.raw - empty.raw,
					gzip: standaloneJs.gzip - empty.gzip,
					brotli: standaloneJs.brotli - empty.brotli,
				},
				css,
			};

			console.log(
				`  built ${target.id.padEnd(12)} ${scenario.id.padEnd(22)} standalone=${formatBytes(standaloneJs.gzip).padStart(9)} gz  lib-only=${formatBytes(libOnlyJs.gzip).padStart(9)} gz`,
			);
		}

		// 3. SSR + Hydration builds for composite-app
		if (scenarios.some((s) => s.id === "composite-app")) {
			const { dir, ssrEntry } = writeGeneratedHydrateAndSsr(target);

			const ssrOut = path.join(DIST_DIR, "ssr", target.id);
			await viteBuild({
				...createBaseViteConfig(target, "ssr"),
				root: BENCH_ROOT,
				ssr: {
					noExternal:
						target.framework === "solid"
							? [/@kobalte\//, /@solid-primitives\//]
							: true,
				},
				build: {
					outDir: ssrOut,
					emptyOutDir: true,
					ssr: ssrEntry,
					minify: false,
					rollupOptions: {
						output: {
							format: "es",
							entryFileNames: "composite-app.mjs",
						},
					},
				},
			});

			// Pre-render the SSR HTML so we can build a static hydration page.
			const ssrMod = await import(
				`${path.join(ssrOut, "composite-app.mjs")}?t=${Date.now()}`
			);
			const ssrHtml: string = ssrMod.renderComposite();
			const headScript: string = ssrMod.getHeadScript();

			const hydrateHtmlPath = path.join(dir, "index.html");
			writeFileSync(
				hydrateHtmlPath,
				`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${target.id} — hydrate</title>
  ${headScript}
</head>
<body>
  <div id="root">${ssrHtml}</div>
  <script type="module" src="./hydrate-entry.tsx"></script>
</body>
</html>
`,
			);

			const hydrateOut = path.join(DIST_DIR, "hydrate", target.id);
			await viteBuild({
				...createBaseViteConfig(target, "hydrate"),
				root: dir,
				base: "./",
				build: {
					outDir: hydrateOut,
					emptyOutDir: true,
					minify: true,
					cssMinify: true,
					rollupOptions: {
						input: hydrateHtmlPath,
					},
				},
			});
			results[target.id]["composite-app"].hydrateJs = measureBytes(
				collectFiles(hydrateOut, ".js"),
			);
		}
	}

	writeStageMeta("bundle-sizes");
	writeFileSync(
		path.join(RESULTS_DIR, "bundle-sizes.json"),
		JSON.stringify(results, null, 2),
	);

	return results;
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const { targets, scenarios } = parseCliFilters();
	console.log("Building benchmark targets...");
	await buildAll(targets, scenarios);
	console.log("Done.");
}
