import type { ComponentType } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { registerBench } from "../../shared/harness.ts";

export function createReactEntry(
	target: string,
	scenario: string,
	Component: ComponentType,
) {
	const container = document.getElementById("root")!;
	let root: Root | undefined;

	const mount = () => {
		if (root) return;
		root = createRoot(container);
		flushSync(() => {
			root!.render(<Component />);
		});
	};

	const unmount = () => {
		if (!root) return;
		flushSync(() => {
			root!.unmount();
		});
		root = undefined;
		container.textContent = "";
	};

	registerBench({ target, scenario, mount, unmount });
}
