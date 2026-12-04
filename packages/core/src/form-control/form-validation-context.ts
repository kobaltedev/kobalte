import { type Accessor, createContext, useContext } from "solid-js";

/**
 * - `"native"`: the browser blocks the submission of an invalid form.
 * - `"aria"`: invalid controls are marked, but the submission is never blocked.
 */
export type FormValidationBehavior = "native" | "aria";

/** A Kobalte form control rendered inside a `Form`. */
export interface FormControlRegistration {
	/** The explicit `name` of the control (never the id fallback). */
	name: Accessor<string | undefined>;

	/** The id of the control root, used to find a focus target. */
	rootId: Accessor<string>;

	/** The id of the registered focusable field, if any. */
	fieldId: Accessor<string | undefined>;

	/** Whether the combined validation state is `"invalid"`. */
	isInvalid: Accessor<boolean>;
}

/**
 * Carries the validation state of the nearest `Form` to every Kobalte form
 * control through `createFormControl`. Kept apart from the inherited form
 * state, so a `Fieldset` between a `Form` and its controls doesn't shadow it.
 */
export interface FormValidationContextValue {
	validationBehavior: Accessor<FormValidationBehavior>;

	/** The merged errors (server first, then client) for `name`. Reactive. */
	getErrors: (name: string) => string[];

	/** Registers a control. Returns the cleanup that unregisters it. */
	registerControl: (entry: FormControlRegistration) => () => void;
}

export const FormValidationContext =
	createContext<FormValidationContextValue | null>(null);

/** Reads the nearest `Form` validation state, or `null` outside a `Form`. */
export function useFormValidationContext(): FormValidationContextValue | null {
	return useContext(FormValidationContext);
}
