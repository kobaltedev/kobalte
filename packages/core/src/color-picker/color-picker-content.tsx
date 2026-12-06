import { getFocusableTreeWalker } from "@solid-primitives/focus";
import type { InteractOutsideEvent } from "@solid-primitives/interaction";
import { afterPaint } from "@solid-primitives/utils";
import type { ValidComponent } from "@solidjs/web";
import { type Component, createEffect, createSignal, omit } from "solid-js";

import { useFormControlContext } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import {
	Popover,
	type PopoverContentCommonProps,
	type PopoverContentOptions,
	type PopoverContentRenderProps,
	usePopoverContext,
} from "../popover/index.tsx";
import { useColorPickerContext } from "./color-picker-context.tsx";

export interface ColorPickerContentOptions extends PopoverContentOptions {}

export interface ColorPickerContentCommonProps<
	T extends HTMLElement = HTMLElement,
> extends PopoverContentCommonProps<T> {
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
}

export interface ColorPickerContentRenderProps
	extends ColorPickerContentCommonProps,
		Omit<PopoverContentRenderProps, "aria-labelledby"> {}

export type ColorPickerContentProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorPickerContentOptions &
	Partial<ColorPickerContentCommonProps<ElementOf<T>>>;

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
 * The popover dialog of the color picker, labelled by the color picker label.
 * Focus moves into it on open and back to the trigger on close, modal or not.
 */
export function ColorPickerContent<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorPickerContentProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useColorPickerContext();

	const popoverContext = usePopoverContext();

	const others = omit(
		props as ColorPickerContentProps,
		"ref",
		"aria-label",
		"aria-labelledby",
		"onInteractOutside",
	);

	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	// Whether the user moved to something outside since the content opened, in
	// which case focus stays where they put it on close.
	let hasInteractedOutside = false;

	const onInteractOutside = (e: InteractOutsideEvent) => {
		props.onInteractOutside?.(e);

		if (!e.defaultPrevented) {
			hasInteractedOutside = true;
		}
	};

	// `Popover.Content` only manages focus when modal (through its focus trap).
	// A non-modal picker still needs focus to move into the portalled content,
	// or keyboard users can't reach it, and back to the trigger on close.
	createEffect(
		() => {
			const el = ref();
			return el && popoverContext.isOpen() && !popoverContext.isModal()
				? el
				: undefined;
		},
		(el) => {
			if (!el) {
				return;
			}

			hasInteractedOutside = false;

			afterPaint(() => {
				if (!el.isConnected || el.contains(document.activeElement)) {
					return;
				}

				if (
					!allowAutoFocus(
						el,
						"colorPicker.openAutoFocus",
						props.onOpenAutoFocus,
					)
				) {
					return;
				}

				const walker = getFocusableTreeWalker(el, { tabbable: true });
				const first = walker.nextNode() as HTMLElement | null;
				(first ?? el).focus({ preventScroll: true });
			});

			return () => {
				const active = document.activeElement;
				const focusWasInside =
					active == null || active === document.body || el.contains(active);

				if (hasInteractedOutside || !focusWasInside) {
					return;
				}

				const trigger = popoverContext.triggerRef();

				if (
					trigger &&
					allowAutoFocus(
						el,
						"colorPicker.closeAutoFocus",
						props.onCloseAutoFocus,
					)
				) {
					trigger.focus({ preventScroll: true });
				}
			};
		},
	);

	const ariaLabelledBy = () =>
		props["aria-labelledby"] ?? formControlContext.labelId();

	const ariaLabel = () =>
		props["aria-label"] ??
		(ariaLabelledBy() ? undefined : context.translations().contentLabel);

	return (
		<Popover.Content<
			Component<
				Omit<ColorPickerContentRenderProps, keyof PopoverContentRenderProps>
			>
		>
			ref={[setRef, props.ref]}
			aria-labelledby={ariaLabelledBy()}
			aria-label={ariaLabel()}
			onInteractOutside={onInteractOutside}
			{...(others as any)}
		/>
	);
}
