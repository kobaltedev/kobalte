import { type Accessor, createContext, useContext } from "solid-js";

import type { ChipIntlTranslations } from "./chip.intl.ts";

export interface ChipContextValue {
	/** The localized strings of the chip. */
	translations: Accessor<ChipIntlTranslations>;

	/** Whether the chip is disabled. */
	disabled: Accessor<boolean>;

	/** Whether the chip is checked (only meaningful for checkable chips). */
	checked: Accessor<boolean>;

	/** Whether the chip itself is focusable and operable (clickable or checkable). */
	isInteractive: Accessor<boolean>;

	/**
	 * Registers a `Chip.Delete` element, so the chip can trigger it from the
	 * keyboard (<kbd>Delete</kbd>/<kbd>Backspace</kbd>). `disabled` reports whether
	 * that button is disabled, in which case the shortcut is not offered.
	 * Returns an unregister function.
	 */
	registerDelete: (
		element: HTMLElement,
		disabled: Accessor<boolean>,
	) => () => void;
}

export const ChipContext = createContext<ChipContextValue>();

export function useChipContext() {
	const context = useContext(ChipContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useChipContext` must be used within a `Chip` component",
		);
	}

	return context;
}
