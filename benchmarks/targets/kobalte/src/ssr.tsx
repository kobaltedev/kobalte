import { generateHydrationScript, renderToString } from "@solidjs/web";
import { onSettled } from "solid-js";
import { CompositeApp } from "./composite-app.tsx";

export function renderComposite() {
	return renderToString(() => {
		// Mirrors hydrate.tsx. Without it the hydration ids shift and the page
		// silently never becomes interactive.
		onSettled(() => {});
		return <CompositeApp />;
	});
}

export function getHeadScript() {
	return generateHydrationScript();
}
