import type { Color } from "@solid-primitives/utils/colors";
import { type Accessor, createContext, useContext } from "solid-js";

export interface ColorSwatchPickerItemContextValue {
	/** The item's color. */
	color: Accessor<Color>;

	/** Whether the item is selected. */
	isSelected: Accessor<boolean>;

	/** Whether the item is disabled. */
	isDisabled: Accessor<boolean>;
}

/**
 * The swatch picker item context. The default is `null`, so `ColorSwatch`
 * can read it outside an item without throwing.
 */
export const ColorSwatchPickerItemContext =
	createContext<ColorSwatchPickerItemContextValue | null>(null);

export function useColorSwatchPickerItemContext() {
	const context = useContext(ColorSwatchPickerItemContext);

	if (context == null) {
		throw new Error(
			"[kobalte]: `useColorSwatchPickerItemContext` must be used within a `ColorSwatchPicker.Item` component",
		);
	}

	return context;
}
