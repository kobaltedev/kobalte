import type { Orientation } from "@kobalte/utils";
import {
	createEffect,
	createSignal,
	createUniqueId,
	omit,
	onFlush,
	type ParentProps,
	untrack,
} from "solid-js";

import { useOptionalMenubarContext } from "../menubar/menubar-context.tsx";
import { createDisclosureState } from "../primitives/create-disclosure-state/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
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

	const mergedProps = mergeDefaults(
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

	// The menubar-driven open state, but only while the menubar selects this
	// menu. A user open writes `true` and asks the menubar to select the menu;
	// if a controlled menubar value declines, the menu must stay closed.
	const menubarSelectsThis = () =>
		inMenubar && optionalMenubarContext!.value() === mergedProps.value;
	const isMenubarOpen = () => menubarOpen() && menubarSelectsThis();

	// The open state last reported through `onOpenChange`, so a menubar-driven
	// change to an uncontrolled menu is reported once and a user-driven one is
	// not reported twice.
	let reportedOpen = untrack(isMenubarOpen);

	// For a controlled menu: the open state a user action just reported, so
	// the menubar change it caused (selecting this menu) is not reported again.
	let userReportedOpen: boolean | undefined;

	// What the menubar wants for a controlled menu: closed when it selects
	// another menu or none, open when it selects this one with `autoFocusMenu`
	// on, and no opinion when it selects this one without `autoFocusMenu`.
	const menubarWantsOpen = (): boolean | undefined => {
		if (optionalMenubarContext!.value() !== mergedProps.value) return false;
		return optionalMenubarContext!.autoFocusMenu() ? true : undefined;
	};

	const disclosureState = createDisclosureState({
		open: () =>
			inMenubar && mergedProps.open === undefined
				? isMenubarOpen()
				: mergedProps.open,
		defaultOpen: () => mergedProps.defaultOpen,
		onOpenChange: (isOpen) => {
			if (inMenubar) {
				setMenubarOpen(isOpen);
				reportedOpen = isOpen;
				userReportedOpen = isOpen;
				// The flag only covers the flush this action causes. If that flush
				// does not re-run the report effect, a later menubar change must
				// not be skipped because of it.
				onFlush(() => {
					userReportedOpen = undefined;
				});
				// Opening a menu selects it in the menubar, in the same event.
				if (isOpen) optionalMenubarContext!.setValue(mergedProps.value!);
			}
			mergedProps.onOpenChange?.(isOpen);
		},
	});

	if (inMenubar) {
		// Report a menubar-driven open change, as opening or closing the menu
		// from an effect used to.
		let mounted = false;
		let lastWantsOpen: boolean | undefined;
		createEffect(
			() => ({ isOpen: isMenubarOpen(), wantsOpen: menubarWantsOpen() }),
			({ isOpen, wantsOpen }) => {
				const controlledOpen = untrack(() => mergedProps.open);
				const isMount = !mounted;
				mounted = true;
				const wantsChanged = wantsOpen !== lastWantsOpen;
				lastWantsOpen = wantsOpen;
				const alreadyReported = userReportedOpen;
				userReportedOpen = undefined;

				if (controlledOpen === undefined) {
					if (isOpen === reportedOpen) return;
					reportedOpen = isOpen;
					mergedProps.onOpenChange?.(isOpen);
					return;
				}

				// A controlled menu follows `open`, so report when what the menubar
				// wants changes and differs from it. Only a change counts: a user
				// close that leaves this menu selected must not be reopened. Skip
				// the mount run, where a controlled `open` of true selects the menu
				// below and the menubar has not caught up yet, and a change the user
				// action that caused it has already reported.
				reportedOpen = isOpen;
				if (isMount || !wantsChanged || wantsOpen === undefined) return;
				if (wantsOpen === alreadyReported) return;
				if (wantsOpen !== controlledOpen) mergedProps.onOpenChange?.(wantsOpen);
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
