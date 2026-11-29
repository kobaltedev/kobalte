import { Portal } from "@kobalte/core/portal";
import { createSignal } from "solid-js";

import style from "./portal.module.css";

export function BasicExample() {
	const [container, setContainer] = createSignal<HTMLDivElement>();
	const [disabled, setDisabled] = createSignal(false);

	return (
		<div class={style.container}>
			<button
				type="button"
				class={style.button}
				onClick={() => setDisabled((d) => !d)}
			>
				{disabled() ? "Enable portal" : "Disable portal"}
			</button>
			<div class={style.box}>
				<span class={style.caption}>Where the portal is placed</span>
				<Portal mount={container()} disabled={disabled() || !container()}>
					<p class={style.content}>Portaled content</p>
				</Portal>
			</div>
			<div class={style.box} ref={setContainer}>
				<span class={style.caption}>Mount target</span>
			</div>
		</div>
	);
}
