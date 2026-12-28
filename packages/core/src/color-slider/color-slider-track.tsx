import { combineStyle } from "@solid-primitives/props";
import { parseColor } from "@solid-primitives/utils/colors";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, createMemo, omit, untrack } from "solid-js";
import { useLocale } from "../i18n/i18n-provider.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useSliderContext } from "../slider/slider-context.tsx";
import {
	SliderTrack,
	type SliderTrackOptions,
	type SliderTrackRenderProps,
} from "../slider/slider-track.tsx";
import { useColorSliderContext } from "./color-slider-context.tsx";

export interface ColorSliderTrackOptions extends SliderTrackOptions {}

export interface ColorSliderTrackCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	style?: JSX.CSSProperties | string;
}

export interface ColorSliderTrackRenderProps
	extends ColorSliderTrackCommonProps,
		SliderTrackRenderProps {}

export type ColorSliderTrackProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorSliderTrackOptions &
	Partial<ColorSliderTrackCommonProps<ElementOf<T>>>;

export function ColorSliderTrack<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorSliderTrackProps<T>>,
) {
	const sliderContext = useSliderContext();
	const context = useColorSliderContext();

	const others = omit(props, "style");

	const { direction } = useLocale();

	// Only depends on channels other than the dragged channel, so dragging the slider
	// does not invalidate and rebuild the track gradient on every frame.
	const fixedColorKey = createMemo(() => {
		const channel = context.channel();
		if (channel === "hue") return "hue";
		const color = context.value();
		const channels = color.getColorChannels();
		let key = `${color.getColorSpace()}|${channel}`;
		for (let i = 0; i < channels.length; i++) {
			const name = channels[i];
			if (name !== channel) {
				key += `|${color.getChannelValue(name)}`;
			}
		}
		return key;
	});

	const backgroundStyles = createMemo(() => {
		let to: string;
		if (sliderContext.state.orientation() === "vertical") {
			to = "top";
		} else if (direction() === "ltr") {
			to = "right";
		} else {
			to = "left";
		}
		const channel = context.channel();
		fixedColorKey();
		switch (channel) {
			case "hue": {
				return `linear-gradient(to ${to}, ${getHueGradientStops()})`;
			}
			case "lightness": {
				const min = sliderContext.state.getThumbMinValue(0);
				const max = sliderContext.state.getThumbMaxValue(0);
				const displayColor = untrack(context.getDisplayColor);
				const start = displayColor
					.withChannelValue(channel, min)
					.toString("css");
				const middle = displayColor
					.withChannelValue(channel, (max - min) / 2)
					.toString("css");
				const end = displayColor.withChannelValue(channel, max).toString("css");
				return `linear-gradient(to ${to}, ${start}, ${middle}, ${end})`;
			}
			case "saturation":
			case "brightness":
			case "red":
			case "green":
			case "blue":
			case "alpha": {
				const min = sliderContext.state.getThumbMinValue(0);
				const max = sliderContext.state.getThumbMaxValue(0);
				const displayColor = untrack(context.getDisplayColor);
				const start = displayColor
					.withChannelValue(channel, min)
					.toString("css");
				const end = displayColor.withChannelValue(channel, max).toString("css");
				return `linear-gradient(to ${to}, ${start}, ${end})`;
			}
			default:
				throw new Error(`Unknown color channel: ${channel}`);
		}
	});
	return (
		<SliderTrack<
			Component<Omit<ColorSliderTrackRenderProps, keyof SliderTrackRenderProps>>
		>
			style={combineStyle(
				{
					"forced-color-adjust": "none",
					background: backgroundStyles(),
				},
				props.style,
			)}
			{...others}
		/>
	);
}

let cachedHueGradientStops: string | undefined;
function getHueGradientStops(): string {
	if (cachedHueGradientStops === undefined) {
		const base = parseColor("hsl(0, 100%, 50%)");
		cachedHueGradientStops = [0, 60, 120, 180, 240, 300, 360]
			.map((hue) => base.withChannelValue("hue", hue).toString("css"))
			.join(", ");
	}
	return cachedHueGradientStops;
}
