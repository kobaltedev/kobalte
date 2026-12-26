import { createContext, useContext } from "solid-js";

import type { RovingCollection } from "../primitives/create-roving-collection/index.ts";

export interface ComboboxControlContextValue {
	/** The roving-tabindex state tracking which selected chip currently has focus. */
	rovingListState: RovingCollection["listState"];

	/** Moves roving focus to the chip registered under `key`. */
	focusItemAt: (key: string) => void;

	/** Moves roving focus to the last chip. Returns `false` when there is none. */
	focusLastItem: () => boolean;
}

// `null` default: `Combobox.Input` reads it optionally, since it can be
// rendered without a `Combobox.Control`.
export const ComboboxControlContext =
	createContext<ComboboxControlContextValue | null>(null);

export function useOptionalComboboxControlContext() {
	return useContext(ComboboxControlContext);
}

export function useComboboxControlContext() {
	const context = useContext(ComboboxControlContext);

	if (context == null) {
		throw new Error(
			"[kobalte]: `useComboboxControlContext` must be used within a `Combobox.Control` component",
		);
	}

	return context;
}
