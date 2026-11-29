import {
	FormControlDescription as Description,
	FormControlErrorMessage as ErrorMessage,
	type FormControlDescriptionCommonProps as FieldDescriptionCommonProps,
	type FormControlDescriptionOptions as FieldDescriptionOptions,
	type FormControlDescriptionProps as FieldDescriptionProps,
	type FormControlDescriptionRenderProps as FieldDescriptionRenderProps,
	type FormControlErrorMessageCommonProps as FieldErrorMessageCommonProps,
	type FormControlErrorMessageOptions as FieldErrorMessageOptions,
	type FormControlErrorMessageProps as FieldErrorMessageProps,
	type FormControlErrorMessageRenderProps as FieldErrorMessageRenderProps,
	type FormControlLabelCommonProps as FieldLabelCommonProps,
	type FormControlLabelOptions as FieldLabelOptions,
	type FormControlLabelProps as FieldLabelProps,
	type FormControlLabelRenderProps as FieldLabelRenderProps,
	FormControlLabel as Label,
} from "../form-control/index.ts";
import {
	FieldControl as Control,
	type FieldControlCommonProps,
	type FieldControlOptions,
	type FieldControlProps,
	type FieldControlRenderProps,
} from "./field-control.tsx";
import {
	type FieldRootCommonProps,
	type FieldRootOptions,
	type FieldRootProps,
	type FieldRootRenderProps,
	FieldRoot as Root,
} from "./field-root.tsx";

export type {
	FieldControlCommonProps,
	FieldControlOptions,
	FieldControlProps,
	FieldControlRenderProps,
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
};
export { Control, Description, ErrorMessage, Label, Root };

export const Field = Object.assign(Root, {
	Control,
	Description,
	ErrorMessage,
	Label,
});

export {
	type FormControlContextValue as FieldContextValue,
	useFormControlContext as useFieldContext,
} from "../form-control/index.ts";
