import type { ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import { useFormControlContext } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import {
	Popover,
	type PopoverContentCommonProps,
	type PopoverContentOptions,
	type PopoverContentRenderProps,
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

/**
 * The popover dialog of the color picker, labelled by the color picker label.
 * Focus moves into it on open and back to the trigger on close, modal or not.
 */
export function ColorPickerContent<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorPickerContentProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useColorPickerContext();

	const others = omit(
		props as ColorPickerContentProps,
		"aria-label",
		"aria-labelledby",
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
			aria-labelledby={ariaLabelledBy()}
			aria-label={ariaLabel()}
			{...(others as any)}
		/>
	);
}
