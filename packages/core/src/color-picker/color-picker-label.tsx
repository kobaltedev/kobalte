import type { ValidComponent } from "@solidjs/web";
import type { Component } from "solid-js";

import { FormControlLabel } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";

export interface ColorPickerLabelOptions {}

export interface ColorPickerLabelCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface ColorPickerLabelRenderProps
	extends ColorPickerLabelCommonProps {}

export type ColorPickerLabelProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorPickerLabelOptions &
	Partial<ColorPickerLabelCommonProps<ElementOf<T>>>;

/**
 * The label of the color picker. It labels the group, the trigger and the
 * popover content.
 */
export function ColorPickerLabel<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, ColorPickerLabelProps<T>>,
) {
	return (
		<FormControlLabel<Component<ColorPickerLabelRenderProps>>
			as="span"
			{...(props as ColorPickerLabelProps)}
		/>
	);
}
