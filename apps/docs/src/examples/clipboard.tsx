import { Clipboard } from "@kobalte/core/clipboard";
import { createSignal } from "solid-js";

import style from "./clipboard.module.css";

export function BasicExample() {
	return (
		<Clipboard value="pnpm add @kobalte/core" class={style.clipboard}>
			<Clipboard.ValueText class={style.clipboard__value} />
			<Clipboard.Trigger class={style.clipboard__trigger}>
				<Clipboard.Indicator fallback="Copy">Copied!</Clipboard.Indicator>
			</Clipboard.Trigger>
		</Clipboard>
	);
}

function CopyIcon() {
	return (
		<svg
			class={style.clipboard__icon}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
			<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
		</svg>
	);
}

function CheckIcon() {
	return (
		<svg
			class={style.clipboard__icon}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<polyline points="20 6 9 17 4 12" />
		</svg>
	);
}

export function IconOnlyExample() {
	return (
		<Clipboard value="https://kobalte.dev" class={style.clipboard}>
			<Clipboard.ValueText class={style.clipboard__value} />
			<Clipboard.Trigger
				class={style.clipboard__trigger}
				aria-label="Copy link"
			>
				<Clipboard.Indicator fallback={<CopyIcon />}>
					<CheckIcon />
				</Clipboard.Indicator>
			</Clipboard.Trigger>
		</Clipboard>
	);
}

export function StatusChangeExample() {
	const [status, setStatus] = createSignal("idle");

	return (
		<div>
			<Clipboard
				value="Hello from Kobalte"
				timeout={1500}
				class={style.clipboard}
				onStatusChange={(copied) => setStatus(copied ? "copied" : "idle")}
				onCopyError={() => setStatus("error")}
			>
				<Clipboard.ValueText class={style.clipboard__value} />
				<Clipboard.Trigger class={style.clipboard__trigger}>
					Copy
				</Clipboard.Trigger>
			</Clipboard>
			<p class={style.clipboard__status}>Status: {status()}</p>
		</div>
	);
}
