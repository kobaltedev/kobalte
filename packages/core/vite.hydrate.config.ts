import path from "node:path";
import solidPlugin from "@solidjs/vite-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [
		solidPlugin({
			compiler: "babel",
			refresh: false,
			solid: {
				generate: "dom",
				hydratable: true,
				omitNestedClosingTags: false,
				moduleName: "@solidjs/web",
			},
		}),
	],
	test: {
		environment: "jsdom",
		globals: true,
		globalSetup: ["./test-hydrate-setup.ts"],
		setupFiles: ["@testing-library/jest-dom/vitest", "./test-setup.ts"],
		isolate: false,
		include: ["src/**/*.hydrate.test.{ts,tsx}"],
		transformMode: {
			web: [/\.[jt]sx$/],
		},
	},
	resolve: {
		alias: {
			"solid-js/web": "@solidjs/web",
			"@kobalte/utils": path.resolve(
				import.meta.dirname,
				"../utils/src/index.ts",
			),
		},
		conditions: ["development", "browser"],
		dedupe: ["solid-js", "@solidjs/web"],
	},
	ssr: {
		noExternal: true,
	},
});
