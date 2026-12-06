import { defineConfig } from "vitest/config";

// Oracle files are named `*.oracle.ts`; they run through `oracle-gaps` with
// this config. The package has no other tests.
export default defineConfig({
	test: {
		globals: true,
		include: ["src/**/*.oracle.ts"],
	},
});
