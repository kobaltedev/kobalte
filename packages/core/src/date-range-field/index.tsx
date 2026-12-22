import {
	type DateFieldSegmentCommonProps as DateRangeFieldSegmentCommonProps,
	type DateFieldSegmentOptions as DateRangeFieldSegmentOptions,
	type DateFieldSegmentProps as DateRangeFieldSegmentProps,
	type DateFieldSegmentRenderProps as DateRangeFieldSegmentRenderProps,
	DateFieldSegment as Segment,
} from "../date-field/date-field-segment.tsx";
import {
	type FormControlDescriptionCommonProps as DateRangeFieldDescriptionCommonProps,
	type FormControlDescriptionOptions as DateRangeFieldDescriptionOptions,
	type FormControlDescriptionProps as DateRangeFieldDescriptionProps,
	type FormControlDescriptionRenderProps as DateRangeFieldDescriptionRenderProps,
	type FormControlErrorMessageCommonProps as DateRangeFieldErrorMessageCommonProps,
	type FormControlErrorMessageOptions as DateRangeFieldErrorMessageOptions,
	type FormControlErrorMessageProps as DateRangeFieldErrorMessageProps,
	type FormControlErrorMessageRenderProps as DateRangeFieldErrorMessageRenderProps,
	FormControlDescription as Description,
	FormControlErrorMessage as ErrorMessage,
} from "../form-control/index.ts";
import {
	type DateRangeFieldHiddenInputsProps,
	DateRangeFieldHiddenInputs as HiddenInputs,
} from "./date-range-field-hidden-inputs.tsx";
import {
	type DateRangeFieldInputCommonProps,
	type DateRangeFieldInputOptions,
	type DateRangeFieldInputProps,
	type DateRangeFieldInputRenderProps,
	DateRangeFieldInput as Input,
} from "./date-range-field-input.tsx";
import {
	type DateRangeFieldLabelCommonProps,
	type DateRangeFieldLabelOptions,
	type DateRangeFieldLabelProps,
	type DateRangeFieldLabelRenderProps,
	DateRangeFieldLabel as Label,
} from "./date-range-field-label.tsx";
import {
	type DateRangeFieldRootCommonProps,
	type DateRangeFieldRootOptions,
	type DateRangeFieldRootProps,
	type DateRangeFieldRootRenderProps,
	DateRangeFieldRoot as Root,
} from "./date-range-field-root.tsx";
import {
	type DateRangeFieldSeparatorCommonProps,
	type DateRangeFieldSeparatorOptions,
	type DateRangeFieldSeparatorProps,
	type DateRangeFieldSeparatorRenderProps,
	DateRangeFieldSeparator as Separator,
} from "./date-range-field-separator.tsx";

export type { RangeValue } from "@kobalte/utils";
export type {
	DateFieldGranularity as DateRangeFieldGranularity,
	DateFieldHourCycle as DateRangeFieldHourCycle,
	DateFieldMaxGranularity as DateRangeFieldMaxGranularity,
	DateSegment,
	DateValue,
	SegmentType,
} from "../date-field/types.ts";
export {
	DATE_RANGE_FIELD_INTL_MESSAGES,
	type DateRangeFieldIntlTranslations,
} from "./date-range-field.intl.ts";
export {
	type DateRangeFieldContextValue,
	type RangeSide,
	useDateRangeFieldContext,
} from "./date-range-field-context.tsx";
export type { DateRangeValidity } from "./utils.ts";
export type {
	DateRangeFieldDescriptionCommonProps,
	DateRangeFieldDescriptionOptions,
	DateRangeFieldDescriptionProps,
	DateRangeFieldDescriptionRenderProps,
	DateRangeFieldErrorMessageCommonProps,
	DateRangeFieldErrorMessageOptions,
	DateRangeFieldErrorMessageProps,
	DateRangeFieldErrorMessageRenderProps,
	DateRangeFieldHiddenInputsProps,
	DateRangeFieldInputCommonProps,
	DateRangeFieldInputOptions,
	DateRangeFieldInputProps,
	DateRangeFieldInputRenderProps,
	DateRangeFieldLabelCommonProps,
	DateRangeFieldLabelOptions,
	DateRangeFieldLabelProps,
	DateRangeFieldLabelRenderProps,
	DateRangeFieldRootCommonProps,
	DateRangeFieldRootOptions,
	DateRangeFieldRootProps,
	DateRangeFieldRootRenderProps,
	DateRangeFieldSegmentCommonProps,
	DateRangeFieldSegmentOptions,
	DateRangeFieldSegmentProps,
	DateRangeFieldSegmentRenderProps,
	DateRangeFieldSeparatorCommonProps,
	DateRangeFieldSeparatorOptions,
	DateRangeFieldSeparatorProps,
	DateRangeFieldSeparatorRenderProps,
};

export {
	Description,
	ErrorMessage,
	HiddenInputs,
	Input,
	Label,
	Root,
	Segment,
	Separator,
};

export const DateRangeField = Object.assign(Root, {
	Label,
	Input,
	Segment,
	Separator,
	HiddenInputs,
	Description,
	ErrorMessage,
});
