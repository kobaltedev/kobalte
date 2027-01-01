import { hydrate } from "@solidjs/web";
import { onSettled } from "solid-js";
import { afterPaintWhen } from "../../../shared/harness.ts";
import { CompositeApp } from "./composite-app.tsx";

const root = document.getElementById("root")!;
let effectsRan = false;
const t0 = performance.now();
hydrate(() => {
	// Must match ssr.tsx, or hydration ids shift.
	onSettled(() => {
		effectsRan = true;
	});
	return <CompositeApp />;
}, root);
// Armed right after the hydrate call, to match the React entry.
afterPaintWhen(() => effectsRan).then((end) => {
	window.__hydrateMs = end - t0;
});
