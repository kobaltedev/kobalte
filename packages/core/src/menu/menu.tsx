/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/81b25f4b40c54f72aeb106ca0e64e1e09655153e/packages/react/menu/src/Menu.tsx
 */

import { createPresence } from "@solid-primitives/presence";
import {
	type Accessor,
	createEffect,
	createMemo,
	createSignal,
	omit,
	onSettled,
	type ParentProps,
	Show,
	untrack,
} from "solid-js";
import { createListState } from "../list/index.ts";
import { useOptionalMenubarContext } from "../menubar/menubar-context.tsx";
import { useOptionalNavigationMenuContext } from "../navigation-menu/navigation-menu-context.tsx";
import { Popper, type PopperRootOptions } from "../popper/index.tsx";
import type { Placement } from "../popper/utils.ts";
import type { CollectionItemWithRef } from "../primitives/create-collection/index.ts";
import { createDisclosureState } from "../primitives/create-disclosure-state/index.ts";
import {
	createDomCollection,
	useOptionalDomCollectionContext,
} from "../primitives/create-dom-collection/index.ts";
import { createInertOutside } from "../primitives/create-inert-outside/index.ts";
import { createRegisterId } from "../primitives/create-register-id/index.ts";
import { hasFocusMovedOutside } from "../primitives/has-focus-moved-outside/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import type { FocusStrategy } from "../selection/index.ts";
import {
	MenuContext,
	type MenuContextValue,
	type MenuDataSet,
	useOptionalMenuContext,
} from "./menu-context.tsx";
import { useMenuRootContext } from "./menu-root-context.tsx";
import { type GraceIntent, isPointerInGraceArea, type Side } from "./utils.ts";

export interface MenuOptions
	extends Omit<
		PopperRootOptions,
		"anchorRef" | "contentRef" | "onCurrentPlacementChange"
	> {
	/** The controlled open state of the menu. */
	open?: boolean;

	/**
	 * The default open state when initially rendered.
	 * Useful when you do not need to control the open state.
	 */
	defaultOpen?: boolean;

	/** Event handler called when the open state of the menu changes. */
	onOpenChange?: (isOpen: boolean) => void;
}

export interface MenuProps extends ParentProps<MenuOptions> {}

/**
 * Container for menu items and nested menu, provide context for its children.
 */
