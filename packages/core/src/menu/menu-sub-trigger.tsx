/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/5c1920e50d4b2b80c826ca91aff55c97350bf9f9/packages/@react-aria/menu/src/useMenuSubTrigger.ts
 *
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/81b25f4b40c54f72aeb106ca0e64e1e09655153e/packages/react/menu/src/Menu.tsx
 */

import {
	callHandler,
	composeEventHandlers,
	type Orientation,
} from "@kobalte/utils";
import { isServer, type JSX, type ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	omit,
	onCleanup,
	type Ref,
	untrack,
} from "solid-js";
import { useLocale } from "../i18n/i18n-provider.tsx";
import type { Direction } from "../i18n/utils.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createSelectableItem } from "../selection/index.ts";
import { type MenuDataSet, useMenuContext } from "./menu-context.tsx";
import { useMenuRootContext } from "./menu-root-context.tsx";
import { getPointerGraceArea, type Side } from "./utils.ts";

export interface MenuSubTriggerOptions {
	/**
	 * Optional text used for typeahead purposes.
	 * By default, the typeahead behavior will use the .textContent of the Menu.SubTrigger.
	 * Use this when the content is complex, or you have non-textual content inside.
	 */
	textValue?: string;

	/** Whether the sub menu trigger is disabled. */
	disabled?: boolean;
}

export interface MenuSubTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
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

export interface MenuSubTriggerRenderProps
	extends MenuSubTriggerCommonProps,
		MenuDataSet {
	role: "menuitem";
	tabindex: number | undefined;
	"aria-haspopup": "true";
	"aria-expanded": "true" | "false";
	"aria-controls": string | undefined;
	"aria-disabled": "true" | undefined;
	"data-key": string | undefined;
	"data-highlighted": "" | undefined;
	"data-disabled": "" | undefined;
}

export type MenuSubTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = MenuSubTriggerOptions & Partial<MenuSubTriggerCommonProps<ElementOf<T>>>;

const SELECTION_KEYS = ["Enter", " "];
const SUB_OPEN_KEYS = {
	open: (dir: Direction, orientation: Orientation) => {
		if (dir === "ltr") {
			return [
				...SELECTION_KEYS,
				orientation === "horizontal" ? "ArrowRight" : "ArrowDown",
			];
		}
		return [
			...SELECTION_KEYS,
			orientation === "horizontal" ? "ArrowLeft" : "ArrowUp",
		];
	},
};

/**
 * An item that opens a submenu.
 */
