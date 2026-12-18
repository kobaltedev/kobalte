/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/c183944ce6a8ca1cf280a1c7b88d2ba393dd0252/packages/@react-aria/accordion/src/useAccordion.ts
 */

import { combineStyle } from "@solid-primitives/props";
import type { ValidComponent } from "@solidjs/web";
import { type Component, createEffect, merge, omit } from "solid-js";
import {
	CollapsibleContent,
	type CollapsibleContentCommonProps,
	type CollapsibleContentRenderProps,
} from "../collapsible/collapsible-content.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useAccordionItemContext } from "./accordion-item-context.tsx";

export interface AccordionContentOptions {}

export interface AccordionContentCommonProps<
	T extends HTMLElement = HTMLElement,
> extends CollapsibleContentCommonProps<T> {
	id: string;
}

export interface AccordionContentRenderProps
	extends AccordionContentCommonProps,
		CollapsibleContentRenderProps {
	role: "region";
	"aria-labelledby": string | undefined;
}

export type AccordionContentProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = AccordionContentOptions &
	Partial<AccordionContentCommonProps<ElementOf<T>>>;

/**
 * Contains the content to be rendered when the `Accordion.Item` is expanded.
 */
export function AccordionContent<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, AccordionContentProps<T>>,
) {
	const itemContext = useAccordionItemContext();

	const defaultId = itemContext.generateId("content");

	const mergedProps = merge({ id: defaultId }, props as AccordionContentProps);

	const others = omit(mergedProps, "id", "style");

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	createEffect(
		() => mergedProps.id ?? defaultId,
		(id) => itemContext.registerContentId(id),
	);

	return (
		<CollapsibleContent<
			Component<
				Omit<AccordionContentRenderProps, keyof CollapsibleContentRenderProps>
			>
		>
			role="region"
			// The trigger registers its id in an effect, which doesn't run on the server or
			// before the first render, so fall back to the id it generates by default.
			aria-labelledby={
				itemContext.triggerId() ?? itemContext.generateId("trigger")
			}
			style={combineStyle(
				{
					"--kb-accordion-content-height":
						"var(--kb-collapsible-content-height)",
					"--kb-accordion-content-width": "var(--kb-collapsible-content-width)",
				},
				mergedProps.style,
			)}
			{...others}
		/>
	);
}
