import type { ValidationState } from "@kobalte/utils";
import { type Accessor, createContext, useContext } from "solid-js";

import type { NativeValidityFlag } from "../form-control/index.ts";

/** A native constraint `Field.ErrorMessage` can match. */
export type FieldValidityMatcher = NativeValidityFlag;

/**
 * A custom constraint: the control is invalid while it returns `true`.
 * `formData` is the data of the owning form, if any.
 */
export type FieldCustomMatcher = (
	value: string,
	formData: FormData | undefined,
) => boolean;

export interface FieldValidityState {
	/** The native flags. `undefined` until the field has been validated (invalid event or form submit). */
	validity:
		| Record<FieldValidityMatcher | "customError" | "valid", boolean>
		| undefined;

	/** The browser's message for the failing constraint. A server error is never included. */
	validationMessage: string;

	/** The merged server and client errors of the field. */
	errors: string[];

	/** The combined validation state of the field. */
	validationState: ValidationState | undefined;
}

export interface FieldValidityContextValue {
	validity: Accessor<FieldValidityState["validity"]>;
	validationMessage: Accessor<string>;

	/** Registers a `match` message. Returns whether it matches and its cleanup. */
	registerMatcher: (matcher: FieldValidityMatcher | FieldCustomMatcher) => {
		matched: Accessor<boolean>;
		unregister: () => void;
	};

	/** Adds a mounted `match` message id to the control's `aria-describedby`. */
	registerErrorMessageId: (id: string) => () => void;

	/** Opts the field into native validity display. Returns the cleanup. */
	optIn: () => () => void;

	/** Sets the control element whose validity the field reads. */
	setControlRef: (el: HTMLElement | undefined) => void;
}

export const FieldValidityContext =
	createContext<FieldValidityContextValue | null>(null);

export function useFieldValidityContext(): FieldValidityContextValue {
	const context = useContext(FieldValidityContext);

	if (!context) {
		throw new Error(
			"[kobalte]: `useFieldValidityContext` must be used within a `Field` component",
		);
	}

	return context;
}
