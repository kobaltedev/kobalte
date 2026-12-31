/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/5c1920e50d4b2b80c826ca91aff55c97350bf9f9/packages/@react-aria/menu/src/useMenuTrigger.ts
 */

import { callHandler, type Orientation } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createEffect,
	createMemo,
	merge,
	omit,
	onSettled,
	untrack,
} from "solid-js";

import {
	ButtonRoot,
	type ButtonRootCommonProps,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import { useLocale } from "../i18n/i18n-provider.tsx";
import type { Direction } from "../i18n/utils.ts";
import { useOptionalMenubarContext } from "../menubar/menubar-context.tsx";
import { useOptionalNavigationMenuContext } from "../navigation-menu/navigation-menu-context.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { createTagName } from "../primitives/create-tag-name/index.ts";
import { type MenuDataSet, useMenuContext } from "./menu-context.tsx";
import { useMenuRootContext } from "./menu-root-context.tsx";

export interface MenuTriggerOptions {}

export interface MenuTriggerCommonProps<T extends HTMLElement = HTMLElement>
	extends ButtonRootCommonProps<T> {
	id: string;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseOver: JSX.EventHandlerUnion<T, MouseEvent>;
	onMouseLeave: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface MenuTriggerRenderProps
	extends MenuTriggerCommonProps,
		ButtonRootRenderProps,
		MenuDataSet {
	role: "menuitem" | undefined;
	"data-kb-menu-value-trigger": string | undefined;
}

export type MenuTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = MenuTriggerOptions & Partial<MenuTriggerCommonProps<ElementOf<T>>>;

export const MENUBAR_KEYS = {
	next: (dir: Direction, orientation: Orientation) =>
		dir === "ltr"
			? orientation === "horizontal"
				? "ArrowRight"
				: "ArrowDown"
			: orientation === "horizontal"
				? "ArrowLeft"
				: "ArrowUp",
	previous: (dir: Direction, orientation: Orientation) =>
		MENUBAR_KEYS.next(dir === "ltr" ? "rtl" : "ltr", orientation),
};

const MENU_KEYS = {
	first: (orientation: Orientation) =>
		orientation === "horizontal" ? "ArrowDown" : "ArrowRight",
	last: (orientation: Orientation) =>
		orientation === "horizontal" ? "ArrowUp" : "ArrowLeft",
};

/**
 * The button that toggles the menu.
 */
export function MenuTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, MenuTriggerProps<T>>,
) {
	const rootContext = useMenuRootContext();
	const context = useMenuContext();
	const optionalMenubarContext = useOptionalMenubarContext();
	const optionalNavigationMenuContext = useOptionalNavigationMenuContext();

	const { direction } = useLocale();

	const mergedProps = merge(
		{
			id: rootContext.generateId("trigger"),
		},
		props as MenuTriggerProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"id",
		"disabled",
		"onPointerDown",
		"onClick",
		"onKeyDown",
		"onMouseOver",
		"onMouseLeave",
		"onFocus",
	);

	let key = () => rootContext.value();

	if (optionalMenubarContext !== undefined) {
		key = () => rootContext.value() ?? mergedProps.id!;
		onSettled(() => {
			optionalMenubarContext.setLastValue((prev) => prev ?? untrack(key));
		});
	}

	const tagName = createTagName(
		() => context.triggerRef(),
		() => "button",
	);

	const isNativeLink = createMemo(() => {
		return (
			tagName() === "a" && context.triggerRef()?.getAttribute("href") != null
		);
	});

	// When native link focus the trigger instead of the content when current menu is active.
	createEffect(
		() => optionalMenubarContext?.value(),
		(value) => {
			if (!untrack(isNativeLink)) return;
			if (
				value === untrack(key) &&
				!untrack(() => optionalNavigationMenuContext?.openedByHover())
			)
				untrack(() => context.triggerRef())?.focus();
		},
	);

	// Hovering the trigger opens its Menubar menu while another one is active.
	// The click that follows must keep it open instead of closing it.
	let openedByHover = false;

	if (
		optionalMenubarContext !== undefined &&
		optionalNavigationMenuContext === undefined
	) {
		createEffect(
			() => context.isOpen(),
			(isOpen) => {
				if (!isOpen) openedByHover = false;
			},
		);
	}

	const handleClick = () => {
		if (optionalMenubarContext !== undefined) {
			// When opened by click, automatically focus Menubar menus
			if (!context.isOpen()) {
				optionalNavigationMenuContext?.setOpenedByHover(false);
				if (!optionalMenubarContext.autoFocusMenu()) {
					optionalMenubarContext.setAutoFocusMenu(true);
				}
				context.open(false);
			} else {
				if (optionalMenubarContext.value() === key())
					optionalMenubarContext.closeMenu();
			}
		} else context.toggle(true);
	};

	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerDown);

		e.currentTarget.dataset.pointerType = e.pointerType;

		// For consistency with native, open the select on mouse down (main button), but touch up.
		if (!mergedProps.disabled && e.pointerType !== "touch" && e.button === 0) {
			if (openedByHover && context.isOpen()) {
				// Prevent trigger from stealing focus from the active item.
				e.preventDefault();
			} else {
				handleClick();
			}

			openedByHover = false;
		}
	};

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, mergedProps.onClick);

		if (!mergedProps.disabled) {
			if (e.currentTarget.dataset.pointerType === "touch") handleClick();
		}
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		callHandler(e, mergedProps.onKeyDown);

		if (mergedProps.disabled) {
			return;
		}

		if (isNativeLink()) {
			switch (e.key) {
				case "Enter":
				case " ":
					return;
			}
		}

		// For consistency with native, open the menu on key down.
		switch (e.key) {
			case "Enter":
			case " ":
			case MENU_KEYS.first(rootContext.orientation()):
				e.stopPropagation();
				e.preventDefault();
				e.currentTarget.scrollIntoView({ block: "nearest" });
				context.open("first");
				optionalNavigationMenuContext?.setOpenedByHover(false);
				optionalMenubarContext?.setAutoFocusMenu(true);
				optionalMenubarContext?.setValue(key);
				break;
			case MENU_KEYS.last(rootContext.orientation()):
				e.stopPropagation();
				e.preventDefault();
				context.open("last");
				optionalNavigationMenuContext?.setOpenedByHover(false);
				break;
			case MENUBAR_KEYS.next(direction(), rootContext.orientation()):
				if (optionalMenubarContext === undefined) break;
				e.stopPropagation();
				e.preventDefault();
				optionalNavigationMenuContext?.setOpenedByHover(false);
				optionalMenubarContext.nextMenu();
				break;
			case MENUBAR_KEYS.previous(direction(), rootContext.orientation()):
				if (optionalMenubarContext === undefined) break;
				e.stopPropagation();
				e.preventDefault();
				optionalNavigationMenuContext?.setOpenedByHover(false);
				optionalMenubarContext.previousMenu();
				break;
		}
	};

	const onMouseOver: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, mergedProps.onMouseOver);

		// Skip touch event
		if (context.triggerRef()?.dataset.pointerType === "touch") return;

		// When one of the menubar menus is open, automatically open others on trigger hover
		if (
			!mergedProps.disabled &&
			optionalMenubarContext !== undefined &&
			optionalMenubarContext.value() !== undefined
		) {
			// A link navigates on click and a NavigationMenu opens on hover, so a
			// click on their trigger still closes the menu.
			if (
				optionalNavigationMenuContext === undefined &&
				!isNativeLink() &&
				optionalMenubarContext.autoFocusMenu() &&
				optionalMenubarContext.value() !== key()
			) {
				openedByHover = true;
			}

			if (!optionalMenubarContext.autoFocusMenu())
				optionalNavigationMenuContext?.setOpenedByHover(true);
			optionalMenubarContext.setValue(key);
		}
	};

	const onMouseLeave: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, mergedProps.onMouseLeave);

		openedByHover = false;
	};

	const onFocus: JSX.EventHandlerUnion<HTMLElement, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onFocus);

		if (
			optionalMenubarContext !== undefined &&
			e.currentTarget.dataset.pointerType !== "touch"
		)
			optionalMenubarContext.setValue(key);
	};

	createEffect(
		() => mergedProps.id!,
		(id) => context.registerTriggerId(id),
	);

	return (
		<ButtonRoot<
			Component<
				Omit<
					MenuTriggerRenderProps,
					Exclude<keyof ButtonRootRenderProps, "role">
				>
			>
		>
			ref={[context.setTriggerRef, untrack(() => mergedProps.ref)]}
			data-kb-menu-value-trigger={rootContext.value()}
			id={mergedProps.id}
			disabled={mergedProps.disabled}
			aria-haspopup="true"
			aria-expanded={context.isOpen() ? "true" : "false"}
			aria-controls={context.isOpen() ? context.contentId() : undefined}
			data-highlighted={
				key() !== undefined && optionalMenubarContext?.value() === key()
					? true
					: undefined
			}
			tabindex={
				optionalMenubarContext !== undefined
					? optionalMenubarContext.value() === key() ||
						optionalMenubarContext.lastValue() === key()
						? 0
						: -1
					: context.isOpen() && rootContext.isModal()
						? // A modal menu aria-hides everything outside its content, trigger included,
							// and a focusable element must not sit in an aria-hidden subtree.
							-1
						: undefined
			}
			onPointerDown={onPointerDown}
			onMouseOver={onMouseOver}
			onMouseLeave={onMouseLeave}
			onClick={onClick}
			onKeyDown={onKeyDown}
			onFocus={onFocus}
			role={optionalMenubarContext !== undefined ? "menuitem" : undefined}
			{...context.dataset()}
			{...others}
		/>
	);
}
