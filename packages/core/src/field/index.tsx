import {
	FormControlDescription as Description,
	type FormControlDescriptionCommonProps as FieldDescriptionCommonProps,
	type FormControlDescriptionOptions as FieldDescriptionOptions,
	type FormControlDescriptionProps as FieldDescriptionProps,
	type FormControlDescriptionRenderProps as FieldDescriptionRenderProps,
	type FormControlLabelCommonProps as FieldLabelCommonProps,
	type FormControlLabelOptions as FieldLabelOptions,
	type FormControlLabelProps as FieldLabelProps,
	type FormControlLabelRenderProps as FieldLabelRenderProps,
	FormControlLabel as Label,
} from "../form-control/index.ts";
import {
	type FieldCustomMatcher,
	type FieldValidityContextValue,
	type FieldValidityMatcher,
	type FieldValidityState,
	useFieldValidityContext,
} from "./field-context.tsx";
import {
	FieldControl as Control,
	type FieldControlCommonProps,
	type FieldControlOptions,
	type FieldControlProps,
	type FieldControlRenderProps,
} from "./field-control.tsx";
import {
	FieldErrorMessage as ErrorMessage,
	type FieldErrorMessageCommonProps,
	type FieldErrorMessageOptions,
	type FieldErrorMessageProps,
	type FieldErrorMessageRenderProps,
} from "./field-error-message.tsx";
import {
	type FieldRootCommonProps,
	type FieldRootOptions,
	type FieldRootProps,
	type FieldRootRenderProps,
	FieldRoot as Root,
} from "./field-root.tsx";
import {
	type FieldValidityOptions,
	type FieldValidityProps,
	FieldValidity as Validity,
} from "./field-validity.tsx";

export type {
	FieldControlCommonProps,
	FieldControlOptions,
	FieldControlProps,
	FieldControlRenderProps,
	FieldCustomMatcher,
	FieldDescriptionCommonProps,
	FieldDescriptionOptions,
	FieldDescriptionProps,
	FieldDescriptionRenderProps,
	FieldErrorMessageCommonProps,
	FieldErrorMessageOptions,
	FieldErrorMessageProps,
	FieldErrorMessageRenderProps,
	FieldLabelCommonProps,
	FieldLabelOptions,
	FieldLabelProps,
	FieldLabelRenderProps,
	FieldRootCommonProps,
	FieldRootOptions,
	FieldRootProps,
	FieldRootRenderProps,
	FieldValidityContextValue,
	FieldValidityMatcher,
	FieldValidityOptions,
	FieldValidityProps,
	FieldValidityState,
};
export { Control, Description, ErrorMessage, Label, Root, Validity };

export const Field = Object.assign(Root, {
	Control,
	Description,
	ErrorMessage,
	Label,
	Validity,
});

export {
	type FormControlContextValue as FieldContextValue,
	useFormControlContext as useFieldContext,
} from "../form-control/index.ts";
export { useFieldValidityContext };
