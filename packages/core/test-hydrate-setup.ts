import path from "node:path";
import solidPlugin from "@solidjs/vite-plugin";
import { createServer } from "vite";
import type { TestProject } from "vitest/node";

export interface SSRFixtureResult {
	html: string;
	warnings: string[];
	errors: string[];
}

declare module "vitest" {
	export interface ProvidedContext {
		ssrFixtures: Record<string, SSRFixtureResult>;
		ssrHydrationScript: string;
	}
}

/**
 * Renders every fixture in `src/hydration-fixtures.tsx` in a real Node SSR
 * environment (`generate: "ssr", hydratable: true`) and provides the rendered
 * HTML + any server warnings/errors to the jsdom hydration test runner.
 */
export default async function setup(project: TestProject) {
	const root = import.meta.dirname;
	const server = await createServer({
		root,
		configFile: false,
		appType: "custom",
		logLevel: "error",
		server: { middlewareMode: true, hmr: false },
		plugins: [
			solidPlugin({
				compiler: "babel",
				refresh: false,
				solid: {
					generate: "ssr",
					hydratable: true,
					omitNestedClosingTags: false,
					moduleName: "@solidjs/web",
				},
			}),
		],
		resolve: {
			alias: {
				"solid-js/web": "@solidjs/web",
				"@kobalte/utils": path.resolve(root, "../utils/src/index.ts"),
			},
			conditions: ["node", "development"],
			dedupe: ["solid-js", "@solidjs/web"],
		},
		ssr: {
			noExternal: true,
		},
	});

	try {
		const solidWeb = (await server.ssrLoadModule(
			"@solidjs/web",
		)) as typeof import("@solidjs/web");
		const fixturesMod = (await server.ssrLoadModule(
			path.resolve(root, "src/hydration-fixtures.tsx"),
		)) as typeof import("./src/hydration-fixtures.tsx");

		const results: Record<string, SSRFixtureResult> = {};

		for (const [name, Fixture] of Object.entries(
			fixturesMod.HYDRATION_FIXTURES,
		)) {
			const warnings: string[] = [];
			const errors: string[] = [];
			const origWarn = console.warn;
			const origError = console.error;
			console.warn = (...args: unknown[]) => {
				warnings.push(args.map(String).join(" "));
			};
			console.error = (...args: unknown[]) => {
				errors.push(args.map(String).join(" "));
			};

			let html = "";
			try {
				html = solidWeb.renderToString(() => Fixture());
			} catch (err) {
				errors.push(
					err instanceof Error ? (err.stack ?? err.message) : String(err),
				);
			} finally {
				console.warn = origWarn;
				console.error = origError;
			}

			results[name] = { html, warnings, errors };
		}

		project.provide("ssrFixtures", results);
		project.provide("ssrHydrationScript", solidWeb.generateHydrationScript());
	} finally {
		await server.close();
	}
}
