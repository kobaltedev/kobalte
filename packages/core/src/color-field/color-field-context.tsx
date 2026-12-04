import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";

export interface ColorFieldContextValue {
	onBlur: JSX.EventHandlerUnion<HTMLInputElement, FocusEvent>;

	/** Commits the draft on Enter inside a `ColorPicker`. */
	onKeyDown: (e: KeyboardEvent) => void;
}

export const ColorFieldContext = createContext<ColorFieldContextValue>();

export function useColorFieldContext() {
	const context = useContext(ColorFieldContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useColorFieldContext` must be used within a `ColorField` component",
		);
	}

	return context;
}
