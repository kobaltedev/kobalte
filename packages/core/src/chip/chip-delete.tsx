import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit, onSettled, type Ref, untrack } from "solid-js";

import * as Button from "../button/index.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useChipContext } from "./chip-context.tsx";

export interface ChipDeleteOptions extends Button.ButtonRootOptions {}

export interface ChipDeleteCommonProps<T extends HTMLElement = HTMLElement>
	extends Button.ButtonRootCommonProps<T> {
	ref: Ref<T>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	"aria-label": string;
}

export interface ChipDeleteRenderProps
	extends ChipDeleteCommonProps,
		Button.ButtonRootRenderProps {}

export type ChipDeleteProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ChipDeleteOptions & Partial<ChipDeleteCommonProps<ElementOf<T>>>;

/**
 * The button that removes the chip. Its click does not propagate to `Chip.Root`.
 *
 * When the chip itself is interactive (clickable, checkable or inside a
 * `Chip.Group`), this button is removed from the tab order and hidden from
 * assistive technology to avoid a nested control (it would also end up in the
 * chip's accessible name). The chip triggers it on
 * <kbd>Delete</kbd>/<kbd>Backspace</kbd> and announces that shortcut instead.
 *
 * Note: touch screen reader users without a hardware keyboard cannot reach a
 * `Chip.Delete` inside an interactive chip. When touch screen reader deletion
 * is required, use a static chip (where `Chip.Delete` is exposed as a regular
 * button) or place a delete control outside the interactive chip.
 */
export function ChipDelete<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, ChipDeleteProps<T>>,
) {
	const context = useChipContext();

	const p = props as ChipDeleteProps;
	const others = omit(p, "ref", "aria-label", "onClick", "disabled");

	let element: HTMLElement | undefined;

	const isDisabled = () => p.disabled ?? context.disabled();

	onSettled(() => {
		if (element != null) {
			return context.registerDelete(element, isDisabled);
		}
	});

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		e.stopPropagation();
		// Inside a checkable chip this button sits in a `<label>`; keep the
		// click from also toggling the chip.
		e.preventDefault();
		callHandler(e, p.onClick);
		context.onDeleteClick();
	};

	return (
		<Button.Root<
			Component<Omit<ChipDeleteRenderProps, keyof Button.ButtonRootRenderProps>>
		>
			ref={[
				(el: HTMLElement) => {
					element = el;
				},
				untrack(() => p.ref),
			]}
			aria-label={p["aria-label"] ?? context.translations().remove}
			disabled={isDisabled()}
			tabindex={context.isInteractive() ? -1 : undefined}
			aria-hidden={context.isInteractive() ? "true" : undefined}
			onClick={onClick}
			{...others}
		/>
	);
}
