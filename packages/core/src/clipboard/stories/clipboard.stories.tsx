import { createSignal } from "solid-js";

import preview from "../../../../../.storybook/preview.js";
import * as Clipboard from "../index.tsx";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/Clipboard",
	tags: ["autodocs"],
});

export default meta;

/** Copies the value and shows a temporary "Copied" state. */
export const Default = meta.story({
	name: "Default",
	render: () => (
		<Clipboard.Root value="pnpm add @kobalte/core" class={style.wrapper}>
			<Clipboard.ValueText class={style.value} />
			<Clipboard.Trigger class={style.button}>
				<Clipboard.Indicator fallback="Copy">Copied!</Clipboard.Indicator>
			</Clipboard.Trigger>
		</Clipboard.Root>
	),
});

/** An icon-only trigger needs an accessible name. */
export const IconOnly = meta.story({
	name: "Icon Only",
	render: () => (
		<Clipboard.Root value="https://kobalte.dev" class={style.wrapper}>
			<Clipboard.ValueText class={style.value} />
			<Clipboard.Trigger class={style.button} aria-label="Copy link">
				<Clipboard.Indicator fallback={<span aria-hidden="true">⧉</span>}>
					<span aria-hidden="true">✓</span>
				</Clipboard.Indicator>
			</Clipboard.Trigger>
		</Clipboard.Root>
	),
});

/** `timeout` controls how long the copied state lasts. */
export const CustomTimeout = meta.story({
	name: "Custom Timeout",
	render: () => (
		<Clipboard.Root value="Short-lived" timeout={800} class={style.wrapper}>
			<Clipboard.ValueText class={style.value} />
			<Clipboard.Trigger class={style.button}>
				<Clipboard.Indicator fallback="Copy">Copied!</Clipboard.Indicator>
			</Clipboard.Trigger>
		</Clipboard.Root>
	),
});

/** `onStatusChange` and `onCopyError` report what happened. */
export const Callbacks = meta.story({
	name: "Callbacks",
	render: () => {
		const [status, setStatus] = createSignal("idle");

		return (
			<div>
				<Clipboard.Root
					value="Hello from Kobalte"
					class={style.wrapper}
					onStatusChange={(copied) => setStatus(copied ? "copied" : "idle")}
					onCopyError={() => setStatus("error")}
				>
					<Clipboard.ValueText class={style.value} />
					<Clipboard.Trigger class={style.button}>Copy</Clipboard.Trigger>
				</Clipboard.Root>
				<p class={style.status}>Status: {status()}</p>
			</div>
		);
	},
});
