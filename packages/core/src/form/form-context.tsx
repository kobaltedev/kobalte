import { type Accessor, createContext, useContext } from "solid-js";

import type { FormValidationBehavior } from "../form-control/index.ts";

export interface FormContextValue {
	/** How the form validates: `"native"` blocks submission, `"aria"` never does. */
	validationBehavior: Accessor<FormValidationBehavior>;

	/** The merged errors (server first, then native constraint messages) by name. */
	errors: Accessor<Record<string, string[]>>;

	/** The server errors still applied, by name. */
	serverErrors: Accessor<Record<string, string[]>>;

	/** The merged errors for `name`, or `[]`. */
	getErrors: (name: string) => string[];

	/** Whether any error is applied. */
	isInvalid: Accessor<boolean>;

	/**
	 * Clears the errors of `names` (every name when omitted) and calls
	 * `onClearErrors` with the names that had an error.
	 */
	clearErrors: (names?: string[]) => void;
}

export const FormContext = createContext<FormContextValue | null>(null);

export function useFormContext() {
	const context = useContext(FormContext);

	if (!context) {
		throw new Error(
			"[kobalte]: `useFormContext` must be used within a `Form` component",
		);
	}

	return context;
}
