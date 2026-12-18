/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/c183944ce6a8ca1cf280a1c7b88d2ba393dd0252/packages/@react-aria/accordion/src/useAccordion.ts
 */

import type { ValidComponent } from "@solidjs/web";
import {
	type Component,
	createSignal,
	createUniqueId,
	merge,
	omit,
	untrack,
} from "solid-js";

import {
	CollapsibleRoot,
	type CollapsibleRootCommonProps,
	type CollapsibleRootRenderProps,
} from "../collapsible/collapsible-root.tsx";
import type { PolymorphicProps } from "../polymorphic/index.tsx";
import { createRegisterId } from "../primitives/create-register-id/index.ts";
import { useAccordionContext } from "./accordion-context.tsx";
import {
	AccordionItemContext,
	type AccordionItemContextValue,
} from "./accordion-item-context.tsx";

export interface AccordionItemOptions {
	/** A unique value for the item. */
	value: string;

	/** Whether the item is disabled. */
	disabled?: boolean;

	/**
	 * Used to force mounting the item content when more control is needed.
	 * Useful when controlling animation with SolidJS animation libraries.
	 */
	forceMount?: boolean;
}

export interface AccordionItemCommonProps<T extends HTMLElement = HTMLElement>
	extends CollapsibleRootCommonProps<T> {}

export interface AccordionItemRenderProps
	extends AccordionItemCommonProps,
		CollapsibleRootRenderProps {}

export type AccordionItemProps = AccordionItemOptions &
	Partial<AccordionItemRenderProps>;

/**
 * An item of the accordion, contains all the parts of a collapsible section.
 */
export function AccordionItem<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, AccordionItemProps>,
) {
	const accordionContext = useAccordionContext();

	const defaultId = `${accordionContext.generateId(
		"item",
	)}-${createUniqueId()}`;

	const mergedProps = merge({ id: defaultId }, props as AccordionItemProps);

	const others = omit(mergedProps, "id", "value", "disabled");

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => mergedProps.id ?? defaultId;

	const [triggerId, setTriggerId] = createSignal<string | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [contentId, setContentId] = createSignal<string | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	const selectionManager = () =>
		accordionContext.listState().selectionManager();

	const isExpanded = () => {
		return selectionManager().isSelected(mergedProps.value);
	};

	const context: AccordionItemContextValue = {
		value: () => mergedProps.value,
		triggerId,
		contentId,
		generateId: (suffix: string) => `${untrack(id)}-${suffix}`,
		registerTriggerId: createRegisterId(setTriggerId),
		registerContentId: createRegisterId(setContentId),
	};

	return (
		<AccordionItemContext value={context}>
			<CollapsibleRoot<
				Component<
					Omit<AccordionItemRenderProps, keyof CollapsibleRootRenderProps>
				>
			>
				id={id()}
				open={isExpanded()}
				disabled={mergedProps.disabled}
				{...others}
			/>
		</AccordionItemContext>
	);
}
