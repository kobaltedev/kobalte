/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/81b25f4b40c54f72aeb106ca0e64e1e09655153e/packages/react/dialog/src/Dialog.tsx
 */

import { createFocusTrap } from "@solid-primitives/focus";
import type {
	FocusOutsideEvent,
	InteractOutsideEvent,
	PointerDownOutsideEvent,
} from "@solid-primitives/interaction";
import { createPreventScroll } from "@solid-primitives/scroll";
import type { ValidComponent } from "@solidjs/web";
import {
	type Component,
	createEffect,
	createSignal,
	merge,
	omit,
	Show,
	untrack,
} from "solid-js";
import {
	DismissableLayer,
	type DismissableLayerCommonProps,
	type DismissableLayerRenderProps,
} from "../dismissable-layer/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { createInertOutside } from "../primitives/create-inert-outside/index.ts";
import {
	getDeepActiveElement,
	getFocusReturnTarget,
} from "../primitives/focus-return-target/index.ts";
import { useDialogContext } from "./dialog-context.tsx";

export interface DialogContentOptions {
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

export interface DialogContentCommonProps<T extends HTMLElement = HTMLElement>
	extends DismissableLayerCommonProps<T> {
	id: string;
}

export interface DialogContentRenderProps
	extends DialogContentCommonProps,
		DismissableLayerRenderProps {
	role: "dialog" | "alertdialog";
	tabindex: -1;
}

export type DialogContentProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = DialogContentOptions & Partial<DialogContentCommonProps<ElementOf<T>>>;

/**
 * Contains the content to be rendered when the dialog is open.
 */
export function DialogContent<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, DialogContentProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const context = useDialogContext();

	const mergedProps = merge(
		{
			id: context.generateId("content"),
		},
		props as DialogContentProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"onOpenAutoFocus",
		"onCloseAutoFocus",
		"onPointerDownOutside",
		"onFocusOutside",
		"onInteractOutside",
	);

	let hasInteractedOutside = false;
	let hasPointerDownOutside = false;
	let openerElement: Element | null = null;
	let openerMenuTrigger: HTMLElement | undefined;

	// Plain signal updated by DismissableLayer whenever a child layer registers/unregisters.
	// Included in createInertOthers targets so portalled child overlays are not inerted. (#766)
	const [nestedLayers, setNestedLayers] = createSignal<Element[]>([]);

	const onPointerDownOutside = (e: PointerDownOutsideEvent) => {
		mergedProps.onPointerDownOutside?.(e);

		// If the event is a right-click, we shouldn't close because
		// it is effectively as if we right-clicked the `Overlay`.
		if (context.modal() && e.detail.isContextMenu) {
			e.preventDefault();
		}
	};

	const onFocusOutside = (e: FocusOutsideEvent) => {
		mergedProps.onFocusOutside?.(e);

		// When focus is trapped, a `focusout` event may still happen.
		// We make sure we don't trigger our `onDismiss` in such case.
		if (context.modal()) {
			e.preventDefault();
		}
	};

	const onInteractOutside = (e: InteractOutsideEvent) => {
		mergedProps.onInteractOutside?.(e);

		if (context.modal()) {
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

	const onCloseAutoFocus = (e: Event) => {
		mergedProps.onCloseAutoFocus?.(e);

		if (context.modal()) {
			if (!e.defaultPrevented) {
				// Only take over focus-restore when a trigger exists. When there is no
				// Dialog.Trigger, leave the event un-prevented so createFocusTrap falls
				// back to the element that was focused before the dialog opened. (#768)
				const trigger = context.triggerRef();
				// A dialog opened from a menu item outlives that item, so return focus
				// to the menu's trigger instead.
				const target = (trigger ?? openerElement)?.isConnected
					? trigger
					: (openerMenuTrigger ?? trigger);
				if (target) {
					e.preventDefault();
					target.focus({ preventScroll: true });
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

		if (!untrack(context.isOpen)) {
			openerElement = null;
			openerMenuTrigger = undefined;
		}
	};

	// Inert everything outside the content (better supported equivalent to setting aria-modal).
	// Also include nested portalled layers (e.g. Select.Content inside this dialog)
	// so they are not incorrectly inerted by createInertOthers. See: #766
	createInertOutside(
		context.contentRef,
		() => {
			const el = context.contentRef();
			return el ? [el, ...(nestedLayers() as HTMLElement[])] : [];
		},
		() => context.isOpen() && context.modal(),
	);

	createPreventScroll({
		element: ref,
		enabled: () => context.contentPresent() && context.preventScroll(),
		allowPinchZoom: true,
	});

	createEffect(
		() => (context.isOpen() && context.modal() ? ref() : undefined),
		(el) => {
			if (!el) return;
			openerElement = getDeepActiveElement(el.ownerDocument ?? document);
			openerMenuTrigger = getFocusReturnTarget(openerElement);
		},
	);

	createFocusTrap({
		element: ref,
		enabled: () => context.isOpen() && context.modal(),
		onInitialFocus: (e: Event) => mergedProps.onOpenAutoFocus?.(e),
		onFinalFocus: onCloseAutoFocus,
	});

	createEffect(
		() => others.id,
		(id) => context.registerContentId(id!),
	);

	return (
		<Show when={context.contentPresent()}>
			<DismissableLayer<
				Component<
					Omit<DialogContentRenderProps, keyof DismissableLayerRenderProps>
				>
			>
				ref={[context.setContentRef, setRef, untrack(() => mergedProps.ref)]}
				role="dialog"
				tabindex={-1}
				disableOutsidePointerEvents={context.modal() && context.isOpen()}
				excludedElements={[context.triggerRef]}
				_nestedLayersSetter={setNestedLayers}
				_isExiting={context.isExiting()}
				aria-labelledby={context.titleId()}
				aria-describedby={context.descriptionId()}
				data-expanded={context.isOpen() ? "" : undefined}
				data-closed={!context.isOpen() ? "" : undefined}
				onPointerDownOutside={onPointerDownOutside}
				onFocusOutside={onFocusOutside}
				onInteractOutside={onInteractOutside}
				onDismiss={context.close}
				{...others}
			/>
		</Show>
	);
}
