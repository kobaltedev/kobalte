import type { ValidationState } from "@kobalte/utils";
import { type Accessor, createContext, useContext } from "solid-js";

export interface CheckboxGroupContextValue {
	/** The values of the checked checkboxes. */
	value: Accessor<string[]>;

	/** Every value a "select all" parent checkbox controls. */
	allValues: Accessor<string[] | undefined>;

	/** The name submitted by every checkbox in the group. */
	name: Accessor<string | undefined>;

	isDisabled: Accessor<boolean>;
	isReadOnly: Accessor<boolean>;
	validationState: Accessor<ValidationState | undefined>;

	/** Whether the checkbox with the given value is checked. */
	isChecked: (value: string) => boolean;

	/** Checks or unchecks the checkbox with the given value. */
	setChecked: (value: string, checked: boolean) => void;

	/** Toggles the checkbox with the given value. */
	toggleValue: (value: string) => void;

	/** Whether every value in `allValues` is checked. */
	isAllChecked: Accessor<boolean>;

	/** Whether at least one value in `allValues` is checked. */
	isSomeChecked: Accessor<boolean>;

	/** Checks or unchecks every value in `allValues`. */
	setAllChecked: (checked: boolean) => void;
}

/**
 * The default is `null`, so a `Checkbox` rendered outside a group reads no
 * group instead of throwing.
 */
export const CheckboxGroupContext =
	createContext<CheckboxGroupContextValue | null>(null);

export function useCheckboxGroupContext() {
	const context = useContext(CheckboxGroupContext);

	if (context == null) {
		throw new Error(
			"[kobalte]: `useCheckboxGroupContext` must be used within a `CheckboxGroup` component",
		);
	}

	return context;
}
