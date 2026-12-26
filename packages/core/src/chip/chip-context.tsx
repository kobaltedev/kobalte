import { type Accessor, createContext, useContext } from "solid-js";

import type { ChipIntlTranslations } from "./chip.intl.ts";

export interface ChipContextValue {
	/** The localized strings of the chip. */
	translations: Accessor<ChipIntlTranslations>;

	/** Whether the chip is disabled. */
	disabled: Accessor<boolean>;

	/**
	 * Whether the chip itself is focusable and operable (clickable, checkable
	 * or in a `Chip.Group`). A `Chip.Delete` inside an interactive chip is
	 * taken out of the tab order and triggered from the chip's keyboard
	 * shortcut instead.
	 */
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

	/** Called by `Chip.Delete` once its click handler has run. */
	onDeleteClick: () => void;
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
