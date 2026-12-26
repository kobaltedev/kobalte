import { FocusScope } from "@kobalte/core/focus-scope";
import { createSignal, Show } from "solid-js";

import style from "./focus-scope.module.css";

export function BasicExample() {
	const [trapped, setTrapped] = createSignal(false);

	return (
		<div class={style.container}>
			<button
				type="button"
				class={style.button}
				onClick={() => setTrapped(true)}
			>
				Trap focus
			</button>
			<Show when={trapped()}>
				<FocusScope class={style.scope}>
					<input class={style.input} placeholder="First name" />
					<input class={style.input} placeholder="Last name" />
					<button
						type="button"
						class={style.button}
						onClick={() => setTrapped(false)}
					>
						Release
					</button>
				</FocusScope>
			</Show>
		</div>
	);
}
