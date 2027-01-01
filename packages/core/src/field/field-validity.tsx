import type { JSX } from "@solidjs/web";
import { onCleanup } from "solid-js";

import { useFormControlContext } from "../form-control/index.ts";
import {
	type FieldValidityState,
	useFieldValidityContext,
} from "./field-context.tsx";

export interface FieldValidityOptions {
	/** Renders the validity of the field. The state is reactive: read it in JSX. */
	children: (state: FieldValidityState) => JSX.Element;
}

export interface FieldValidityProps extends FieldValidityOptions {}

/**
 * Renders the native validity of the field. Mounting it opts the field into
 * native validity display, like a `Field.ErrorMessage` with `match`.
 */
export function FieldValidity(props: FieldValidityProps) {
	const formControlContext = useFormControlContext();
	const validity = useFieldValidityContext();

	onCleanup(validity.optIn());

	const state: FieldValidityState = {
		get validity() {
			return validity.validity();
		},
		get validationMessage() {
			return validity.validationMessage();
		},
		get errors() {
			return formControlContext.errors();
		},
		get validationState() {
			return formControlContext.validationState();
		},
	};

	return <>{props.children(state)}</>;
}
