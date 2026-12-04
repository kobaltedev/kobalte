import type { Color } from "@solid-primitives/utils/colors";
import { isDev } from "@solidjs/web";
import { createEffect, useContext } from "solid-js";

import {
	ColorPickerContext,
	type ColorPickerContextValue,
} from "./color-picker-context.tsx";

export interface ColorPickerBindingOptions {
	/** The component's own `value` prop. A defined value opts out of binding. */
	value: () => Color | undefined;

	/** The component's own `defaultValue` prop, only used for a dev warning. */
	defaultValue?: () => Color | undefined;

	/** The component's own change handler. */
	onChange?: (value: Color) => void;

	/** The component's own change-end handler. */
	onChangeEnd?: (value: Color) => void;
}

export interface ColorPickerBinding {
	/** The enclosing picker, or `null` outside a `ColorPicker`. */
	picker: ColorPickerContextValue | null;

	/** Whether the component reads and writes the picker's value. */
	bound: () => boolean;

	/** The picker value when bound, the component's own `value` otherwise. */
	value: () => Color | undefined;

	/** Writes to the picker when bound, then calls the component's handler. */
	onChange: (value: Color) => void;

	/** Commits to the picker when bound, then calls the component's handler. */
	onChangeEnd: (value: Color) => void;
}

/**
 * Connects a color component to an enclosing `ColorPicker`. A component with
 * no `value` of its own reads and writes the picker's color. Outside a
 * picker, every accessor and handler is a pass-through of the component's own.
 */
export function createColorPickerBinding(
	opts: ColorPickerBindingOptions,
): ColorPickerBinding {
	const picker = useContext(ColorPickerContext);

	const bound = () => picker != null && opts.value() === undefined;

	if (picker != null && isDev) {
		createEffect(
			() => bound() && opts.defaultValue?.() !== undefined,
			(ignored) => {
				if (ignored) {
					console.warn(
						"[kobalte]: a color component inside a `ColorPicker` ignores its `defaultValue`. Set `defaultValue` on the `ColorPicker`, or give the component its own `value` to opt out.",
					);
				}
			},
		);
	}

	return {
		picker,
		bound,
		value: () => (bound() ? picker!.value() : opts.value()),
		onChange: (value) => {
			if (bound()) {
				picker!.setValue(value);
			}
			opts.onChange?.(value);
		},
		onChangeEnd: (value) => {
			if (bound()) {
				picker!.commitValue(value);
			}
			opts.onChangeEnd?.(value);
		},
	};
}
