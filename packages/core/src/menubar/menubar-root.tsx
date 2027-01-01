/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/ea6376900d54af536dbb7b71b4fefd6ec2ce9dc0/packages/react/menubar/src/Menubar.tsx
 */

import type { Orientation } from "@kobalte/utils";
import { createControllableSignal } from "@solid-primitives/controlled-signal";
import { createInteractOutside } from "@solid-primitives/interaction";
import { isServer, type ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	omit,
	type Ref,
	type Setter,
	untrack,
} from "solid-js";
import { isInTopLayer } from "../dismissable-layer/layer-stack.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	MenubarContext,
	type MenubarContextValue,
	type MenubarDataSet,
} from "./menubar-context.tsx";

export interface MenubarRootOptions {
	/**
	 * The value of the menu that should be selected when initially rendered.
	 * This highlights and focuses its trigger, but doesn't open the menu on its
	 * own. Use when you do not need to control the value state.
	 */
	defaultValue?: string;

	/**
	 * The controlled value of the selected menu, whose trigger is highlighted. A
	 * menu can be selected without being open. Changing the value opens the new
	 * menu only if another one is already open. Should be used in conjunction
	 * with onValueChange.
	 */
	value?: string | null;

	/**
	 * Event handler called when the selected menu changes. To know when a menu
	 * opens or closes, use `onOpenChange` on `Menubar.Menu`.
	 */
	onValueChange?: (value: string | undefined | null) => void;

	/** When true, keyboard navigation will loop from last item to first, and vice versa. (default: true) */
	loop?: boolean;

	/** When true, click on alt by itsef will focus this Menubar (some browsers interfere) */
	focusOnAlt?: boolean;

	/** The orientation of the menubar. */
	orientation?: Orientation;

	autoFocusMenu?: boolean;
	onAutoFocusMenuChange?: Setter<boolean>;
}

export interface MenubarRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
}

export interface MenubarRootRenderProps extends MenubarRootCommonProps {
	role: "menubar";
	"data-orientation": "horizontal" | "vertical";
	"aria-orientation": "horizontal" | "vertical";
}

export type MenubarRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = MenubarRootOptions & Partial<MenubarRootCommonProps<ElementOf<T>>>;

interface MenuEntry {
	value: string;
	refs: Array<HTMLElement>;
	triggerRef?: Accessor<HTMLElement | undefined>;
}

/** The trigger accessor identifies a menu even when its value changes. */
function isSameMenu(
	menu: MenuEntry,
	value: string,
	triggerRef: MenuEntry["triggerRef"],
) {
	return triggerRef !== undefined
		? menu.triggerRef === triggerRef
		: menu.value === value;
}

/**
 * A visually persistent menu common in desktop applications that provides quick access to a consistent set of commands.
 */
