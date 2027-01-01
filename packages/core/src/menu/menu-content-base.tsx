/*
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
import { createFocusTrap } from "@solid-primitives/focus";
import type {
	FocusOutsideEvent,
	InteractOutsideEvent,
	PointerDownOutsideEvent,
} from "@solid-primitives/interaction";

import { combineStyle } from "@solid-primitives/props";
import { afterPaint } from "@solid-primitives/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createEffect,
	createSignal,
	createUniqueId,
	omit,
	onSettled,
	type Ref,
	Show,
	untrack,
} from "solid-js";
import {
	DismissableLayer,
	type DismissableLayerRenderProps,
} from "../dismissable-layer/index.ts";
import { useLocale } from "../i18n/i18n-provider.tsx";
import { createSelectableList } from "../list/index.ts";
import { useOptionalMenubarContext } from "../menubar/menubar-context.tsx";
import { useOptionalNavigationMenuContext } from "../navigation-menu/navigation-menu-context.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { Popper } from "../popper/index.tsx";
import { setFocusReturnTarget } from "../primitives/focus-return-target/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import { type MenuDataSet, useMenuContext } from "./menu-context.tsx";
import { useMenuRootContext } from "./menu-root-context.tsx";
import { MENUBAR_KEYS } from "./menu-trigger.tsx";

export interface MenuContentBaseOptions {
	/**
	 * Event handler called when focus moves into the component after opening.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onOpenAutoFocus?: (event: Event) => void;

	/**
	 * Event handler called when focus moves to the trigger after closing.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onCloseAutoFocus?: (event: Event) => void;

	/**
	 * Event handler called when the escape key is down.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onEscapeKeyDown?: (event: KeyboardEvent) => void;

	/**
	 * Event handler called when a pointer event occurs outside the bounds of the component.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onPointerDownOutside?: (event: PointerDownOutsideEvent) => void;

	/**
	 * Event handler called when the focus moves outside the bounds of the component.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onFocusOutside?: (event: FocusOutsideEvent) => void;

	/**
	 * Event handler called when an interaction (pointer or focus event) happens outside the bounds of the component.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onInteractOutside?: (event: InteractOutsideEvent) => void;
}

export interface MenuContentBaseCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	onPointerEnter: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocusIn: JSX.EventHandlerUnion<T, FocusEvent>;
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
	style?: JSX.CSSProperties | string;
}

export interface MenuContentBaseRenderProps
	extends MenuContentBaseCommonProps,
		DismissableLayerRenderProps,
		MenuDataSet {
	role: "menu";
	tabindex: number | undefined;
	"aria-labelledby": string | undefined;
	"data-orientation": Orientation;
}

export type MenuContentBaseProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = MenuContentBaseOptions & Partial<MenuContentBaseCommonProps<ElementOf<T>>>;

export function MenuContentBase<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, MenuContentBaseProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const rootContext = useMenuRootContext();
	const context = useMenuContext();
	const optionalMenubarContext = useOptionalMenubarContext();
	const optionalNavigationMenuContext = useOptionalNavigationMenuContext();

	const { direction } = useLocale();

	const mergedProps = mergeDefaults(
		{
			id: rootContext.generateId(`content-${createUniqueId()}`),
		},
		props as MenuContentBaseProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"id",
		"style",
		"onOpenAutoFocus",
		"onCloseAutoFocus",
		"onEscapeKeyDown",
		"onFocusOutside",
		"onPointerEnter",
		"onPointerMove",
		"onKeyDown",
		"onMouseDown",
		"onFocusIn",
		"onFocusOut",
	);

	let lastPointerX = 0;

	// Only the root menu can apply "modal" behavior (block pointer-events and trap focus).
	const isRootModalContent = () => {
		return (
			context.parentMenuContext() == null &&
			optionalMenubarContext === undefined &&
			rootContext.isModal()
		);
	};

	const selectableList = createSelectableList(
		{
			selectionManager: context.listState().selectionManager,
			collection: context.listState().collection,
			autoFocus: context.autoFocus,
			deferAutoFocus: true, // ensure all menu items are mounted and collection is not empty before trying to autofocus.
			shouldFocusWrap: true,
			disallowTypeAhead: () =>
				!context.listState().selectionManager().isFocused(),
			orientation: () =>
				rootContext.orientation() === "horizontal" ? "vertical" : "horizontal",
		},
		ref,
	);

	let didFireOpenAutoFocus = false;

	createFocusTrap({
		element: ref,
		enabled: () => isRootModalContent() && context.isOpen(),
		onInitialFocus: (event) => {
			didFireOpenAutoFocus = true;
			if (optionalMenubarContext === undefined)
				mergedProps.onOpenAutoFocus?.(event);

			// The trap's initial focus runs after paint, by which time the list
			// auto focus has already focused the highlighted item. Focusing the
			// content then would leave Enter, Space and ArrowRight with no target.
			if (ref()?.contains(document.activeElement)) {
				event.preventDefault();
			}
		},
		onFinalFocus: (event) => mergedProps.onCloseAutoFocus?.(event),
	});

	// Starting with @solid-primitives/focus 1.1.6, createFocusTrap skips
	// onInitialFocus when focus is already inside the trap (e.g. after keyboard
	// open auto-focuses the first/last menu item). Still notify onOpenAutoFocus
	// once after paint if the trap didn't invoke it.
	createEffect(
		() => [ref(), isRootModalContent() && context.isOpen()] as const,
		([container, enabled]) => {
			if (!container || !enabled) {
				return;
			}

			didFireOpenAutoFocus = false;
			let active = true;

			afterPaint(() => {
				if (
					!active ||
					didFireOpenAutoFocus ||
					optionalMenubarContext !== undefined
				) {
					return;
				}

				const onOpenAutoFocus = mergedProps.onOpenAutoFocus;
				if (!onOpenAutoFocus) {
					return;
				}

				didFireOpenAutoFocus = true;
				const event = new CustomEvent("focusTrap.initialFocus", {
					bubbles: false,
					cancelable: true,
				});
				container.addEventListener("focusTrap.initialFocus", onOpenAutoFocus);
				container.dispatchEvent(event);
				container.removeEventListener(
					"focusTrap.initialFocus",
					onOpenAutoFocus,
				);
			});

			return () => {
				active = false;
			};
		},
	);

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		// Submenu key events bubble through portals. We only care about keys in this menu.
		if (!e.currentTarget.contains(e.target)) {
			return;
		}

		// Menus should not be navigated using tab key, so we prevent it.
		if (e.key === "Tab" && context.isOpen()) {
			e.preventDefault();
		}

		// `onEscapeKeyDown` closes the menu, so nothing else should handle the key.
		if (e.key === "Escape" && context.isOpen()) {
			e.preventDefault();
		}

		if (optionalMenubarContext !== undefined) {
			if (e.currentTarget.getAttribute("aria-haspopup") !== "true")
				switch (e.key) {
					case MENUBAR_KEYS.next(direction(), rootContext.orientation()):
						e.stopPropagation();
						e.preventDefault();
						// Stay open when there is no other menu, or focus would be lost.
						if (!optionalMenubarContext.hasNextMenu()) break;
						context.close(true);
						optionalNavigationMenuContext?.setOpenedByHover(false);
						optionalMenubarContext.setAutoFocusMenu(true);
						optionalMenubarContext.nextMenu();

						break;
					case MENUBAR_KEYS.previous(direction(), rootContext.orientation()):
						// Skip if a nested handler (e.g. `MenuSubContent`'s own
						// "close submenu" key handling) already handled this key.
						// `context.isOpen()`/`data-closed` can't be used here because
						// they reflect a signal write queued by that same handler,
						// which isn't visible until the next microtask flush.
						if (
							e.currentTarget.hasAttribute("data-closed") ||
							e.defaultPrevented
						)
							break;

						e.stopPropagation();
						e.preventDefault();
						if (!optionalMenubarContext.hasPreviousMenu()) break;
						context.close(true);
						optionalNavigationMenuContext?.setOpenedByHover(false);
						optionalMenubarContext.setAutoFocusMenu(true);
						optionalMenubarContext.previousMenu();
						break;
				}
		}
	};

	const onEscapeKeyDown = (e: KeyboardEvent) => {
		mergedProps.onEscapeKeyDown?.(e);

		optionalMenubarContext?.setAutoFocusMenu(false);

		// `onKeyDown` prevents the escape key down, which keeps `onDismiss` in
		// `DismissableLayer` from running, so we force "close on escape" here.
		context.close(true);
	};

	const onFocusOutside = (e: FocusOutsideEvent) => {
		mergedProps.onFocusOutside?.(e);

		if (rootContext.isModal()) {
			// When focus is trapped, a `focusout` event may still happen.
			// We make sure we don't trigger our `onDismiss` in such case.
			e.preventDefault();
		}
	};

	const onPointerEnter: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerEnter);

		if (!context.isOpen()) {
			return;
		}

		// Remove visual focus from parent menu content.
		context
			.parentMenuContext()
			?.listState()
			.selectionManager()
			.setFocused(false);
		context
			.parentMenuContext()
			?.listState()
			.selectionManager()
			.setFocusedKey(undefined);
	};

	const onPointerMove: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerMove);

		if (e.pointerType !== "mouse") {
			return;
		}

		const target = e.target as HTMLElement;
		const pointerXHasChanged = lastPointerX !== e.clientX;

		// We don't use `event.movementX` for this check because Safari will
		// always return `0` on a pointer event.
		if (e.currentTarget.contains(target) && pointerXHasChanged) {
			context.setPointerDir(e.clientX > lastPointerX ? "right" : "left");
			lastPointerX = e.clientX;
		}
	};

	createEffect(
		() => mergedProps.id!,
		(id) => context.registerContentId(id),
	);

	// The trigger of the outermost menu: sub triggers unmount with their menu.
	const getRootTrigger = () =>
		untrack(() => {
			let menu = context;
			for (
				let parent = menu.parentMenuContext();
				parent;
				parent = menu.parentMenuContext()
			) {
				menu = parent;
			}
			return menu.triggerRef();
		});

	onSettled(() => () => context.setContentRef(undefined));

	const commonAttributes: Omit<MenuContentBaseRenderProps, keyof MenuDataSet> =
		{
			ref: [
				(el) => {
					context.setContentRef(el);
					setRef(el);
					setFocusReturnTarget(el, getRootTrigger);
				},
				untrack(() => mergedProps.ref),
			],
			role: "menu",
			get id() {
				return mergedProps.id;
			},
			get tabindex() {
				return selectableList.tabIndex();
			},
			get "aria-labelledby"() {
				return context.triggerId();
			},
			onKeyDown: composeEventHandlers([
				(e) => callHandler(e, mergedProps.onKeyDown),
				selectableList.onKeyDown,
				onKeyDown,
			]),
			onMouseDown: composeEventHandlers([
				(e) => callHandler(e, mergedProps.onMouseDown),
				selectableList.onMouseDown,
			]),
			onFocusIn: composeEventHandlers([
				(e) => callHandler(e, mergedProps.onFocusIn),
				selectableList.onFocusIn,
			]),
			onFocusOut: composeEventHandlers([
				(e) => callHandler(e, mergedProps.onFocusOut),
				selectableList.onFocusOut,
			]),
			onPointerEnter,
			onPointerMove,
			get "data-orientation"() {
				return rootContext.orientation();
			},
		};

	return (
		<Show when={context.contentPresent()}>
			<Show
				when={
					optionalNavigationMenuContext === undefined ||
					context.parentMenuContext() != null
				}
				fallback={
					<Polymorphic<MenuContentBaseRenderProps>
						as="div"
						{...context.dataset()}
						{...commonAttributes}
						{...others}
					/>
				}
			>
				<Popper.Positioner
					style={{ "pointer-events": context.isOpen() ? undefined : "none" }}
				>
					<DismissableLayer<
						Component<
							Omit<
								MenuContentBaseRenderProps,
								keyof DismissableLayerRenderProps
							>
						>
					>
						disableOutsidePointerEvents={
							isRootModalContent() && context.isOpen()
						}
						excludedElements={[context.triggerRef]}
						bypassTopMostLayerCheck
						_nestedLayersSetter={
							context.parentMenuContext() == null
								? context.setNestedLayers
								: undefined
						}
						style={combineStyle(
							{
								"--kb-menu-content-transform-origin":
									"var(--kb-popper-content-transform-origin)",
								position: "relative",
							},
							mergedProps.style,
						)}
						onEscapeKeyDown={onEscapeKeyDown}
						onFocusOutside={onFocusOutside}
						onDismiss={context.close}
						{...context.dataset()}
						{...commonAttributes}
						{...others}
					/>
				</Popper.Positioner>
			</Show>
		</Show>
	);
}
