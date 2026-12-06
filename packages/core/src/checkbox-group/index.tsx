import {
	type FormControlDescriptionCommonProps as CheckboxGroupDescriptionCommonProps,
	type FormControlDescriptionOptions as CheckboxGroupDescriptionOptions,
	type FormControlDescriptionProps as CheckboxGroupDescriptionProps,
	type FormControlDescriptionRenderProps as CheckboxGroupDescriptionRenderProps,
	type FormControlErrorMessageCommonProps as CheckboxGroupErrorMessageCommonProps,
	type FormControlErrorMessageOptions as CheckboxGroupErrorMessageOptions,
	type FormControlErrorMessageProps as CheckboxGroupErrorMessageProps,
	type FormControlErrorMessageRenderProps as CheckboxGroupErrorMessageRenderProps,
	FormControlDescription as Description,
	FormControlErrorMessage as ErrorMessage,
} from "../form-control/index.ts";
import {
	type CheckboxGroupLabelCommonProps,
	type CheckboxGroupLabelOptions,
	type CheckboxGroupLabelProps,
	type CheckboxGroupLabelRenderProps,
	CheckboxGroupLabel as Label,
} from "./checkbox-group-label.tsx";
import {
	type CheckboxGroupRootCommonProps,
	type CheckboxGroupRootOptions,
	type CheckboxGroupRootProps,
	type CheckboxGroupRootRenderProps,
	CheckboxGroupRoot as Root,
} from "./checkbox-group-root.tsx";

export type {
	CheckboxGroupDescriptionCommonProps,
	CheckboxGroupDescriptionOptions,
	CheckboxGroupDescriptionProps,
	CheckboxGroupDescriptionRenderProps,
	CheckboxGroupErrorMessageCommonProps,
	CheckboxGroupErrorMessageOptions,
	CheckboxGroupErrorMessageProps,
	CheckboxGroupErrorMessageRenderProps,
	CheckboxGroupLabelCommonProps,
	CheckboxGroupLabelOptions,
	CheckboxGroupLabelProps,
	CheckboxGroupLabelRenderProps,
	CheckboxGroupRootCommonProps,
	CheckboxGroupRootOptions,
	CheckboxGroupRootProps,
	CheckboxGroupRootRenderProps,
};

export { Description, ErrorMessage, Label, Root };

export const CheckboxGroup = Object.assign(Root, {
	Description,
	ErrorMessage,
	Label,
});

/**
 * API will most change
 */
export {
	type CheckboxGroupContextValue,
	useCheckboxGroupContext,
} from "./checkbox-group-context.tsx";
