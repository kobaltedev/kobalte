import {
	createFocusTrap,
	getFocusableTreeWalker,
} from "@solid-primitives/focus";
import {
	createInertOthers,
	type FocusOutsideEvent,
	type InteractOutsideEvent,
	type PointerDownOutsideEvent,
} from "@solid-primitives/interaction";

import { combineStyle } from "@solid-primitives/props";
import { createPreventScroll } from "@solid-primitives/scroll";
import { afterPaint } from "@solid-primitives/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createEffect,
	createSignal,
	merge,
	omit,
	type Ref,
	Show,
	untrack,
} from "solid-js";
import {
	DismissableLayer,
	type DismissableLayerRenderProps,
} from "../dismissable-layer/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { Popper } from "../popper/index.tsx";
import { type PopoverDataSet, usePopoverContext } from "./popover-context.tsx";

export interface PopoverContentOptions {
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

export interface PopoverContentCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	style?: JSX.CSSProperties | string;
}

export interface PopoverContentRenderProps
	extends PopoverContentCommonProps,
		DismissableLayerRenderProps,
		PopoverDataSet {
	role: "dialog";
	tabindex: -1;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
}

export type PopoverContentProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = PopoverContentOptions & Partial<PopoverContentCommonProps<ElementOf<T>>>;

/** Dispatches a cancelable auto-focus event to a handler; false if prevented. */
function allowAutoFocus(
	target: HTMLElement,
	name: string,
	handler: ((event: Event) => void) | undefined,
) {
	if (!handler) {
		return true;
	}

	const event = new CustomEvent(name, { bubbles: false, cancelable: true });
	target.addEventListener(name, handler);
	target.dispatchEvent(event);
	target.removeEventListener(name, handler);

	return !event.defaultPrevented;
}

/**
 * Contains the content to be rendered when the popover is open.
 */
