import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import * as Button from "../button/index.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import {
	type ClipboardDataSet,
	useClipboardContext,
} from "./clipboard-context.tsx";

export interface ClipboardTriggerOptions {}

export interface ClipboardTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface ClipboardTriggerRenderProps
	extends ClipboardTriggerCommonProps,
		ClipboardDataSet,
		Button.ButtonRootRenderProps {}

export type ClipboardTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ClipboardTriggerOptions &
	Partial<ClipboardTriggerCommonProps<ElementOf<T>>>;

/**
 * The button that copies the value to the clipboard.
 */
export function ClipboardTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, ClipboardTriggerProps<T>>,
) {
	const context = useClipboardContext();

	const others = omit(props as ClipboardTriggerProps, "onClick");

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = () => {
		void context.copy();
	};

	return (
		<Button.Root<
			Component<
				Omit<ClipboardTriggerRenderProps, keyof Button.ButtonRootRenderProps>
			>
		>
			onClick={composeEventHandlers([props.onClick, onClick])}
			{...context.dataset()}
			{...others}
		/>
	);
}
