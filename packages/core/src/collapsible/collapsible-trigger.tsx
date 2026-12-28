/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/21a7c97dc8efa79fecca36428eec49f187294085/packages/react/collapsible/src/Collapsible.tsx
 */

import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit, type Ref } from "solid-js";

import {
	ButtonRoot,
	type ButtonRootCommonProps,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useCollapsibleContext } from "./collapsible-context.tsx";

export interface CollapsibleTriggerOptions {}

export interface CollapsibleTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> extends ButtonRootCommonProps<T> {
	ref: Ref<T>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface CollapsibleTriggerRenderProps
	extends CollapsibleTriggerCommonProps,
		ButtonRootRenderProps {
	"aria-expanded": "true" | "false";
	"aria-controls": string | undefined;
}

export type CollapsibleTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CollapsibleTriggerOptions &
	Partial<CollapsibleTriggerCommonProps<ElementOf<T>>>;

/**
 * The button that expands/collapses the collapsible content.
 */
export function CollapsibleTrigger<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CollapsibleTriggerProps<T>>,
) {
	const context = useCollapsibleContext();

	const others = omit(props, "onClick");

	const onClick: JSX.EventHandlerUnion<Element, MouseEvent> = (e) => {
		callHandler(e, props.onClick as JSX.EventHandlerUnion<Element, MouseEvent>);
		context.toggle();
	};

	// Content registers its id in an effect, which doesn't run on the server or before
	// the first render, so fall back to the id it generates by default.
	const contentId = () => context.contentId() ?? context.generateId("content");

	return (
		<ButtonRoot<
			Component<
				Omit<CollapsibleTriggerRenderProps, keyof ButtonRootRenderProps>
			>
		>
			aria-expanded={context.isOpen() ? "true" : "false"}
			aria-controls={context.isOpen() ? contentId() : undefined}
			disabled={context.disabled()}
			onClick={onClick}
			{...context.dataset()}
			{...others}
		/>
	);
}