export function PopoverContent<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, PopoverContentProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const context = usePopoverContext();

	const mergedProps = merge(
		{
			id: context.generateId("content"),
		},
		props as PopoverContentProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"style",
		"onOpenAutoFocus",
		"onCloseAutoFocus",
		"onPointerDownOutside",
		"onFocusOutside",
		"onInteractOutside",
	);

	let isRightClickOutside = false;
	let hasInteractedOutside = false;
	let hasPointerDownOutside = false;

	// Plain signal updated by DismissableLayer whenever a child layer registers/unregisters.
	// Included in createInertOthers targets so portalled child overlays are not inerted. (#766)
	const [nestedLayers, setNestedLayers] = createSignal<Element[]>([]);

	const onCloseAutoFocus = (e: Event) => {
		mergedProps.onCloseAutoFocus?.(e);

		if (context.isModal()) {
			if (isRightClickOutside) {
				// Right-click outside: suppress autofocus to keep focus where it is.
				// Previously modal mode prevented autofocus unconditionally; preserve
				// that behaviour so a right-click does not move focus to the trigger.
				e.preventDefault();
			} else {
				// Only take over focus-restore when a trigger exists. When there is no
				// trigger, leave the event un-prevented so createFocusTrap falls back
				// to the element that was focused before opening. (#768)
				const trigger = context.triggerRef();
				if (trigger) {
					e.preventDefault();
					trigger.focus({ preventScroll: true });
				}
			}
		} else {
			if (!e.defaultPrevented) {
				if (!hasInteractedOutside) {
					context.triggerRef()?.focus({ preventScroll: true });
				}

				// Always prevent autofocus because we either focus manually or want user agent focus
				e.preventDefault();
			}

			hasInteractedOutside = false;
			hasPointerDownOutside = false;
		}
	};

	const onPointerDownOutside = (e: PointerDownOutsideEvent) => {
		mergedProps.onPointerDownOutside?.(e);

		if (context.isModal()) {
			isRightClickOutside = e.detail.isContextMenu;
		}
	};

	const onFocusOutside = (e: FocusOutsideEvent) => {
		mergedProps.onFocusOutside?.(e);

		// When focus is trapped, a `focusout` event may still happen.
		// We make sure we don't trigger our `onDismiss` in such case.
		if (context.isOpen() && context.isModal()) {
			e.preventDefault();
		}
	};

	const onInteractOutside = (e: InteractOutsideEvent) => {
		mergedProps.onInteractOutside?.(e);

		if (context.isModal()) {
			return;
		}

		// Non-modal behavior below

		if (!e.defaultPrevented) {
			hasInteractedOutside = true;

			if (e.detail.originalEvent.type === "pointerdown") {
				hasPointerDownOutside = true;
			}
		}

		// Prevent dismissing when clicking the trigger.
		// As the trigger is already setup to close, without doing so would
		// cause it to close and immediately open.
		if (context.triggerRef()?.contains(e.target as HTMLElement)) {
			e.preventDefault();
		}

		// On Safari if the trigger is inside a container with tabIndex={0}, when clicked
		// we will get the pointer down outside event on the trigger, but then a subsequent
		// focus outside event on the container, we ignore any focus outside event when we've
		// already had a pointer down outside event.
		if (e.detail.originalEvent.type === "focusin" && hasPointerDownOutside) {
			e.preventDefault();
		}
	};

	// Inert everything outside the content (better supported equivalent to setting aria-modal).
	// Also include nested portalled layers (e.g. Select.Content inside this popover)
	// so they are not incorrectly inerted by createInertOthers. See: #766
	createInertOthers(
		() => {
			const el = ref();
			return el ? [el, ...(nestedLayers() as HTMLElement[])] : [];
		},
		() => context.isOpen() && context.isModal(),
		{ ignoreSelector: "[data-kb-top-layer], [data-live-announcer]" },
	);

	createPreventScroll({
		element: ref,
		enabled: () => context.contentPresent() && context.preventScroll(),
		allowPinchZoom: true,
	});

	createFocusTrap({
		element: ref,
		enabled: () => context.isOpen() && context.isModal(),
		onInitialFocus: (e: Event) => mergedProps.onOpenAutoFocus?.(e),
		onFinalFocus: onCloseAutoFocus,
	});

	// The focus trap above is only enabled when modal, and it is what moves focus
	// into the content on open and back on close. A non-modal popover does the
	// same here, without trapping focus.
	createEffect(
		() => {
			const el = ref();
			return el && context.isOpen() && !context.isModal() ? el : undefined;
		},
		(el) => {
			if (!el) {
				return;
			}

			let closed = false;

			afterPaint(() => {
				if (closed || !el.isConnected || el.contains(document.activeElement)) {
					return;
				}

				if (
					!allowAutoFocus(
						el,
						"popover.openAutoFocus",
						mergedProps.onOpenAutoFocus,
					)
				) {
					return;
				}

				const walker = getFocusableTreeWalker(el, { tabbable: true });
				const first = walker.nextNode() as HTMLElement | null;
				(first ?? el).focus({ preventScroll: true });
			});

			return () => {
				closed = true;
				allowAutoFocus(el, "popover.closeAutoFocus", onCloseAutoFocus);
			};
		},
	);

	createEffect(
		() => others.id,
		(id) => context.registerContentId(id!),
	);

	return (
		<Show when={context.contentPresent()}>
			<Popper.Positioner
				style={{ "pointer-events": context.isOpen() ? undefined : "none" }}
			>
				<DismissableLayer<
					Component<
						Omit<PopoverContentRenderProps, keyof DismissableLayerRenderProps>
					>
				>
					ref={[
						(el: HTMLElement) => {
							context.setContentRef(el);
							setRef(el);
						},
						untrack(() => mergedProps.ref),
					]}
					role="dialog"
					tabindex={-1}
					disableOutsidePointerEvents={context.isOpen() && context.isModal()}
					excludedElements={[context.triggerRef]}
					_nestedLayersSetter={setNestedLayers}
					style={combineStyle(
						{
							"--kb-popover-content-transform-origin":
								"var(--kb-popper-content-transform-origin)",
							position: "relative",
						},
						mergedProps.style,
					)}
					aria-labelledby={context.titleId()}
					aria-describedby={context.descriptionId()}
					onPointerDownOutside={onPointerDownOutside}
					onFocusOutside={onFocusOutside}
					onInteractOutside={onInteractOutside}
					onDismiss={context.close}
					{...context.dataset()}
					{...others}
				/>
			</Popper.Positioner>
		</Show>
	);
}