export function MenuSubTrigger<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, MenuSubTriggerProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const rootContext = useMenuRootContext();
	const context = useMenuContext();

	const mergedProps = merge(
		{
			id: rootContext.generateId(`sub-trigger-${createUniqueId()}`),
		},
		props as MenuSubTriggerProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"id",
		"textValue",
		"disabled",
		"onPointerMove",
		"onPointerLeave",
		"onPointerDown",
		"onPointerUp",
		"onClick",
		"onKeyDown",
		"onMouseDown",
		"onFocus",
	);

	let openTimeoutId: number | null = null;

	const clearOpenTimeout = () => {
		if (isServer) {
			return;
		}

		if (openTimeoutId) {
			window.clearTimeout(openTimeoutId);
		}

		openTimeoutId = null;
	};

	const { direction } = useLocale();

	const key = () => mergedProps.id!;

	const parentSelectionManager = () => {
		const parentMenuContext = context.parentMenuContext();

		if (parentMenuContext == null) {
			throw new Error(
				"[kobalte]: `Menu.SubTrigger` must be used within a `Menu.Sub` component",
			);
		}

		return parentMenuContext.listState().selectionManager();
	};

	const collection = () => context.listState().collection();

	// Memoized so a focus move only notifies the triggers whose highlight changed.
	const isHighlighted = createMemo(
		() => parentSelectionManager().focusedKey() === key(),
	);

	const selectableItem = createSelectableItem(
		{
			key,
			selectionManager: parentSelectionManager,
			shouldSelectOnPressUp: true,
			allowsDifferentPressOrigin: true,
			disabled: () => mergedProps.disabled,
		},
		ref,
	);

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, mergedProps.onClick);

		if (!context.isOpen() && !mergedProps.disabled) {
			context.open(true);
		}
	};

	const onPointerMove: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerMove);

		if (
			e.pointerType !== "mouse" ||
			context.parentMenuContext()?.isOpen() === false
		) {
			return;
		}

		const parentMenuContext = context.parentMenuContext();

		parentMenuContext?.onItemEnter(e);

		if (e.defaultPrevented) {
			return;
		}

		if (mergedProps.disabled) {
			parentMenuContext?.onItemLeave(e);
			return;
		}

		if (!context.isOpen() && !openTimeoutId) {
			context.parentMenuContext()?.setPointerGraceIntent(null);

			openTimeoutId = window.setTimeout(() => {
				if (context.parentMenuContext()?.isOpen() !== false) {
					context.open(false);
				}
				clearOpenTimeout();
			}, 100);
		}

		parentMenuContext?.onItemEnter(e);

		if (!e.defaultPrevented) {
			// Remove visual focus from sub menu content.
			if (context.listState().selectionManager().isFocused()) {
				context.listState().selectionManager().setFocused(false);
				context.listState().selectionManager().setFocusedKey(undefined);
			}

			// Restore visual focus to parent menu content.
			e.currentTarget.focus({ preventScroll: true });
			parentMenuContext?.listState().selectionManager().setFocused(true);
			parentMenuContext?.listState().selectionManager().setFocusedKey(key());
		}
	};

	const onPointerLeave: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerLeave);

		if (e.pointerType !== "mouse") {
			return;
		}

		clearOpenTimeout();

		const parentMenuContext = context.parentMenuContext();

		if (parentMenuContext?.isOpen() === false) {
			return;
		}

		const contentEl = context.contentRef();

		if (contentEl) {
			parentMenuContext?.setPointerGraceIntent({
				area: getPointerGraceArea(context.currentPlacement(), e, contentEl),
				// Safe because sub menu always open "left" or "right".
				side: context.currentPlacement().split("-")[0] as Side,
			});

			window.clearTimeout(parentMenuContext?.pointerGraceTimeoutId());

			const pointerGraceTimeoutId = window.setTimeout(() => {
				parentMenuContext?.setPointerGraceIntent(null);
			}, 300);

			parentMenuContext?.setPointerGraceTimeoutId(pointerGraceTimeoutId);
		} else {
			parentMenuContext?.onTriggerLeave(e);

			if (e.defaultPrevented) {
				return;
			}

			// There's 100ms where the user may leave an item before the submenu was opened.
			parentMenuContext?.setPointerGraceIntent(null);
		}

		parentMenuContext?.onItemLeave(e);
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

		// For consistency with native, open the menu on key down.
		if (
			SUB_OPEN_KEYS.open(direction(), rootContext.orientation()).includes(e.key)
		) {
			e.stopPropagation();
			e.preventDefault();

			// Clear focus on parent menu (e.g. the menu containing the trigger).
			parentSelectionManager().setFocused(false);
			parentSelectionManager().setFocusedKey(undefined);

			if (!context.isOpen()) {
				context.open("first");
			}

			// We focus manually because we prevented it in MenuSubContent's `onOpenAutoFocus`.
			context.focusContent();
			context.listState().selectionManager().setFocused(true);
			context
				.listState()
				.selectionManager()
				.setFocusedKey(collection().getFirstKey());
		}
	};

	createEffect(
		() => {
			const textValue = mergedProps.textValue;

			return {
				ref,
				type: "item",
				key: key(),
				// Measured when the parent collection is built, not tracked here: see
				// `MenuItemBase` (#824).
				get textValue() {
					return textValue ?? untrack(() => ref()?.textContent) ?? "";
				},
				disabled: mergedProps.disabled ?? false,
			};
		},
		(item) => {
			// Not able to register the trigger as a menu item on parent menu means
			// `Menu.SubTrigger` is not used in the correct place, so throw an error.
			if (context.registerItemToParentDomCollection == null) {
				throw new Error(
					"[kobalte]: `Menu.SubTrigger` must be used within a `Menu.Sub` component",
				);
			}
			// Register the item trigger on the parent menu that contains it.
			return context.registerItemToParentDomCollection(item);
		},
	);

	createEffect(
		() => context.parentMenuContext()?.pointerGraceTimeoutId(),
		(pointerGraceTimer) => {
			return () => {
				window.clearTimeout(pointerGraceTimer);
				untrack(() => context.parentMenuContext())?.setPointerGraceIntent(null);
			};
		},
	);

	createEffect(
		() => mergedProps.id!,
		(id) => context.registerTriggerId(id),
	);

	createEffect(
		() => context.parentMenuContext()?.isOpen(),
		(isParentOpen) => {
			if (isParentOpen === false) {
				clearOpenTimeout();
			}
		},
	);

	onCleanup(() => {
		clearOpenTimeout();
	});

	return (
		<Polymorphic<MenuSubTriggerRenderProps>
			as="div"
			ref={
				[
					(el: HTMLElement) => {
						context.setTriggerRef(el);
						setRef(el);
					},
					untrack(() => mergedProps.ref),
				] as any
			}
			id={mergedProps.id}
			role="menuitem"
			tabindex={selectableItem.tabIndex()}
			aria-haspopup="true"
			aria-expanded={context.isOpen() ? "true" : "false"}
			aria-controls={context.isOpen() ? context.contentId() : undefined}
			aria-disabled={mergedProps.disabled ? "true" : undefined}
			data-key={selectableItem.dataKey()}
			data-highlighted={isHighlighted() ? "" : undefined}
			data-disabled={mergedProps.disabled ? "" : undefined}
			onPointerDown={composeEventHandlers([
				mergedProps.onPointerDown,
				selectableItem.onPointerDown,
			])}
			onPointerUp={composeEventHandlers([
				mergedProps.onPointerUp,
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
			{...context.dataset()}
			{...others}
		/>
	);
}
