import {
	FormControlDescription as Description,
	FormControlErrorMessage as ErrorMessage,
	type FormControlDescriptionCommonProps as FieldsetDescriptionCommonProps,
	type FormControlDescriptionOptions as FieldsetDescriptionOptions,
	type FormControlDescriptionProps as FieldsetDescriptionProps,
	type FormControlDescriptionRenderProps as FieldsetDescriptionRenderProps,
	type FormControlErrorMessageCommonProps as FieldsetErrorMessageCommonProps,
	type FormControlErrorMessageOptions as FieldsetErrorMessageOptions,
	type FormControlErrorMessageProps as FieldsetErrorMessageProps,
	type FormControlErrorMessageRenderProps as FieldsetErrorMessageRenderProps,
} from "../form-control/index.ts";
import {
	type FieldsetLegendCommonProps,
	type FieldsetLegendOptions,
	type FieldsetLegendProps,
	type FieldsetLegendRenderProps,
	FieldsetLegend as Legend,
} from "./fieldset-legend.tsx";
import {
	type FieldsetRootCommonProps,
	type FieldsetRootOptions,
	type FieldsetRootProps,
	type FieldsetRootRenderProps,
	FieldsetRoot as Root,
} from "./fieldset-root.tsx";

export type {
	FieldsetDescriptionCommonProps,
	FieldsetDescriptionOptions,
	FieldsetDescriptionProps,
	FieldsetDescriptionRenderProps,
	FieldsetErrorMessageCommonProps,
	FieldsetErrorMessageOptions,
	FieldsetErrorMessageProps,
	FieldsetErrorMessageRenderProps,
	FieldsetLegendCommonProps,
	FieldsetLegendOptions,
	FieldsetLegendProps,
	FieldsetLegendRenderProps,
	FieldsetRootCommonProps,
	FieldsetRootOptions,
	FieldsetRootProps,
	FieldsetRootRenderProps,
};
export { Description, ErrorMessage, Legend, Root };

export const Fieldset = Object.assign(Root, {
	Description,
	ErrorMessage,
	Legend,
});

export {
	type InheritedFormStateValue as FieldsetContextValue,
	useInheritedFormState as useFieldsetContext,
} from "../form-control/index.ts";
