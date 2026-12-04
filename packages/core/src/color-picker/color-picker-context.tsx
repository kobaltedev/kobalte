import type {
	Color,
	ColorFormat,
	ColorSpace,
} from "@solid-primitives/utils/colors";
import { type Accessor, createContext, useContext } from "solid-js";

import type { ColorPickerIntlTranslations } from "./color-picker.intl.ts";
import type { ColorPickerFormat } from "./utils.ts";

export interface ColorPickerContextValue {
	/** The current color. */
	value: Accessor<Color>;

	/**
	 * Writes a new color and fires `onChange`. Ignores writes that change
	 * nothing, and every write while the picker is disabled or read only.
	 */
	setValue: (next: Color) => void;

	/**
	 * Fires `onChangeEnd` with `next`, or with the latest written color, if
	 * the color changed since the last commit.
	 */
	commitValue: (next?: Color) => void;

	/** `setValue` followed by `commitValue`, for discrete changes. */
	setAndCommit: (next: Color) => void;

	/** The display format. */
	format: Accessor<ColorPickerFormat>;

	/** Changes the display format. Does not convert the stored color. */
	setFormat: (format: ColorPickerFormat) => void;

	/** The color space of the display format (`hex` edits in `rgb`). */
	colorSpace: Accessor<ColorSpace>;

	/** The `Color.toString` format of the display format, with alpha when needed. */
	formatString: Accessor<ColorFormat>;

	/** The color as a string in the display format. */
	valueAsString: Accessor<string>;

	/** The accessible name of the color. */
	colorName: Accessor<string>;

	isDisabled: Accessor<boolean>;

	isReadOnly: Accessor<boolean>;

	isRequired: Accessor<boolean>;

	name: Accessor<string | undefined>;

	closeOnSelect: Accessor<boolean>;

	/** Closes the popover, if it is open. */
	close: () => void;

	/** Whether the browser supports the EyeDropper API. */
	isEyeDropperSupported: Accessor<boolean>;

	/** Opens the native eye dropper and writes the picked color. */
	openEyeDropper: () => Promise<void>;

	translations: Accessor<ColorPickerIntlTranslations>;

	generateId: (part: string) => string;
}

/**
 * The picker context. The default is `null`, so the color components can
 * read it outside a `ColorPicker` without throwing.
 */
export const ColorPickerContext = createContext<ColorPickerContextValue | null>(
	null,
);

export function useColorPickerContext() {
	const context = useContext(ColorPickerContext);

	if (context == null) {
		throw new Error(
			"[kobalte]: `useColorPickerContext` must be used within a `ColorPicker` component",
		);
	}

	return context;
}
