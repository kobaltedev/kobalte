/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/6b51339cca0b8344507d3c8e81e7ad05d6e75f9b/packages/@react-aria/tabs/src/useTab.ts
 */

import { composeEventHandlers, type Orientation } from "@kobalte/utils";
import { isWebKit } from "@solid-primitives/platform";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import type { CollectionItemWithRef } from "../primitives/create-collection/index.ts";
import { createDomCollectionItem } from "../primitives/create-dom-collection/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import { createSelectableItem } from "../selection/index.ts";
import { useTabsContext } from "./tabs-context.tsx";

export interface TabsTriggerOptions {
	/** The unique key that associates the tab with a tab panel. */
	value: string;

	/** Whether the tab should be disabled. */
	disabled?: boolean;
}

export interface TabsTriggerCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	type: "button";
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface TabsTriggerRenderProps extends TabsTriggerCommonProps {
	role: "tab";
	tabindex: number | undefined;
	disabled: boolean;
	"aria-selected": "true" | "false";
	"aria-disabled": "true" | undefined;
	"aria-controls": string | undefined;
	"data-key": string | undefined;
	"data-orientation": Orientation;
	"data-selected": string | undefined;
	"data-highlighted": string | undefined;
	"data-disabled": string | undefined;
}

export type TabsTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TabsTriggerOptions & Partial<TabsTriggerCommonProps<ElementOf<T>>>;

/**
 * The button that activates its associated tab panel.
 */
export function TabsTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, TabsTriggerProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const context = useTabsContext();

	const mergedProps = mergeDefaults(
		{
			type: "button",
		} as const,
		props as TabsTriggerProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"id",
		"value",
		"disabled",
		"onPointerDown",
		"onPointerUp",
		"onClick",
		"onKeyDown",
		"onMouseDown",
		"onFocus",
	);

	const id = () =>
		mergedProps.id ?? context.generateTriggerId(mergedProps.value);

	// Memoized so a focus move only notifies the triggers whose highlight changed.
	const isHighlighted = createMemo(() =>
		context.listState().selectionManager().isFocusedKey(mergedProps.value),
	);

	const isDisabled = () => mergedProps.disabled || context.isDisabled();

	// Contents register their id in an effect, which doesn't run on the server or before
	// the first render, so fall back to the id a content generates by default.
	const contentId = () =>
		context.contentIdsMap().get(mergedProps.value) ??
		context.generateContentId(mergedProps.value);

	createDomCollectionItem<CollectionItemWithRef>({
		getItem: () => ({
			ref,
			type: "item",
			key: mergedProps.value,
			textValue: "", // not applicable here
			disabled: isDisabled(),
		}),
	});

	const selectableItem = createSelectableItem(
		{
			key: () => mergedProps.value,
			selectionManager: () => context.listState().selectionManager(),
			disabled: isDisabled,
		},
		ref,
	);

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		// Force focusing the trigger on click on safari.
		if (isWebKit) {
			e.currentTarget.focus({ preventScroll: true });
		}
	};

	createEffect(
		() => [mergedProps.value, id()] as const,
		([value, triggerId]) => {
			context.registerTriggerId(value, triggerId);
		},
	);

	return (
		<Polymorphic<TabsTriggerRenderProps>
			as="button"
			ref={[setRef, untrack(() => mergedProps.ref)]}
			id={id()}
			role="tab"
			tabindex={!isDisabled() ? selectableItem.tabIndex() : undefined}
			disabled={isDisabled()}
			aria-selected={selectableItem.isSelected() ? "true" : "false"}
			aria-disabled={isDisabled() ? "true" : undefined}
			aria-controls={selectableItem.isSelected() ? contentId() : undefined}
			data-key={selectableItem.dataKey()}
			data-orientation={context.orientation()}
			data-selected={selectableItem.isSelected() ? "" : undefined}
			data-highlighted={isHighlighted() ? "" : undefined}
			data-disabled={isDisabled() ? "" : undefined}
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
				onClick,
			])}
			onKeyDown={composeEventHandlers([
				mergedProps.onKeyDown,
				selectableItem.onKeyDown,
			])}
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