export function MenubarRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, MenubarRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});
	const defaultId = `menubar-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{ id: defaultId, loop: true, orientation: "horizontal" } as const,
		props as MenubarRootProps,
	);

	const others = omit(
		mergedProps as typeof mergedProps & { id: string },
		"ref",
		"value",
		"defaultValue",
		"onValueChange",
		"loop",
		"focusOnAlt",
		"autoFocusMenu",
		"onAutoFocusMenuChange",
		"orientation",
	);

	const [value, setValue] = createControllableSignal<string | null | undefined>(
		{
			value: () => mergedProps.value,
			defaultValue: () => mergedProps.defaultValue,
			onChange: (value) => mergedProps.onValueChange?.(value),
		},
	);

	// The last non-null menubar value, derived so the roving tabindex sees it in
	// the same flush as `value`. MenuTrigger still seeds it on mount.
	const [lastValue, setLastValue] = createSignal<string | undefined>(
		(prev?: string) => value() ?? prev,
		{ ownedWrite: true },
	);

	const [menuEntries, setMenuEntries] = createSignal<MenuEntry[]>([]);

	const menuRefs = createMemo(
		() => new Map(menuEntries().map(({ value, refs }) => [value, refs])),
	);

	const findMenu = (direction: 1 | -1) => {
		const menus = [...menuEntries()];
		const current = value();
		if (direction === -1 && current != null) menus.reverse();

		const currentIndex =
			current == null ? -1 : menus.findIndex((menu) => menu.value === current);
		const isEnabled = ({ triggerRef }: MenuEntry) =>
			!triggerRef?.()?.matches(
				":disabled, [data-disabled], [aria-disabled='true']",
			);

		return (
			menus.slice(currentIndex + 1).find(isEnabled) ??
			(mergedProps.loop
				? menus.slice(0, Math.max(currentIndex, 0)).find(isEnabled)
				: undefined)
		);
	};

	const moveMenu = (direction: 1 | -1) => {
		const next = findMenu(direction);
		if (next !== undefined) setValue(next.value);
	};

	const [autoFocusMenu, setAutoFocusMenu] = createControllableSignal({
		value: () => mergedProps.autoFocusMenu,
		defaultValue: () => false,
		onChange: (value) => mergedProps.onAutoFocusMenuChange?.(value),
	});

	const expanded = () => {
		return value() && autoFocusMenu() && !value()?.includes("link-trigger-");
	};

	const dataset: Accessor<MenubarDataSet> = createMemo(() => ({
		"data-expanded": expanded() ? "" : undefined,
		"data-closed": !expanded() ? "" : undefined,
	}));

	const context: MenubarContextValue = {
		dataset,
		value,
		setValue,
		lastValue,
		setLastValue,
		menus: () => new Set([...menuRefs().keys()]),
		menuRefs: () => [...menuRefs().values()].flat(),
		menuRefMap: () => menuRefs(),
		registerMenu: (value, refs, triggerRef) => {
			setMenuEntries((prev) => {
				const entry = { value, refs, triggerRef };
				const index = prev.findIndex((menu) =>
					isSameMenu(menu, value, triggerRef),
				);
				// Replace in place so a menu keeps its position when its value changes.
				return index === -1
					? [...prev, entry]
					: prev.map((menu, i) => (i === index ? entry : menu));
			});
		},
		unregisterMenu: (value, triggerRef) => {
			setMenuEntries((prev) =>
				prev.filter((menu) => !isSameMenu(menu, value, triggerRef)),
			);
		},
		hasNextMenu: () => findMenu(1) !== undefined,
		hasPreviousMenu: () => findMenu(-1) !== undefined,
		nextMenu: () => moveMenu(1),
		previousMenu: () => moveMenu(-1),
		closeMenu: () => {
			setAutoFocusMenu(false);
			setValue(undefined);
		},
		autoFocusMenu: () => autoFocusMenu()!,
		setAutoFocusMenu: setAutoFocusMenu as Setter<boolean>,
		generateId: (suffix: string) => `${untrack(() => others.id)}-${suffix}`,
		orientation: () => mergedProps.orientation!,
	};

	createEffect(
		() => value(),
		(val) => {
			if (val == null) setAutoFocusMenu(false);
		},
	);

	createInteractOutside(
		{
			disabled: () => value() == null,
			onInteractOutside: () => {
				context.closeMenu();
				setTimeout(() => context.closeMenu());
			},
			shouldExcludeElement: (element) => {
				return (
					isInTopLayer(element) ||
					untrack(() => [ref(), ...menuRefs().values()])
						.flat()
						.some((ref) => ref?.contains(element))
				);
			},
		},
		ref,
	);

	const keydownHandler = (e: KeyboardEvent) => {
		if (e.key === "Alt") {
			e.preventDefault();
			e.stopPropagation();
			if (context.value() === undefined) context.nextMenu();
			else context.closeMenu();
		}
	};

	createEffect(
		() => mergedProps.focusOnAlt,
		(focusOnAlt) => {
			if (isServer) return;
			if (focusOnAlt) window.addEventListener("keydown", keydownHandler);
			else window.removeEventListener("keydown", keydownHandler);
			return () => window.removeEventListener("keydown", keydownHandler);
		},
	);

	return (
		<MenubarContext value={context}>
			<Polymorphic<MenubarRootRenderProps>
				as="div"
				ref={[setRef, untrack(() => mergedProps.ref)] as any}
				role="menubar"
				data-orientation={mergedProps.orientation!}
				aria-orientation={mergedProps.orientation!}
				{...others}
			/>
		</MenubarContext>
	);
}
