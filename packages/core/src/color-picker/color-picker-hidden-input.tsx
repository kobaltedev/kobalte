import { visuallyHiddenStyles } from "@kobalte/utils";
import { createFormResetListener } from "@solid-primitives/form";
import { combineStyle } from "@solid-primitives/props";
import type { ColorFormat } from "@solid-primitives/utils/colors";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createSignal, omit, type Ref, untrack } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useColorPickerContext } from "./color-picker-context.tsx";

export interface ColorPickerHiddenInputOptions {
	/**
	 * The format of the submitted value. Defaults to `hex`, or `hexa` when the
	 * color is not opaque, whatever the display format.
	 */
	format?: ColorFormat;
}

export interface ColorPickerHiddenInputCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	ref: Ref<_T>;
	style?: JSX.CSSProperties | string;
}

export interface ColorPickerHiddenInputRenderProps
	extends ColorPickerHiddenInputCommonProps {
	type: "text";
	tabindex: -1;
	name: string | undefined;
	value: string;
	required: boolean | undefined;
	disabled: boolean | undefined;
	readonly: true;
	"aria-hidden": "true";
}

export type ColorPickerHiddenInputProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorPickerHiddenInputOptions &
	Partial<ColorPickerHiddenInputCommonProps<ElementOf<T>>>;

/**
 * A visually hidden input that submits the color picker's color with the
 * root's `name`.
 */
export function ColorPickerHiddenInput<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, ColorPickerHiddenInputProps<T>>,
) {
	const context = useColorPickerContext();

	const others = omit(
		props as ColorPickerHiddenInputProps,
		"ref",
		"format",
		"style",
	);

	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const value = () => {
		const color = context.value();
		const format =
			props.format ??
			(color.getChannelValue("alpha") < 1 ? "hexa" : ("hex" as const));

		return color.toString(format);
	};

	// `value` is a DOM property, so a form reset empties the input. Solid only
	// writes it again when the color changes, which a reset to the same color
	// (or a controlled color) doesn't do: write it back once the reset is done.
	createFormResetListener(ref, () => {
		queueMicrotask(() => {
			const el = ref();
			if (el) {
				(el as HTMLInputElement).value = value();
			}
		});
	});

	return (
		<Polymorphic<ColorPickerHiddenInputRenderProps>
			as="input"
			ref={[setRef, untrack(() => (props as ColorPickerHiddenInputProps).ref)]}
			type="text"
			tabindex={-1}
			style={combineStyle(visuallyHiddenStyles, props.style)}
			name={context.name()}
			value={value()}
			required={context.isRequired() || undefined}
			disabled={context.isDisabled() || undefined}
			readonly
			aria-hidden="true"
			{...others}
		/>
	);
}
