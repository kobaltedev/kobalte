import type { ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import {
	ColorSwatch,
	type ColorSwatchRootCommonProps,
	type ColorSwatchRootOptions,
	type ColorSwatchRootRenderProps,
} from "../color-swatch/index.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useColorPickerContext } from "./color-picker-context.tsx";

export interface ColorPickerValueSwatchOptions
	extends Omit<ColorSwatchRootOptions, "value"> {
	/**
	 * Whether the swatch shows the color's alpha. When false, the swatch shows
	 * the opaque color.
	 * @default true
	 */
	respectAlpha?: boolean;
}

export interface ColorPickerValueSwatchCommonProps<
	T extends HTMLElement = HTMLElement,
> extends ColorSwatchRootCommonProps<T> {}

export interface ColorPickerValueSwatchRenderProps
	extends ColorPickerValueSwatchCommonProps,
		ColorSwatchRootRenderProps {}

export type ColorPickerValueSwatchProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorPickerValueSwatchOptions &
	Partial<ColorPickerValueSwatchCommonProps<ElementOf<T>>>;

/** A `ColorSwatch` showing the color picker's color. */
export function ColorPickerValueSwatch<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorPickerValueSwatchProps<T>>,
) {
	const context = useColorPickerContext();

	const others = omit(props as ColorPickerValueSwatchProps, "respectAlpha");

	const value = () =>
		(props.respectAlpha ?? true)
			? context.value()
			: context.value().withChannelValue("alpha", 1);

	return (
		<ColorSwatch<
			Component<
				Omit<
					ColorPickerValueSwatchRenderProps,
					keyof ColorSwatchRootRenderProps
				>
			>
		>
			value={value()}
			{...(others as any)}
		/>
	);
}
