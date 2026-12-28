import type { JSX, ValidComponent } from "@solidjs/web";
import { createEffect, createSignal, omit } from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useCommandContext } from "./command-context.tsx";

export interface CommandLoadingOptions {
	/** Estimated progress of loading the items, between 0 and 100. */
	progress?: number;

	/**
	 * Text announced while loading, also the accessible label of the progress bar.
	 * Defaults to the text content of the children, then to the
	 * `loadingLabel` translation ("Loading...").
	 */
	label?: string;
}

export interface CommandLoadingCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	children: JSX.Element;
}

export interface CommandLoadingRenderProps extends CommandLoadingCommonProps {
	role: "progressbar";
	"aria-valuenow": number | undefined;
	"aria-valuemin": 0;
	"aria-valuemax": 100;
	"aria-label": string;
	"aria-hidden": "true";
}

export type CommandLoadingProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CommandLoadingOptions & Partial<CommandLoadingCommonProps<ElementOf<T>>>;

/**
 * Shown while items load asynchronously; render it conditionally.
 * It sits inside the listbox, where only options and groups belong, so it is
 * hidden from assistive technology and its label (or text) is announced
 * through the root's live region instead, like `Command.Empty`.
 */
export function CommandLoading<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CommandLoadingProps<T>>,
) {
	const others = omit(
		props as CommandLoadingProps,
		"progress",
		"label",
		"children",
	);

	const context = useCommandContext();

	const [contentRef, setContentRef] = createSignal<HTMLElement>();
	const [text, setText] = createSignal<string>();

	// Like `Command.Empty`, announce the visible text when there is no label.
	// Re-read on search changes, so a message that quotes the search stays current.
	createEffect(
		() => [contentRef(), context.search()] as const,
		([el]) => {
			setText(el?.textContent?.trim() || undefined);
		},
	);

	const label = () =>
		(props as CommandLoadingProps).label ??
		text() ??
		context.translations().loadingLabel;

	createEffect(label, (label) => context.registerStatus("loading", label));

	return (
		<Polymorphic<CommandLoadingRenderProps>
			as="div"
			role="progressbar"
			aria-valuenow={(props as CommandLoadingProps).progress}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-label={label()}
			aria-hidden="true"
			{...others}
		>
			<div
				ref={(el: HTMLElement) => setContentRef(() => el)}
				aria-hidden="true"
			>
				{(props as CommandLoadingProps).children}
			</div>
		</Polymorphic>
	);
}
