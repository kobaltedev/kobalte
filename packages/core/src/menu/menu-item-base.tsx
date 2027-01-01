/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/81b25f4b40c54f72aeb106ca0e64e1e09655153e/packages/react/menu/src/Menu.tsx
 */

import { callHandler, composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	createMemo,
	createSignal,
	createUniqueId,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import { useOptionalMenubarContext } from "../menubar/menubar-context.tsx";
import { useOptionalNavigationMenuContext } from "../navigation-menu/navigation-menu-context.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import type { CollectionItemWithRef } from "../primitives/create-collection/index.ts";
import { createDomCollectionItem } from "../primitives/create-dom-collection/index.ts";
import { createRegisterId } from "../primitives/create-register-id/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import { createSelectableItem } from "../selection/index.ts";
import { useMenuContext } from "./menu-context.tsx";
import {
	MenuItemContext,
	type MenuItemContextValue,
	type MenuItemDataSet,
} from "./menu-item.context.tsx";
import { useMenuRootContext } from "./menu-root-context.tsx";

export interface MenuItemBaseOptions {
	/**
	 * Optional text used for typeahead purposes.
	 * By default, the typeahead behavior will use the .textContent of the Menu.ItemLabel part
	 * if provided, or fallback to the .textContent of the Menu.Item.
	 * Use this when the content is complex, or you have non-textual content inside.
	 */
	textValue?: string;

	/** Whether the menu item is disabled. */
	disabled?: boolean;

	/** Whether the menu item is checked (item radio or item checkbox). */
	checked?: boolean;

	/**
	 * When using menu item checkbox, whether the checked state is in an indeterminate mode.
	 * Indeterminism is presentational only.
	 * The indeterminate visual representation remains regardless of user interaction.
	 */
	indeterminate?: boolean;

	/** Whether the menu should close when the menu item is activated/selected. */
	closeOnSelect?: boolean;

	/** Event handler called when the user selects an item (via mouse or keyboard). */
	onSelect?: () => void;
}

export interface MenuItemBaseCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerLeave: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface MenuItemBaseRenderProps
	extends MenuItemBaseCommonProps,
		MenuItemDataSet {
	tabindex: number | undefined;
	"aria-checked": "true" | "false" | "mixed" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
	"data-key": string | undefined;
}

export type MenuItemBaseProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = MenuItemBaseOptions & Partial<MenuItemBaseCommonProps<ElementOf<T>>>;

// Fix #446
// Requires a delay for NavigationMenu to work on mobile.
const CLOSE_DELAY = 1;

// Closes a NavigationMenu after a tap that isn't followed by a `click`.
const MISSING_CLICK_CLOSE_DELAY = 500;

/**
 * Base component for a menu item.
 */
export function MenuItemBase<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, MenuItemBaseProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const rootContext = useMenuRootContext();
	const menuContext = useMenuContext();
	const optionalMenubarContext = useOptionalMenubarContext();
	const optionalNavigationMenuContext = useOptionalNavigationMenuContext();

	const mergedProps = mergeDefaults(
		{
			id: rootContext.generateId(`item-${createUniqueId()}`),
		},
		props as MenuItemBaseProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"textValue",
		"disabled",
		"closeOnSelect",
		"checked",
		"indeterminate",
		"onSelect",
		"onPointerMove",
		"onPointerLeave",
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
	const [labelRef, setLabelRef] = createSignal<HTMLElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	const selectionManager = () => menuContext.listState().selectionManager();

	const key = () => others.id!;

	// Memoized so a focus move only notifies the items whose highlight changed,
	// instead of rerunning the `dataset` memo of every item (#829).
	const isHighlighted = createMemo(() =>
		selectionManager().isFocusedKey(key()),
	);

	let closeTimeoutId: ReturnType<typeof setTimeout> | undefined;
	let isClosePending = false;
	let closingOpenCount = 0;

	const scheduleClose = (delay: number) => {
		isClosePending = true;
		clearTimeout(closeTimeoutId);
		closeTimeoutId = setTimeout(() => {
			isClosePending = false;
			// `onSelect` may have closed this menu already, and another one can be
			// open by now. The viewport is shared, so leave it to that menu.
			const isOpen = menuContext.isOpen();
			// This menu was closed and opened again.
			if (isOpen && menuContext.openCount() !== closingOpenCount) return;
			menuContext.close(true);
			if (isOpen) {
				// Selecting an item moved focus into the menu, so return it to the
				// trigger even if the menu was opened by hover.
				optionalNavigationMenuContext?.setOpenedByHover(false);
				// While `autoFocusMenu` is on, hovering another trigger opens its menu
				// and a navigation menu keeps its viewport open. Turning it off also
				// returns focus to the trigger.
				optionalMenubarContext?.setAutoFocusMenu(false);
			}
		}, delay);
	};

	const onSelect = (closeDelay = CLOSE_DELAY) => {
		mergedProps.onSelect?.();

		if (mergedProps.closeOnSelect) {
			closingOpenCount = menuContext.openCount();
			scheduleClose(closeDelay);
		}
	};

	createDomCollectionItem<CollectionItemWithRef>({
		getItem: () => {
			const textValue = mergedProps.textValue;

			return {
				ref,
				type: "item",
				key: key(),
				// The fallback measures the DOM, so it is read when the collection is
				// built instead of tracked here: the refs are set by the element's
				// spread effect, which also reads attributes derived from the
				// collection, so tracking them relayed writes in a cycle (#824).
				// Reading it only when the collection memo rebuilds is safe: items
				// register from an effect, after the refs are attached, and main never
				// reacted to later text changes either (`textContent` isn't reactive).
				get textValue() {
					return (
						textValue ??
						untrack(() => labelRef()?.textContent ?? ref()?.textContent) ??
						""
					);
				},
				disabled: mergedProps.disabled ?? false,
			};
		},
	});

	const selectableItem = createSelectableItem(
		{
			key,
			selectionManager: selectionManager,
			shouldSelectOnPressUp: true,
			allowsDifferentPressOrigin: true,
			disabled: () => mergedProps.disabled,
		},
		ref,
	);

	/**
	 * We focus items on `pointerMove` to achieve the following:
	 *
	 * - Mouse over an item (it focuses)
	 * - Leave mouse where it is and use keyboard to focus a different item
	 * - Wiggle mouse without it leaving previously focused item
	 * - Previously focused item should re-focus
	 *
	 * If we used `mouseOver`/`mouseEnter` it would not re-focus when the mouse
	 * wiggles. This is to match native menu implementation.
	 */
	const onPointerMove: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerMove);

		if (e.pointerType !== "mouse" || !menuContext.isOpen()) {
			return;
		}

		if (mergedProps.disabled) {
			menuContext.onItemLeave(e);
		} else {
			menuContext.onItemEnter(e);

			if (!e.defaultPrevented) {
				e.currentTarget.focus({ preventScroll: true });
				menuContext.listState().selectionManager().setFocused(true);
				menuContext.listState().selectionManager().setFocusedKey(key());
			}
		}
	};

	const onPointerLeave: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerLeave);

		if (e.pointerType !== "mouse" || !menuContext.isOpen()) {
			return;
		}

		menuContext.onItemLeave(e);
	};

	// Pointer and keyboard activations select before the `click` they produce.
	// This flag keeps that `click` from selecting a second time.
	let selectedBeforeClick = false;
	let resetSelectedBeforeClick: ReturnType<typeof setTimeout> | undefined;

	const markSelectedBeforeClick = (resetAfter: number) => {
		selectedBeforeClick = true;
		clearTimeout(resetSelectedBeforeClick);
		resetSelectedBeforeClick = setTimeout(() => {
			selectedBeforeClick = false;
		}, resetAfter);
	};

	const onPointerUp: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (e) => {
		callHandler(e, mergedProps.onPointerUp);

		// Selection occurs on pointer up (main button).
		if (!mergedProps.disabled && e.button === 0) {
			// A tap sends its `click` in a later task. Closing the viewport before
			// that would make the `click` miss the item, so `onClick` closes it.
			const waitForClick =
				optionalNavigationMenuContext !== undefined &&
				e.pointerType !== "mouse";
			onSelect(waitForClick ? MISSING_CLICK_CLOSE_DELAY : undefined);
			markSelectedBeforeClick(0);
		}
	};

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, mergedProps.onClick);

		const wasSelectedBeforeClick = selectedBeforeClick;
		selectedBeforeClick = false;

		if (isClosePending) scheduleClose(CLOSE_DELAY);

		// A click without pointer or keyboard events before it (`detail === 0`),
		// such as the default action of a screen reader or `element.click()`.
		if (!mergedProps.disabled && e.detail === 0 && !wasSelectedBeforeClick) {
			onSelect();
		}
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		callHandler(e, mergedProps.onKeyDown);

		// Ignore repeating events, which may have started on the menu trigger before moving
		// focus to the menu item. We want to wait for a second complete key press sequence.
		if (e.repeat) {
			return;
		}

		if (mergedProps.disabled) {
			return;
		}

		switch (e.key) {
			case "Enter":
			case " ":
				onSelect();
				// An item rendered as a button also fires a `click` for these keys.
				markSelectedBeforeClick(500);

				// A link activates on Enter but not on Space, so follow it here.
				if (
					e.key === " " &&
					e.currentTarget instanceof HTMLAnchorElement &&
					e.currentTarget.hasAttribute("href")
				) {
					e.currentTarget.click();
				}
				break;
		}
	};

	const ariaChecked = createMemo(() => {
		if (mergedProps.indeterminate) {
			return "mixed";
		}

		if (mergedProps.checked == null) {
			return undefined;
		}

		return mergedProps.checked ? "true" : "false";
	});

	const dataset: Accessor<MenuItemDataSet> = createMemo(() => ({
		"data-indeterminate": mergedProps.indeterminate ? "" : undefined,
		"data-checked":
			mergedProps.checked && !mergedProps.indeterminate ? "" : undefined,
		"data-disabled": mergedProps.disabled ? "" : undefined,
		"data-highlighted": isHighlighted() ? "" : undefined,
	}));

	const context: MenuItemContextValue = {
		isChecked: () => mergedProps.checked,
		dataset,
		setLabelRef,
		generateId: (suffix: string) => `${untrack(() => others.id)}-${suffix}`,
		registerLabel: createRegisterId(setLabelId),
		registerDescription: createRegisterId(setDescriptionId),
	};

	return (
		<MenuItemContext value={context}>
			<Polymorphic<MenuItemBaseRenderProps>
				as="div"
				ref={[setRef, untrack(() => mergedProps.ref)]}
				tabindex={selectableItem.tabIndex()}
				aria-checked={ariaChecked()}
				aria-disabled={mergedProps.disabled ? "true" : undefined}
				aria-labelledby={labelId()}
				aria-describedby={descriptionId()}
				data-key={selectableItem.dataKey()}
				onPointerDown={composeEventHandlers([
					mergedProps.onPointerDown,
					selectableItem.onPointerDown,
				])}
				onPointerUp={composeEventHandlers([
					onPointerUp,
					selectableItem.onPointerUp,
				])}
				onClick={composeEventHandlers([onClick, selectableItem.onClick])}
				onKeyDown={composeEventHandlers([onKeyDown, selectableItem.onKeyDown])}
				onMouseDown={composeEventHandlers([
					mergedProps.onMouseDown,
					selectableItem.onMouseDown,
				])}
				onFocus={composeEventHandlers([
					mergedProps.onFocus,
					selectableItem.onFocus,
				])}
				onPointerMove={onPointerMove}
				onPointerLeave={onPointerLeave}
				{...dataset()}
				{...others}
			/>
		</MenuItemContext>
	);
}
