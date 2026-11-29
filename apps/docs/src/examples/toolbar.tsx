import { Toolbar } from "@kobalte/core/toolbar";
import { createSignal } from "solid-js";

import style from "./toolbar.module.css";

export function BasicExample() {
	return (
		<Toolbar class={style.toolbar} aria-label="Text formatting">
			<Toolbar.Button class={style.toolbar__button}>Bold</Toolbar.Button>
			<Toolbar.Button class={style.toolbar__button}>Italic</Toolbar.Button>
			<Toolbar.Button class={style.toolbar__button}>Underline</Toolbar.Button>
			<Toolbar.Separator class={style.toolbar__separator} />
			<Toolbar.Link
				class={style.toolbar__link}
				href="https://kobalte.dev"
				target="_blank"
			>
				Help
			</Toolbar.Link>
		</Toolbar>
	);
}

export function VerticalExample() {
	return (
		<Toolbar
			class={style.toolbar}
			orientation="vertical"
			aria-label="Alignment"
		>
			<Toolbar.Button class={style.toolbar__button}>Left</Toolbar.Button>
			<Toolbar.Button class={style.toolbar__button}>Center</Toolbar.Button>
			<Toolbar.Button class={style.toolbar__button}>Right</Toolbar.Button>
			<Toolbar.Separator class={style.toolbar__separator} />
			<Toolbar.Button class={style.toolbar__button}>Justify</Toolbar.Button>
		</Toolbar>
	);
}

export function DisabledItemExample() {
	const [lastAction, setLastAction] = createSignal("none");

	return (
		<>
			<Toolbar class={style.toolbar} aria-label="Edit">
				<Toolbar.Button
					class={style.toolbar__button}
					onClick={() => setLastAction("cut")}
				>
					Cut
				</Toolbar.Button>
				<Toolbar.Button
					class={style.toolbar__button}
					onClick={() => setLastAction("copy")}
				>
					Copy
				</Toolbar.Button>
				<Toolbar.Button
					class={style.toolbar__button}
					disabled
					onClick={() => setLastAction("paste")}
				>
					Paste
				</Toolbar.Button>
			</Toolbar>
			<p class={style.toolbar__output}>Last action: {lastAction()}</p>
		</>
	);
}

export function NoLoopExample() {
	return (
		<Toolbar class={style.toolbar} loop={false} aria-label="History">
			<Toolbar.Button class={style.toolbar__button}>Undo</Toolbar.Button>
			<Toolbar.Button class={style.toolbar__button}>Redo</Toolbar.Button>
		</Toolbar>
	);
}
