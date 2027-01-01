import type { ComponentType } from "react";
import { renderToString } from "react-dom/server";

export function renderReactToString(Component: ComponentType) {
	// Match HydratedShell depth in hydrate.tsx so React useId() trees align 1:1.
	function SsrShell() {
		return <Component />;
	}
	return renderToString(<SsrShell />);
}
