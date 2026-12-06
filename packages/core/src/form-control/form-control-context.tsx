import {
	type FormControlContextValue as A11yFormControlContextValue,
	useFormControl,
} from "@solid-primitives/a11y";
import type { Accessor } from "solid-js";

export type { FormControlDataSet } from "@solid-primitives/a11y";

export interface FormControlContextValue extends A11yFormControlContextValue {
	/**
	 * The errors a `Form` (and a `Field`'s native validity) assigned to this
	 * control. Always `[]` outside a `Form`.
	 */
	errors: Accessor<string[]>;
}

export { FormControlContext } from "@solid-primitives/a11y";

export const useFormControlContext =
	useFormControl as () => FormControlContextValue;