export function Menu(props: MenuProps) {
	const rootContext = useMenuRootContext();
	const parentDomCollectionContext = useOptionalDomCollectionContext();
	const parentMenuContext = useOptionalMenuContext();
	const optionalMenubarContext = useOptionalMenubarContext();
	const optionalNavigationMenuContext = useOptionalNavigationMenuContext();

	const mergedProps = mergeDefaults(
		{
			placement: untrack(() =>
				rootContext.orientation() === "horizontal"
					? "bottom-start"
					: "right-start",
			),
		} as const,
		props,
	);

	const others = omit(mergedProps, "open", "defaultOpen", "onOpenChange");

	let pointerGraceTimeoutId = 0;
	let pointerGraceIntent: GraceIntent | null = null;
	let pointerDir: Side = "right";

	const [triggerId, setTriggerId] = createSignal<string | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [contentId, setContentId] = createSignal<string | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	const [triggerRef, setTriggerRef] = createSignal<HTMLElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [contentRef, setContentRef] = createSignal<HTMLDivElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	// A top-level menu inside a Menubar or NavigationMenu follows the menubar
	// value: it opens when the menubar selects it with `autoFocusMenu` on, and
	// closes when the menubar selects another menu or none.
	const inMenubar =
		parentMenuContext === undefined && optionalMenubarContext !== undefined;
	const isMenubarSelected = () =>
		optionalMenubarContext!.value() === rootContext.value();

	// Derived from the menubar state so readers see it in the same flush as the
	// menubar value, instead of an effect calling `open("first")`. `open()`
	// still writes it.
	const [focusStrategy, setFocusStrategy] = createSignal<
		FocusStrategy | boolean
	>((prev?: FocusStrategy | boolean) =>
		inMenubar && isMenubarSelected() && optionalMenubarContext!.autoFocusMenu()
			? optionalNavigationMenuContext?.openedByHover()
				? false
				: "first"
			: (prev ?? true),
	);
	const [currentPlacement, setCurrentPlacement] = createSignal<Placement>(
		untrack(() => others.placement!),
	);
	const [nestedMenus, setNestedMenus] = createSignal<HTMLElement[]>([]);
	// Child layers registered with the root content's DismissableLayer, such as a
	// Popover or Select portalled out of the menu. They stay among the inert
	// targets so the modal menu doesn't hide overlays it opened itself (#766).
	const [nestedLayers, setNestedLayers] = createSignal<Element[]>([]);

	const [items, setItems] = createSignal<CollectionItemWithRef[]>([]);

	const { DomCollectionProvider } = createDomCollection({
		items,
		onItemsChange: setItems,
	});

	const disclosureState = createDisclosureState({
		open: () => mergedProps.open,
		defaultOpen: () => mergedProps.defaultOpen,
		onOpenChange: (isOpen) => mergedProps.onOpenChange?.(isOpen),
	});

	// Identifies the current opening, so a delayed close can tell that the menu
	// was closed and opened again in the meantime.
	let openCount = 0;

	createEffect(
		() => disclosureState.isOpen(),
		(isOpen) => {
			if (isOpen) openCount++;
		},
	);

	const { isMounted: contentPresent } = createPresence(
		() => rootContext.forceMount() || disclosureState.isOpen() || undefined,
		{ transitionDuration: 0, animations: true, element: contentRef },
	);

	const listState = createListState({
		selectionMode: "none",
		dataSource: items,
	});

	// The strategy of the last `open()`, used when the keyboard takes over a menu
	// opened by hover (which is already open, so nothing else would apply it).
	let requestedStrategy: FocusStrategy | boolean = "first";

	const open = (focusStrategy: FocusStrategy | boolean) => {
		requestedStrategy = focusStrategy;
		setFocusStrategy(focusStrategy);
		disclosureState.open();
	};

	const close = (recursively = false) => {
		disclosureState.close();

		if (recursively && parentMenuContext) {
			parentMenuContext.close(true);
		}
	};

	const toggle = (focusStrategy: FocusStrategy | boolean) => {
		setFocusStrategy(focusStrategy);
		disclosureState.toggle();
	};

	const _focusContent = (onlyIfFocusedInside = false) => {
		const content = contentRef();
		if (!content) {
			return;
		}

		if (
			onlyIfFocusedInside &&
			untrack(() => hasFocusMovedOutside(content, nestedMenus()))
		) {
			return;
		}

		content.focus({ preventScroll: true });
		listState.selectionManager().setFocused(true);
		listState.selectionManager().setFocusedKey(undefined);
	};

	const focusContent = (onlyIfFocusedInside = false) => {
		if (optionalNavigationMenuContext != null)
			setTimeout(() => _focusContent(onlyIfFocusedInside));
		else _focusContent(onlyIfFocusedInside);
	};

	const registerNestedMenu = (element: HTMLElement) => {
		setNestedMenus((prev) => [...prev, element]);

		const parentUnregister = parentMenuContext?.registerNestedMenu(element);

		return () => {
			setNestedMenus((prev) => prev.filter((item) => item !== element));
			parentUnregister?.();
		};
	};

	const isPointerMovingToSubmenu = (e: PointerEvent) => {
		const isMovingTowards = pointerDir === pointerGraceIntent?.side;
		return isMovingTowards && isPointerInGraceArea(e, pointerGraceIntent?.area);
	};

	const onItemEnter = (e: PointerEvent) => {
		if (isPointerMovingToSubmenu(e)) {
			e.preventDefault();
		}
	};

	const onItemLeave = (e: PointerEvent) => {
		if (isPointerMovingToSubmenu(e)) {
			return;
		}

		// The pointer can leave an item (or move over a disabled one) after focus
		// moved elsewhere, e.g. to a dialog the item opened or while a hover-opened
		// NavigationMenu left focus on its trigger or an outside element.
		focusContent(true);
	};

	const onTriggerLeave = (e: PointerEvent) => {
		if (isPointerMovingToSubmenu(e)) {
			e.preventDefault();
		}
	};

	// aria-hide everything except the content (better supported equivalent to setting aria-modal)
	createInertOutside(
		contentRef,
		() => {
			const el = contentRef();
			return el
				? ([el, ...nestedMenus(), ...nestedLayers()] as HTMLElement[])
				: [];
		},
		() =>
			parentMenuContext == null &&
			disclosureState.isOpen() &&
			rootContext.isModal(),
	);

	createEffect(
		() => contentRef(),
		(contentEl) => {
			if (!contentEl || !parentMenuContext) return;
			const parentUnregister = parentMenuContext.registerNestedMenu(contentEl);
			return () => parentUnregister();
		},
	);

	createEffect(
		() => [rootContext.value(), contentRef(), nestedMenus()] as const,
		([rootValue, contentEl, menus]) => {
			if (parentMenuContext !== undefined) return;
			optionalMenubarContext?.registerMenu(
				rootValue!,
				[contentEl!, ...menus],
				triggerRef,
			);
		},
	);

	// Focusing the trigger of the menu the menubar selects is the only side
	// effect here; the open state and focus strategy are derived above.
	createEffect(
		() => {
			if (!inMenubar) return undefined;
			return {
				selected: isMenubarSelected(),
				trigger: triggerRef(),
				autoFocus: optionalMenubarContext!.autoFocusMenu(),
				openedByHover: !!optionalNavigationMenuContext?.openedByHover(),
			};
		},
		(state, prev) => {
			if (!state?.selected || state.openedByHover) return;
			// When the menu was already selected (e.g. it closes after an item is
			// selected), don't scroll back from where the item's link led.
			state.trigger?.focus({ preventScroll: prev?.selected === true });
		},
	);

	// A menu opened by hover has no focus. When the keyboard takes over, move
	// focus to its first item, as a keyboard open would have done.
	let wasOpenedByHover = false;
	createEffect(
		() =>
			inMenubar &&
			isMenubarSelected() &&
			!!optionalNavigationMenuContext?.openedByHover(),
		(openedByHover) => {
			const handedOver = wasOpenedByHover && !openedByHover;
			wasOpenedByHover = openedByHover;
			if (!handedOver || !untrack(() => disclosureState.isOpen())) return;
			untrack(() => {
				const manager = listState.selectionManager();
				manager.setFocused(true);
				const collection = listState.collection();
				manager.setFocusedKey(
					requestedStrategy === "last"
						? collection.getLastKey()
						: collection.getFirstKey(),
				);
			});
		},
	);

	// Unregister through onSettled's cleanup: Solid 2.0.5 throws
	// REACTIVE_WRITE_IN_OWNED_SCOPE for a signal write inside `onCleanup`.
	onSettled(() => () => {
		if (parentMenuContext !== undefined) return;
		optionalMenubarContext?.unregisterMenu(rootContext.value()!, triggerRef);
	});

	const dataset: Accessor<MenuDataSet> = createMemo(() => ({
		"data-expanded": disclosureState.isOpen() ? "" : undefined,
		"data-closed": !disclosureState.isOpen() ? "" : undefined,
	}));

	const context: MenuContextValue = {
		dataset,
		isOpen: disclosureState.isOpen,
		openCount: () => openCount,
		contentPresent,
		nestedMenus,
		currentPlacement,
		pointerGraceTimeoutId: () => pointerGraceTimeoutId,
		autoFocus: focusStrategy,
		listState: () => listState,
		parentMenuContext: () => parentMenuContext,
		triggerRef,
		contentRef,
		triggerId,
		contentId,
		setTriggerRef,
		setContentRef,
		open,
		close,
		toggle,
		focusContent: () => focusContent(),
		onItemEnter,
		onItemLeave,
		onTriggerLeave,
		setPointerDir: (dir: Side) => (pointerDir = dir),
		setPointerGraceTimeoutId: (id: number) => (pointerGraceTimeoutId = id),
		setPointerGraceIntent: (intent: GraceIntent | null) =>
			(pointerGraceIntent = intent),
		registerNestedMenu,
		setNestedLayers,
		registerItemToParentDomCollection: parentDomCollectionContext?.registerItem,
		registerTriggerId: createRegisterId(setTriggerId),
		registerContentId: createRegisterId(setContentId),
	};

	return (
		<DomCollectionProvider>
			<MenuContext value={context}>
				<Show
					when={optionalNavigationMenuContext === undefined}
					fallback={others.children}
				>
					<Popper
						anchorRef={triggerRef}
						contentRef={contentRef}
						onCurrentPlacementChange={setCurrentPlacement}
						{...others}
					/>
				</Show>
			</MenuContext>
		</DomCollectionProvider>
	);
}
