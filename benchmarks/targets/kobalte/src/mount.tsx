import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { registerBench } from "../../../shared/harness.ts";

export function createSolidEntry(
	scenario: string,
	Component: () => JSX.Element,
) {
	const root = document.getElementById("root")!;
	let dispose: (() => void) | undefined;

	const mount = () => {
		if (dispose) return;
		dispose = render(() => <Component />, root);
	};

	const unmount = () => {
		dispose?.();
		dispose = undefined;
		root.textContent = "";
	};

	registerBench({ target: "kobalte", scenario, mount, unmount });
}
