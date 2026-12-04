import { type Accessor, createContext, useContext } from "solid-js";

/**
 * State that a grouping component (e.g. `Fieldset`) passes down to every
 * Kobalte form control rendered inside it.
 */
export interface InheritedFormStateValue {
	/** Whether the descendant form controls are disabled. */
	isDisabled: Accessor<boolean>;

	/**
	 * Whether the descendant form controls are read only. Optional: `Fieldset`
	 * does not set it, `ColorPicker` does.
	 */
	isReadOnly?: Accessor<boolean>;
}

/**
 * Carries the inherited form state. The default is `null`, so form controls
 * rendered outside a provider read no inherited state instead of throwing.
 */
export const InheritedFormStateContext =
	createContext<InheritedFormStateValue | null>(null);

/** Reads the nearest inherited form state, or `null` outside a provider. */
export function useInheritedFormState(): InheritedFormStateValue | null {
	return useContext(InheritedFormStateContext);
}
