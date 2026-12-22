/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/22cb32d329e66c60f55d4fc4025d1d44bb015d71/packages/@react-aria/listbox/src/useOption.ts
 */

import { callHandler, composeEventHandlers } from "@kobalte/utils";
import { isMac, isWebKit } from "@solid-primitives/platform";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	type CollectionNode,
	getItemCount,
} from "../primitives/create-collection/index.ts";
import { createRegisterId } from "../primitives/create-register-id/index.ts";
import { createSelectableItem } from "../selection/index.ts";
import { useListboxContext } from "./listbox-context.tsx";
import {
	ListboxItemContext,
	type ListboxItemContextValue,
	type ListboxItemDataSet,
} from "./listbox-item-context.tsx";

export interface ListboxItemOptions {
	/** The collection node to render. */
	item: CollectionNode;
}

export interface ListboxItemCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface ListboxItemRenderProps
	extends ListboxItemCommonProps,
		ListboxItemDataSet {
	role: "option";
	tabindex: number | undefined;
	"aria-disabled": "true" | "false";
	"aria-selected": "true" | "false" | undefined;
	"aria-posinset": number | undefined;
	"aria-setsize": number | undefined;
	"data-key": string | undefined;
}

export type ListboxItemProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ListboxItemOptions & Partial<ListboxItemCommonProps<ElementOf<T>>>;

/**
 * An item of the listbox.
 */
export function ListboxItem<T extends ValidComponent = "li">(
	props: PolymorphicProps<T, ListboxItemProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const listBoxContext = useListboxContext();

	const defaultId = `${listBoxContext.generateId("item")}-${createUniqueId()}`;

	const mergedProps = merge({ id: defaultId }, props as ListboxItemProps);

	const others = omit(
		mergedProps,
		"ref",
		"item",
		"aria-label",
		"aria-labelledby",
		"aria-describedby",
		"onPointerMove",
		"onPointerDown",
		"onPointerUp",
		"onClick",
		"onKeyDown",
		"onMouseDown",
		"onFocus",
	);

	const [labelId, setLabelId] = createSignal<string | undefined>(undefined, {
		ownedWrite: true,
	});
	const [descriptionId, setDescriptionId] = createSignal<string | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	const selectionManager = () => listBoxContext.listState().selectionManager();

	// Memoized so a focus move only notifies the items whose highlight changed,
	// instead of rerunning the `dataset` memo of every option.
	const isHighlighted = createMemo(
		() => selectionManager().focusedKey() === mergedProps.item.key,
	);

	const selectableItem = createSelectableItem(
		{
			key: () => mergedProps.item.key,
			selectionManager: selectionManager,
			shouldSelectOnPressUp: listBoxContext.shouldSelectOnPressUp,
			allowsDifferentPressOrigin: () => {
				return (
					listBoxContext.allowsDifferentPressOrigin?.() ??
					(listBoxContext.shouldSelectOnPressUp() &&
						listBoxContext.shouldFocusOnHover())
				);
			},
			shouldUseVirtualFocus: listBoxContext.shouldUseVirtualFocus,
			disabled: () => mergedProps.item.disabled,
		},
		ref,
	);

	const ariaSelected = () => {
		if (selectionManager().selectionMode() === "none") {
			return undefined;
		}

		return selectableItem.isSelected() ? "true" : "false";
	};

	// Safari with VoiceOver on macOS misreads options with aria-labelledby or aria-label as simply "text".
	// We should not map slots to the label and description on Safari and instead just have VoiceOver read the textContent.
	// https://bugs.webkit.org/show_bug.cgi?id=209279
	const isNotSafariMacOS = createMemo(() => !(isMac && isWebKit), {
		ssrSource: "client",
		loadingValue: true,
	});

	const ariaLabel = () =>
		isNotSafariMacOS() ? mergedProps["aria-label"] : undefined;
	const ariaLabelledBy = () => (isNotSafariMacOS() ? labelId() : undefined);
	const ariaDescribedBy = () =>
		isNotSafariMacOS() ? descriptionId() : undefined;

	const ariaPosInSet = () => {
		if (!listBoxContext.isVirtualized()) {
			return undefined;
		}

		const index = listBoxContext
			.listState()
			.collection()
			.getItem(mergedProps.item.key)?.index;

		return index != null ? index + 1 : undefined;
	};

	const ariaSetSize = () => {
		if (!listBoxContext.isVirtualized()) {
			return undefined;
		}

		return getItemCount(listBoxContext.listState().collection());
	};

	/**
	 * We focus items on `pointerMove` to achieve the following:
	 *
	 * - Mouse over an item (it focuses)
	 * - Leave mouse where it is and use keyboard to focus a different item
	 * - Wiggle mouse without it leaving previously focused item
	 * - Previously focused item should re-focus
	 *
	 * If we used `mouseOver`/`mouseEnter` it would not re-focus when the mouse
	 * wiggles. This is to match native select implementation.
	 */
	const onPointerMove: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerMove);

		if (e.pointerType !== "mouse") {
			return;
		}

		if (!selectableItem.isDisabled() && listBoxContext.shouldFocusOnHover()) {
			e.currentTarget.focus({ preventScroll: true });
			selectionManager().setFocused(true);
			selectionManager().setFocusedKey(mergedProps.item.key);
		}
	};

	const dataset: Accessor<ListboxItemDataSet> = createMemo(() => ({
		"data-disabled": selectableItem.isDisabled() ? "" : undefined,
		"data-selected": selectableItem.isSelected() ? "" : undefined,
		"data-highlighted": isHighlighted() ? "" : undefined,
	}));

	const context: ListboxItemContextValue = {
		isSelected: selectableItem.isSelected,
		dataset,
		generateId: (suffix: string) => `${untrack(() => others.id)}-${suffix}`,
		registerLabelId: createRegisterId(setLabelId),
		registerDescriptionId: createRegisterId(setDescriptionId),
	};

	return (
		<ListboxItemContext value={context}>
			<Polymorphic<ListboxItemRenderProps>
				as="li"
				ref={[setRef, untrack(() => mergedProps.ref)]}
				role="option"
				tabindex={selectableItem.tabIndex()}
				aria-disabled={selectableItem.isDisabled() ? "true" : "false"}
				aria-selected={ariaSelected()}
				aria-label={ariaLabel()}
				aria-labelledby={ariaLabelledBy()}
				aria-describedby={ariaDescribedBy()}
				aria-posinset={ariaPosInSet()}
				aria-setsize={ariaSetSize()}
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
				onPointerMove={onPointerMove}
				{...dataset()}
				{...others}
			/>
		</ListboxItemContext>
	);
}
