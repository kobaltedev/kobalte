import { mergeConfig } from "vitest/config";
import base from "./vite.config.ts";

// Oracle files are named `*.oracle.{ts,tsx}` so the package's own `vitest run`
// does not pick them up; they run through `oracle-gaps` with this config.
export default mergeConfig(base, {
	test: {
		include: ["src/**/*.oracle.{ts,tsx}"],
	},
});
