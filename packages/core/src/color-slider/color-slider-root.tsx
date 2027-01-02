import type { ValidationState } from "@kobalte/utils";
import { createControllableSignal } from "@solid-primitives/controlled-signal";
import {
	COLOR_INTL_TRANSLATIONS,
	type Color,
	type ColorChannel,
	type ColorIntlTranslations,
	type ColorSpace,
	parseColor,
} from "@solid-primitives/utils/colors";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createMemo,
	createUniqueId,
	merge,
	omit,
	untrack,
} from "solid-js";
import { createColorPickerBinding } from "../color-picker/create-color-picker-binding.ts";
import { formatColorChannelValue } from "../colors/format-channel-value.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import {
	SliderRoot,
	type SliderRootRenderProps,
} from "../slider/slider-root.tsx";
import {
	ColorSliderContext,
	type ColorSliderContextValue,
} from "./color-slider-context.tsx";

export interface ColorSliderRootOptions {
	/** The controlled values of the slider. */
	value?: Color;

	/** The value of the slider when initially rendered. */
	defaultValue?: Color;

	/** Called when the value changes. */
	onChange?: (value: Color) => void;

	/** Called when the value changes at the end of an interaction. */
	onChangeEnd?: (value: Color) => void;

	/** The color channel that the slider manipulates. */
	channel: ColorChannel;

	/** The color space that the slider operates in. The `channel` must be in this color space.
	 */
	colorSpace?: ColorSpace;

	/**
	 * The orientation of the slider.
	 * @default horizontal
	 */
	orientation?: "horizontal" | "vertical";

	/**
	 * A function to get the accessible label text representing the current value in a human-readable format.
	 */
	getValueLabel?: (value: Color) => string;

	/**
	 * A function to get the content displayed by `ValueLabel`, which can be JSX.
	 * It doesn't change the accessible text of the thumb.
	 * If not provided, `ValueLabel` displays the text from `getValueLabel`.
	 */
	getDisplayLabel?: (value: Color) => JSX.Element;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * The name of the slider, used when submitting an HTML form.
	 * See [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname).
	 */
	name?: string;

	/** Whether the slider should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must fill the slider before the owning form can be submitted. */
	required?: boolean;

	/** Whether the slider is disabled. */
	disabled?: boolean;

	/** Whether the slider is read only. */
	readOnly?: boolean;

	/** The localized strings of the component. */
	translations?: ColorIntlTranslations;
}

export interface ColorSliderRootCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	id: string;
}

export interface ColorSliderRootRenderProps
	extends ColorSliderRootCommonProps,
		SliderRootRenderProps {}

export type ColorSliderRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorSliderRootOptions & Partial<ColorSliderRootCommonProps<ElementOf<T>>>;

export function ColorSliderRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorSliderRootProps<T>>,
) {
	const defaultId = `colorslider-${createUniqueId()}`;

	const mergedProps = merge(
		{
			id: defaultId,
			translations: COLOR_INTL_TRANSLATIONS,
			defaultValue: parseColor("hsl(0, 100%, 50%)"),
		},
		props as ColorSliderRootProps,
	);

	const others = omit(
		mergedProps,
		"value",
		"defaultValue",
		"onChange",
		"onChangeEnd",
		"channel",
		"colorSpace",
		"getValueLabel",
		"getDisplayLabel",
		"translations",
	);

	// Inside a ColorPicker, a color slider with no value of its own reads and
	// writes the picker's color.
	const binding = createColorPickerBinding({
		value: () => mergedProps.value,
		defaultValue: () => (props as ColorSliderRootProps).defaultValue,
		onChange: (value) => mergedProps.onChange?.(value),
		onChangeEnd: (value) => mergedProps.onChangeEnd?.(value),
	});

	const [value, setValue] = createControllableSignal<Color>({
		value: binding.value,
		defaultValue: () => mergedProps.defaultValue,
		onChange: binding.onChange,
	});

	const color = createMemo(() => {
		return mergedProps.colorSpace
			? value()!.toFormat(mergedProps.colorSpace)
			: value()!;
	});

	const onChange = (value: number[]) => {
		setValue(color()!.withChannelValue(mergedProps.channel, value[0]));
	};

	const onChangeEnd = (value: number[]) => {
		binding.onChangeEnd(
			color()!.withChannelValue(mergedProps.channel, value[0]),
		);
	};

	const colorSpace = createMemo(() => color()!.getColorSpace());

	const channelRange = createMemo(() => {
		colorSpace();
		const channel = mergedProps.channel;
		return untrack(color)!.getChannelRange(channel);
	});

	const getValueLabel = () => {
		if (mergedProps.getValueLabel) {
			return mergedProps.getValueLabel(color()!);
		}

		return formatColorChannelValue(color()!, mergedProps.channel);
	};

	const getDisplayLabel = () => {
		const formatter = mergedProps.getDisplayLabel;
		return formatter ? formatter(color()!) : getValueLabel();
	};

	const getDisplayColor = createMemo(() => {
		switch (mergedProps.channel) {
			case "hue":
				return parseColor(`hsl(${color()!.getChannelValue("hue")}, 100%, 50%)`);
			case "lightness":
			case "brightness":
			case "saturation":
			case "red":
			case "green":
			case "blue":
				return color()!.withChannelValue("alpha", 1);
			case "alpha": {
				return color()!;
			}
			default:
				throw new Error(`Unknown color channel: ${mergedProps.channel}`);
		}
	});

	const context: ColorSliderContextValue = {
		value: color,
		channel: () => mergedProps.channel,
		getDisplayColor,
		translations: () => mergedProps.translations,
	};

	return (
		<ColorSliderContext value={context}>
			<SliderRoot<
				Component<Omit<ColorSliderRootRenderProps, keyof SliderRootRenderProps>>
			>
				value={[color()!.getChannelValue(mergedProps.channel)]}
				onChange={onChange}
				onChangeEnd={onChangeEnd}
				getValueLabel={getValueLabel}
				getDisplayLabel={getDisplayLabel}
				// Pass the range as plain props. Spreading
				// `color().getChannelRange(...)` made the whole slider depend on the
				// color, so every change recreated it and a drag lost its thumb.
				minValue={channelRange().minValue}
				maxValue={channelRange().maxValue}
				step={channelRange().step}
				{...others}
			/>
		</ColorSliderContext>
	);
}
