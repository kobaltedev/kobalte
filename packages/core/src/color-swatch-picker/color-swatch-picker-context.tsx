import type { Color } from "@solid-primitives/utils/colors";
import { type Accessor, createContext, useContext } from "solid-js";

import type { ListState } from "../list/index.ts";
import type { ColorSwatchPickerLayout } from "./grid-keyboard-delegate.ts";

export interface ColorSwatchPickerContextValue {
	listState: Accessor<ListState>;
	layout: Accessor<ColorSwatchPickerLayout>;
	isDisabled: Accessor<boolean>;
	isReadOnly: Accessor<boolean>;
	generateId: (part: string) => string;
	/** The key that identifies a color, whatever its color space. */
	colorKey: (color: Color) => string;
	/**
	 * The key of the selected color. Items compare against it directly, so the
	 * selection renders before the DOM collection registers (and on the server).
	 */
	valueKey: Accessor<string | undefined>;
}

export const ColorSwatchPickerContext =
	createContext<ColorSwatchPickerContextValue>();

export function useColorSwatchPickerContext() {
	const context = useContext(ColorSwatchPickerContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useColorSwatchPickerContext` must be used within a `ColorSwatchPicker` component",
		);
	}

	return context;
}
