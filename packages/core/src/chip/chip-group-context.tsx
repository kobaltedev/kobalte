import type { Orientation } from "@kobalte/utils";
import { type Accessor, createContext, useContext } from "solid-js";

import type { ListState } from "../list/index.ts";

export interface ChipGroupContextValue {
	/** Whether more than one chip can be checked (checkbox semantics) or only one (radio semantics). */
	isMultiple: Accessor<boolean>;

	/** Whether the whole group is disabled. */
	isDisabled: Accessor<boolean>;

	/** The axis the chips are laid out along. */
	orientation: Accessor<Orientation>;

	listState: Accessor<ListState>;

	/**
	 * Called by a chip that is being removed while it holds keyboard focus, so
	 * the group moves focus to the next (or previous) enabled chip once the
	 * chip has left the collection.
	 */
	restoreFocusAfterRemoval: (key: string) => void;
}

export const ChipGroupContext = createContext<ChipGroupContextValue | null>(
	null,
);

/** Returns the context of the enclosing `Chip.Group`, or `null` outside of one. */
export function useOptionalChipGroupContext() {
	return useContext(ChipGroupContext);
}

export function useChipGroupContext() {
	const context = useContext(ChipGroupContext);

	if (context == null) {
		throw new Error(
			"[kobalte]: `useChipGroupContext` must be used within a `Chip.Group` component",
		);
	}

	return context;
}
