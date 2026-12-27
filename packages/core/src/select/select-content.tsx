import { createFocusTrap } from "@solid-primitives/focus";
import {
	createInertOthers,
	type FocusOutsideEvent,
	type InteractOutsideEvent,
	type PointerDownOutsideEvent,
} from "@solid-primitives/interaction";

import { combineStyle } from "@solid-primitives/props";
import { createPreventScroll } from "@solid-primitives/scroll";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createEffect,
	createSignal,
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
import { Popper } from "../popper/index.tsx";
import { type SelectDataSet, useSelectContext } from "./select-context.tsx";

export interface SelectContentOptions {
	/**
	 * Called on close before the select tries to restore focus to its trigger.
	 * A non-modal select leaves focus outside if it has already moved there.
	 * Call `event.preventDefault()` to prevent focus restoration.
	 */
	onCloseAutoFocus?: (event: Event) => void;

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

export interface SelectContentCommonProps<T extends HTMLElement = HTMLElement>
	extends DismissableLayerCommonProps<T> {
	style?: JSX.CSSProperties | string;
}

export interface SelectContentRenderProps
	extends SelectContentCommonProps,
		SelectDataSet,
		DismissableLayerRenderProps {}

export type SelectContentProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = SelectContentOptions & Partial<SelectContentCommonProps<ElementOf<T>>>;

function hasFocusMovedOutside(content: HTMLElement | undefined) {
	const doc = content?.ownerDocument ?? document;
	const root = content?.getRootNode();
	const activeElement =
		root instanceof ShadowRoot && root.activeElement != null
			? root.activeElement
			: doc.activeElement;

	return (
		activeElement != null &&
		activeElement !== doc.body &&
		activeElement !== doc.documentElement &&
		!content?.contains(activeElement)
	);
}

/**
 * The component that pops out when the select is open.
 */
export function SelectContent<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, SelectContentProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const context = useSelectContext();

	// Plain signal updated by DismissableLayer whenever a child layer registers/unregisters.
	// Included in createInertOthers targets so portalled child overlays are not inerted. (#766)
	const [nestedLayers, setNestedLayers] = createSignal<Element[]>([]);

	const others = omit(
		props as SelectContentProps,
		"ref",
		"style",
		"onCloseAutoFocus",
		"onFocusOutside",
	);

	const onEscapeKeyDown = (_e: KeyboardEvent) => {
		// `createSelectableList` prevent escape key down,
		// which prevent our `onDismiss` in `DismissableLayer` to run,
		// so we force "close on escape" here.
		context.close();
	};

	const onFocusOutside = (e: FocusOutsideEvent) => {
		props.onFocusOutside?.(e);

		// When focus is trapped (in modal mode), a `focusout` event may still happen.
		// We make sure we don't trigger our `onDismiss` in such case.
		if (context.isOpen() && context.isModal()) {
			e.preventDefault();
		}
	};

	// Inert everything except the content (better supported equivalent to setting aria-modal).
	// Also include nested portalled layers. See: #766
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

	const onFinalFocus = (e: Event) => {
		props.onCloseAutoFocus?.(e);

		if (!e.defaultPrevented) {
			// Also called from an effect cleanup, so read the ref untracked.
			// Only take over focus-restore when a trigger exists. (#768)
			const trigger = untrack(context.triggerRef);
			if (trigger) {
				trigger.focus({ preventScroll: true });
				e.preventDefault();
			}
		}
	};

	createFocusTrap({
		element: ref,
		enabled: () => context.isOpen() && context.isModal(),
		onInitialFocus: (e) => {
			// We prevent open autofocus because it's handled by the `Listbox`.
			e.preventDefault();
		},
		onFinalFocus,
	});

	// The focus trap only restores focus in modal mode. For non-modal selects,
	// respect focus changes made before the exit animation finishes.
	createEffect(
		() => context.contentPresent() && !context.isModal(),
		(isNonModalAndPresent) => {
			if (!isNonModalAndPresent) {
				return;
			}

			return () => {
				// Cleanup also runs when switching to modal or disposing while open.
				if (untrack(context.contentPresent)) {
					return;
				}

				const event = new CustomEvent("selectCloseAutoFocus", {
					bubbles: false,
					cancelable: true,
				});
				untrack(() => props.onCloseAutoFocus)?.(event);

				if (event.defaultPrevented) {
					return;
				}

				const content = untrack(ref);
				if (hasFocusMovedOutside(content)) {
					return;
				}

				const trigger = untrack(context.triggerRef);
				if (trigger?.isConnected) {
					trigger.focus({ preventScroll: true });
				}
			};
		},
	);

	return (
		<Show when={context.contentPresent()}>
			<Popper.Positioner
				style={{ "pointer-events": context.isOpen() ? undefined : "none" }}
			>
				<DismissableLayer<
					Component<
						Omit<SelectContentRenderProps, keyof DismissableLayerRenderProps>
					>
				>
					ref={[
						(el: HTMLElement) => {
							context.setContentRef(el);
							setRef(el);
						},
						untrack(() => props.ref),
					]}
					disableOutsidePointerEvents={context.isModal() && context.isOpen()}
					excludedElements={[context.triggerRef]}
					_nestedLayersSetter={setNestedLayers}
					style={combineStyle(
						{
							"--kb-select-content-transform-origin":
								"var(--kb-popper-content-transform-origin)",
							position: "relative",
						},
						props.style,
					)}
					onEscapeKeyDown={onEscapeKeyDown}
					onFocusOutside={onFocusOutside}
					onDismiss={context.close}
					{...context.dataset()}
					{...others}
				/>
			</Popper.Positioner>
		</Show>
	);
}
