import { type ComponentType, useEffect } from "react";
import { hydrateRoot } from "react-dom/client";
import { afterPaintWhen } from "../../shared/harness.ts";

export function hydrateReactEntry(Component: ComponentType) {
	const container = document.getElementById("root")!;
	let effectsRan = false;
	const t0 = performance.now();

	function HydratedShell() {
		useEffect(() => {
			effectsRan = true;
		}, []);
		return <Component />;
	}

	hydrateRoot(container, <HydratedShell />);
	// Armed here, not inside the effect, to match the Solid entry.
	afterPaintWhen(() => effectsRan).then((end) => {
		window.__hydrateMs = end - t0;
	});
}
