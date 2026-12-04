import type { ColorFormat } from "@solid-primitives/utils/colors";
import type { JSX, ValidComponent } from "@solidjs/web";
import { omit } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useColorPickerContext } from "./color-picker-context.tsx";

export interface ColorPickerValueTextOptions {
	/**
	 * The format of the text. Defaults to the color picker's display format,
	 * with alpha added when the color is not opaque.
	 */
	format?: ColorFormat | "css";
}

export interface ColorPickerValueTextCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	children?: JSX.Element;
}

export interface ColorPickerValueTextRenderProps
	extends ColorPickerValueTextCommonProps {}

export type ColorPickerValueTextProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorPickerValueTextOptions &
	Partial<ColorPickerValueTextCommonProps<ElementOf<T>>>;

/** The color picker's color as text. */
export function ColorPickerValueText<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, ColorPickerValueTextProps<T>>,
) {
	const context = useColorPickerContext();

	const others = omit(props as ColorPickerValueTextProps, "format", "children");

	const text = () =>
		props.format
			? context.value().toString(props.format)
			: context.valueAsString();

	return (
		<Polymorphic<ColorPickerValueTextRenderProps> as="span" {...others}>
			{props.children ?? text()}
		</Polymorphic>
	);
}
