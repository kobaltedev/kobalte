import { clamp, composeEventHandlers } from "@kobalte/utils";
import { createControllableSignal } from "@solid-primitives/controlled-signal";
import {
	type Color,
	type ColorChannel,
	type ColorSpace,
	parseColor,
} from "@solid-primitives/utils/colors";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createMemo,
	createUniqueId,
	omit,
	untrack,
} from "solid-js";
import { createColorPickerBinding } from "../color-picker/create-color-picker-binding.ts";
import {
	NumberFieldRoot,
	type NumberFieldRootOptions,
	type NumberFieldRootRenderProps,
} from "../number-field/number-field-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";

export interface ColorChannelFieldRootOptions
	extends Omit<
		NumberFieldRootOptions,
		| "value"
		| "defaultValue"
		| "rawValue"
		| "onChange"
		| "onRawValueChange"
		| "formatOptions"
		| "allowedInput"
	> {
	/** The controlled formatted value of the field. */
	value?: Color;

	/** The default formatted value when initially rendered. */
	defaultValue?: Color;

	/** Event handler called when the value of the field changes. */
	onChange?: (value: Color) => void;

	/** The color channel that the field manipulates. */
	channel: ColorChannel;

	/** The color space that the field operates in. The `channel` must be in this color space.
	 */
	colorSpace?: ColorSpace;
}

export interface ColorChannelFieldRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface ColorChannelFieldRootRenderProps
	extends ColorChannelFieldRootCommonProps,
		NumberFieldRootRenderProps {}

export type ColorChannelFieldRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorChannelFieldRootOptions &
	Partial<ColorChannelFieldRootCommonProps<ElementOf<T>>>;

export function ColorChannelFieldRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorChannelFieldRootProps<T>>,
) {
	const defaultId = `colorchannelfield-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{
			id: defaultId,
		},
		props as ColorChannelFieldRootProps,
	);

	const others = omit(
		mergedProps,
		"value",
		"defaultValue",
		"onChange",
		"channel",
		"colorSpace",
		"onFocusOut",
	);

	// Inside a ColorPicker, a channel field with no value of its own reads and
	// writes the picker's color.
	const binding = createColorPickerBinding({
		value: () => mergedProps.value,
		defaultValue: () => mergedProps.defaultValue,
		onChange: (value) => mergedProps.onChange?.(value),
	});

	const [value, setValue] = createControllableSignal<Color>({
		value: binding.value,
		defaultValue: () =>
			mergedProps.defaultValue ?? parseColor("hsl(0, 100%, 50%)"),
		onChange: binding.onChange,
	});

	const color = createMemo(() =>
		mergedProps.colorSpace
			? value()!.toFormat(mergedProps.colorSpace)
			: value(),
	);

	const range = createMemo(() => color()!.getChannelRange(mergedProps.channel));

	// `getChannelFormatOptions` returns a new object on every call. Compare by
	// content, or every color change would rebuild NumberField's parser and
	// make it report the previous (stale) text as a new raw value.
	const formatOptions = createMemo(
		() => color()!.getChannelFormatOptions(mergedProps.channel),
		{
			equals: (prev, next) => JSON.stringify(prev) === JSON.stringify(next),
		},
	);

	const multiplier = createMemo(() =>
		formatOptions().style === "percent" && range().maxValue === 100 ? 100 : 1,
	);

	const roundChannelValue = (value: number) => {
		const digits = formatOptions().maximumFractionDigits ?? 0;

		return Math.round(value * 10 ** digits) / 10 ** digits;
	};

	// NumberField calls this from an effect callback, which is untracked by
	// design. Read the color state untracked so those reads don't warn.
	const onRawValueChange = (value: number) =>
		untrack(() => {
			if (binding.bound()) {
				// NumberField reports its raw value from an effect, including on
				// mount. Don't write an unchanged channel (or a cleared field) back to
				// the picker: that would fire onChange and convert its color space.
				if (Number.isNaN(value)) {
					return;
				}

				const next = roundChannelValue(
					clamp(value * multiplier(), range().minValue, range().maxValue),
				);
				const current = color()!.getChannelValue(mergedProps.channel);

				if (next === current || next === roundChannelValue(current)) {
					return;
				}
			}

			if (Number.isNaN(value)) {
				setValue(color()!.withChannelValue(mergedProps.channel, Number.NaN));
				return;
			}

			const clampedValue = clamp(
				value * multiplier(),
				range().minValue,
				range().maxValue,
			);

			const digits = formatOptions().maximumFractionDigits ?? 0;

			const roundedValue =
				Math.round(clampedValue * 10 ** digits) / 10 ** digits;

			setValue(color()!.withChannelValue(mergedProps.channel, roundedValue));
		});

	// Commit to the picker when focus leaves the field, if the color changed.
	const onFocusOut = (e: FocusEvent) => {
		if (
			binding.bound() &&
			!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)
		) {
			binding.picker!.commitValue();
		}
	};

	return (
		<NumberFieldRoot<
			Component<
				Omit<ColorChannelFieldRootRenderProps, keyof NumberFieldRootRenderProps>
			>
		>
			rawValue={
				Number.isNaN(color()!.getChannelValue(mergedProps.channel))
					? undefined
					: color()!.getChannelValue(mergedProps.channel) / multiplier()
			}
			minValue={range().minValue / multiplier()}
			maxValue={range().maxValue / multiplier()}
			step={range().step / multiplier()}
			formatOptions={formatOptions()}
			onRawValueChange={onRawValueChange}
			onFocusOut={composeEventHandlers([mergedProps.onFocusOut, onFocusOut])}
			{...others}
		/>
	);
}
