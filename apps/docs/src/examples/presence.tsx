import { Presence } from "@kobalte/core/presence";
import { createSignal } from "solid-js";

import style from "./presence.module.css";

export function BasicExample() {
	const [present, setPresent] = createSignal(true);

	return (
		<div class={style.container}>
			<button
				type="button"
				class={style.button}
				onClick={() => setPresent((p) => !p)}
			>
				{present() ? "Hide" : "Show"}
			</button>
			<Presence present={present()} transitionDuration={250}>
				{(state) => (
					<div
						class={style.panel}
						data-visible={state.isVisible() ? "" : undefined}
					>
						I fade in and out before unmounting.
					</div>
				)}
			</Presence>
		</div>
	);
}
