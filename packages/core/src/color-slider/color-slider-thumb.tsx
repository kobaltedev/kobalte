import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, createMemo, omit } from "solid-js";
import { formatColorChannelValue } from "../colors/format-channel-value.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import {
	SliderThumb,
	type SliderThumbOptions,
	type SliderThumbRenderProps,
} from "../slider/slider-thumb.tsx";
import { useColorSliderContext } from "./color-slider-context.tsx";

export interface ColorSliderThumbOptions extends SliderThumbOptions {}

export interface ColorSliderThumbCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	style?: JSX.CSSProperties | string;
}

export interface ColorSliderThumbRenderProps
	extends ColorSliderThumbCommonProps,
		SliderThumbRenderProps {}

export type ColorSliderThumbProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorSliderThumbOptions &
	Partial<ColorSliderThumbCommonProps<ElementOf<T>>>;

export function ColorSliderThumb<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, ColorSliderThumbProps<T>>,
) {
	const context = useColorSliderContext();

	const others = omit(props, "style");

	const valueText = createMemo(() => {
		const value = context.value();
		const channel = context.channel();
		const formattedValue = value
			? formatColorChannelValue(value, channel)
			: undefined;
		if (channel === "hue") {
			return `${formattedValue}, ${context.getDisplayColor().getHueName(context.translations())}`;
		}
		if (channel !== "alpha") {
			return `${formattedValue}, ${context.getDisplayColor().getColorName(context.translations())}`;
		}

		return formattedValue;
	});

	return (
		<SliderThumb<
			Component<Omit<ColorSliderThumbRenderProps, keyof SliderThumbRenderProps>>
		>
			style={combineStyle(
				{
					"forced-color-adjust": "none",
					"--kb-color-current": context.value().toString(),
				},
				props.style,
			)}
			aria-valuetext={valueText()}
			{...others}
		/>
	);
}
