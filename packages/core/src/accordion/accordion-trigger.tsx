/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/c183944ce6a8ca1cf280a1c7b88d2ba393dd0252/packages/@react-aria/accordion/src/useAccordion.ts
 */

import { callHandler, composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createEffect,
	createSignal,
	merge,
	omit,
	untrack,
} from "solid-js";
import { useCollapsibleContext } from "../collapsible/collapsible-context.tsx";
import {
	CollapsibleTrigger,
	type CollapsibleTriggerCommonProps,
	type CollapsibleTriggerRenderProps,
} from "../collapsible/collapsible-trigger.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import type { CollectionItemWithRef } from "../primitives/create-collection/index.ts";
import { createDomCollectionItem } from "../primitives/create-dom-collection/index.ts";
import { createSelectableItem } from "../selection/index.ts";
import { useAccordionContext } from "./accordion-context.tsx";
import { useAccordionItemContext } from "./accordion-item-context.tsx";

export interface AccordionTriggerOptions {}

export interface AccordionTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> extends CollapsibleTriggerCommonProps<T> {
	id: string;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface AccordionTriggerRenderProps
	extends AccordionTriggerCommonProps,
		CollapsibleTriggerRenderProps {
	"data-key": string | undefined;
}

export type AccordionTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = AccordionTriggerOptions &
	Partial<AccordionTriggerCommonProps<ElementOf<T>>>;

/**
 * Toggles the collapsed state of its associated item. It should be nested inside an `Accordion.Header`.
 */
export function AccordionTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, AccordionTriggerProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const accordionContext = useAccordionContext();
	const itemContext = useAccordionItemContext();
	const collapsibleContext = useCollapsibleContext();

	const defaultId = itemContext.generateId("trigger");

	const mergedProps = merge({ id: defaultId }, props as AccordionTriggerProps);

	const others = omit(
		mergedProps,
		"id",
		"ref",
		"onPointerDown",
		"onPointerUp",
		"onClick",
		"onKeyDown",
		"onMouseDown",
		"onFocus",
	);

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => mergedProps.id ?? defaultId;

	createDomCollectionItem<CollectionItemWithRef>({
		getItem: () => ({
			ref,
			type: "item",
			key: itemContext.value(),
			textValue: "", // not applicable here
			disabled: collapsibleContext.disabled(),
		}),
	});

	const selectableItem = createSelectableItem(
		{
			key: () => itemContext.value(),
			selectionManager: () => accordionContext.listState().selectionManager(),
			disabled: () => collapsibleContext.disabled(),
			shouldSelectOnPressUp: true,
		},
		ref,
	);

	const onKeyDown: JSX.EventHandlerUnion<Element, KeyboardEvent> = (e) => {
		// Prevent `Enter` and `Space` default behavior which fires a click event when using a <button>.
		if (["Enter", " "].includes(e.key)) {
			e.preventDefault();
		}

		callHandler(e, mergedProps.onKeyDown as typeof onKeyDown);
		callHandler(e, selectableItem.onKeyDown);
	};

	createEffect(
		() => id(),
		(id) => itemContext.registerTriggerId(id),
	);

	return (
		<CollapsibleTrigger<
			Component<
				Omit<AccordionTriggerRenderProps, keyof CollapsibleTriggerRenderProps>
			>
		>
			id={id()}
			ref={[setRef, untrack(() => mergedProps.ref)]}
			data-key={selectableItem.dataKey()}
			onPointerDown={composeEventHandlers([
				mergedProps.onPointerDown,
				selectableItem.onPointerDown,
			])}
			onPointerUp={composeEventHandlers([
				mergedProps.onPointerUp,
				selectableItem.onPointerUp,
			])}
			onClick={composeEventHandlers([
				mergedProps.onClick,
				selectableItem.onClick,
			])}
			onKeyDown={onKeyDown}
			onMouseDown={composeEventHandlers([
				mergedProps.onMouseDown,
				selectableItem.onMouseDown,
			])}
			onFocus={composeEventHandlers([
				mergedProps.onFocus,
				selectableItem.onFocus,
			])}
			{...others}
		/>
	);
}
