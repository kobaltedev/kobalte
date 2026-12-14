import type { Orientation } from "@kobalte/utils";
import {
	createEffect,
	createSignal,
	createUniqueId,
	merge,
	omit,
	type ParentProps,
	untrack,
} from "solid-js";

import { useOptionalMenubarContext } from "../menubar/menubar-context.tsx";
import { createDisclosureState } from "../primitives/index.ts";
import { Menu, type MenuOptions } from "./menu.tsx";
import { useOptionalMenuContext } from "./menu-context.tsx";
import {
	MenuRootContext,
	type MenuRootContextValue,
} from "./menu-root-context.tsx";

export interface MenuRootOptions extends MenuOptions {
	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * Whether the menu should be the only visible content for screen readers.
	 * When set to `true`:
	 * - interaction with outside elements will be disabled.
	 * - scroll will be locked.
	 * - focus will be locked inside the menu content.
	 * - elements outside the menu content will not be visible for screen readers.
	 */
	modal?: boolean;

	/** Whether the scroll should be locked even if the menu is not modal. */
	preventScroll?: boolean;

	/**
	 * Used to force mounting the menu (portal, positioner and content) when more control is needed.
	 * Useful when controlling animation with SolidJS animation libraries.
	 */
	forceMount?: boolean;

	/** The orientation of the menu. */
	orientation?: Orientation;

	/**
	 * A unique value that associates the item with an active value
	 * when the navigation menu is controlled.
	 * This prop is managed automatically when uncontrolled.
	 * Only used inside a Menubar.
	 */
	value?: string;
}

export interface MenuRootProps extends ParentProps<MenuRootOptions> {}

/**
 * Root component for a menu, provide context for its children.
 * Used to build dropdown menu, context menu and menubar.
 */
export function MenuRoot(props: MenuRootProps) {
	const optionalMenubarContext = useOptionalMenubarContext();

	const defaultId = `menu-${createUniqueId()}`;

	const mergedProps = merge(
		{
			id: defaultId,
			modal: true,
		},
		props,
	);

	const others = omit(
		mergedProps,
		"id",
		"modal",
		"preventScroll",
		"forceMount",
		"open",
		"defaultOpen",
		"onOpenChange",
		"value",
		"orientation",
	);

	// A top-level menu inside a Menubar or NavigationMenu follows the menubar
	// value: it opens when the menubar selects it with `autoFocusMenu` on, and
	// closes when the menubar selects another menu or none.
	const inMenubar =
		optionalMenubarContext !== undefined &&
		useOptionalMenuContext() === undefined;

	// The menubar-driven open state. It is derived, so the trigger and content
	// see it in the same flush as the menubar value, instead of an effect
	// opening or closing the menu after the fact. `open()`/`close()` still
	// write it.
	const [menubarOpen, setMenubarOpen] = createSignal<boolean>(
		(prev?: boolean) => {
			if (!inMenubar) return false;
			if (optionalMenubarContext!.value() !== mergedProps.value) return false;
			if (optionalMenubarContext!.autoFocusMenu()) return true;
			return prev ?? untrack(() => !!mergedProps.defaultOpen);
		},
		{ ownedWrite: true },
	);

	// The open state last reported through `onOpenChange`, so a menubar-driven
	// change is reported once and a user-driven one is not reported twice.
	let reportedOpen = untrack(() => mergedProps.open ?? menubarOpen());

	const disclosureState = createDisclosureState({
		open: () =>
			inMenubar && mergedProps.open === undefined
				? menubarOpen()
				: mergedProps.open,
		defaultOpen: () => mergedProps.defaultOpen,
		onOpenChange: (isOpen) => {
			if (inMenubar) {
				setMenubarOpen(isOpen);
				reportedOpen = isOpen;
				// Opening a menu selects it in the menubar, in the same event.
				if (isOpen) optionalMenubarContext!.setValue(mergedProps.value!);
			}
			mergedProps.onOpenChange?.(isOpen);
		},
	});

	if (inMenubar) {
		// Report a menubar-driven open change, as opening or closing the menu
		// from an effect used to.
		createEffect(
			() => menubarOpen(),
			(isOpen) => {
				if (isOpen === reportedOpen) return;
				reportedOpen = isOpen;
				mergedProps.onOpenChange?.(isOpen);
			},
		);

		// A controlled `open` set to true from outside selects the menu in the
		// menubar, since no `onOpenChange` runs for it.
		createEffect(
			() => mergedProps.open,
			(open) => {
				if (open) optionalMenubarContext!.setValue(mergedProps.value!);
			},
		);
	}

	const context: MenuRootContextValue = {
		isModal: () => mergedProps.modal ?? true,
		preventScroll: () => mergedProps.preventScroll ?? context.isModal(),
		forceMount: () => mergedProps.forceMount ?? false,
		generateId: (suffix: string) =>
			`${untrack(() => mergedProps.id)}-${suffix}`,
		value: () => mergedProps.value,
		orientation: () =>
			mergedProps.orientation ??
			optionalMenubarContext?.orientation() ??
			"horizontal",
	};

	return (
		<MenuRootContext value={context}>
			<Menu
				open={disclosureState.isOpen()}
				onOpenChange={disclosureState.setIsOpen}
				{...others}
			/>
		</MenuRootContext>
	);
}
