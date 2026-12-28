import type { JSX, ValidComponent } from "@solidjs/web";
import { omit } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	type ClipboardDataSet,
	useClipboardContext,
} from "./clipboard-context.tsx";

export interface ClipboardIndicatorOptions {
	/** The content to render while the value is not (or no longer) copied. */
	fallback?: JSX.Element;
}

export interface ClipboardIndicatorCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	children: JSX.Element;
}

export interface ClipboardIndicatorRenderProps
	extends ClipboardIndicatorCommonProps,
		ClipboardDataSet {}

export type ClipboardIndicatorProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ClipboardIndicatorOptions &
	Partial<ClipboardIndicatorCommonProps<ElementOf<T>>>;

/**
 * Renders its children while the value is copied, and `fallback` otherwise.
 * Typically used inside `Clipboard.Trigger` to swap a "copy" icon for a "check" icon.
 */
export function ClipboardIndicator<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, ClipboardIndicatorProps<T>>,
) {
	const context = useClipboardContext();

	const others = omit(props as ClipboardIndicatorProps, "fallback", "children");

	return (
		<Polymorphic<ClipboardIndicatorRenderProps>
			as="span"
			{...context.dataset()}
			{...others}
		>
			{context.copied() ? props.children : props.fallback}
		</Polymorphic>
	);
}
