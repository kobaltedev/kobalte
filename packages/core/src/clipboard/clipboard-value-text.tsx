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

export interface ClipboardValueTextOptions {}

export interface ClipboardValueTextCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	id: string;
	children: JSX.Element;
}

export interface ClipboardValueTextRenderProps
	extends ClipboardValueTextCommonProps,
		ClipboardDataSet {}

export type ClipboardValueTextProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ClipboardValueTextOptions &
	Partial<ClipboardValueTextCommonProps<ElementOf<T>>>;

/**
 * Displays the value that will be copied. Renders the root's `value` unless children are provided.
 */
export function ClipboardValueText<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, ClipboardValueTextProps<T>>,
) {
	const context = useClipboardContext();

	const others = omit(props as ClipboardValueTextProps, "id", "children");

	return (
		<Polymorphic<ClipboardValueTextRenderProps>
			as="span"
			id={props.id ?? context.generateId("value-text")}
			{...context.dataset()}
			{...others}
		>
			{props.children ?? context.value()}
		</Polymorphic>
	);
}
