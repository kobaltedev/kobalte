import type { Orientation } from "@kobalte/utils";
import { type Accessor, createContext, useContext } from "solid-js";

export interface ChipGroupContextValue {
	/**
	 * Whether more than one chip can be checked. A multiple group is a
	 * `CheckboxGroup` of checkbox chips; a single group is a `RadioGroup` of
	 * radio chips.
	 */
	isMultiple: Accessor<boolean>;

	/** Whether the whole group is disabled. */
	isDisabled: Accessor<boolean>;

	/** Whether the whole group is read only. */
	isReadOnly: Accessor<boolean>;

	/**
	 * Restores the DOM `checked` state of radio inputs in a single-selection
	 * group to match the group's committed value (for readOnly clicks).
	 */
	syncCheckedInputs?: () => void;

	/** The axis the chips are laid out along. */
	orientation: Accessor<Orientation>;

	/** The group's root element. */
	ref: Accessor<HTMLElement | undefined>;

	/**
	 * Drops a removed chip's value from the group's value, calling `onChange`
	 * if the value changes.
	 */
	removeValue: (value: string) => void;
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
