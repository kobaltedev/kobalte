import {
	FormControlDescription as Description,
	FormControlErrorMessage as ErrorMessage,
	type FormControlDescriptionCommonProps as TimeRangeFieldDescriptionCommonProps,
	type FormControlDescriptionOptions as TimeRangeFieldDescriptionOptions,
	type FormControlDescriptionProps as TimeRangeFieldDescriptionProps,
	type FormControlDescriptionRenderProps as TimeRangeFieldDescriptionRenderProps,
	type FormControlErrorMessageCommonProps as TimeRangeFieldErrorMessageCommonProps,
	type FormControlErrorMessageOptions as TimeRangeFieldErrorMessageOptions,
	type FormControlErrorMessageProps as TimeRangeFieldErrorMessageProps,
	type FormControlErrorMessageRenderProps as TimeRangeFieldErrorMessageRenderProps,
} from "../form-control/index.ts";
import {
	TimeFieldSegment as Segment,
	type TimeFieldSegmentCommonProps as TimeRangeFieldSegmentCommonProps,
	type TimeFieldSegmentOptions as TimeRangeFieldSegmentOptions,
	type TimeFieldSegmentProps as TimeRangeFieldSegmentProps,
	type TimeFieldSegmentRenderProps as TimeRangeFieldSegmentRenderProps,
} from "../time-field/time-field-segment.tsx";
import {
	TimeRangeFieldHiddenInputs as HiddenInputs,
	type TimeRangeFieldHiddenInputsProps,
} from "./time-range-field-hidden-inputs.tsx";
import {
	TimeRangeFieldInput as Input,
	type TimeRangeFieldInputCommonProps,
	type TimeRangeFieldInputOptions,
	type TimeRangeFieldInputProps,
	type TimeRangeFieldInputRenderProps,
} from "./time-range-field-input.tsx";
import {
	TimeRangeFieldLabel as Label,
	type TimeRangeFieldLabelCommonProps,
	type TimeRangeFieldLabelOptions,
	type TimeRangeFieldLabelProps,
	type TimeRangeFieldLabelRenderProps,
} from "./time-range-field-label.tsx";
import {
	TimeRangeFieldRoot as Root,
	type TimeRangeFieldRootCommonProps,
	type TimeRangeFieldRootOptions,
	type TimeRangeFieldRootProps,
	type TimeRangeFieldRootRenderProps,
} from "./time-range-field-root.tsx";
import {
	TimeRangeFieldSeparator as Separator,
	type TimeRangeFieldSeparatorCommonProps,
	type TimeRangeFieldSeparatorOptions,
	type TimeRangeFieldSeparatorProps,
	type TimeRangeFieldSeparatorRenderProps,
} from "./time-range-field-separator.tsx";

export type { RangeValue } from "@kobalte/utils";
export type {
	SegmentType,
	Time,
	TimeFieldGranularity as TimeRangeFieldGranularity,
	TimeFieldHourCycle as TimeRangeFieldHourCycle,
} from "../time-field/types.ts";
export {
	TIME_RANGE_FIELD_INTL_MESSAGES,
	type TimeRangeFieldIntlTranslations,
} from "./time-range-field.intl.ts";
export {
	type RangeSide,
	type TimeRangeFieldContextValue,
	useTimeRangeFieldContext,
} from "./time-range-field-context.tsx";
export type { TimeRangeValidity } from "./utils.ts";
export type {
	TimeRangeFieldDescriptionCommonProps,
	TimeRangeFieldDescriptionOptions,
	TimeRangeFieldDescriptionProps,
	TimeRangeFieldDescriptionRenderProps,
	TimeRangeFieldErrorMessageCommonProps,
	TimeRangeFieldErrorMessageOptions,
	TimeRangeFieldErrorMessageProps,
	TimeRangeFieldErrorMessageRenderProps,
	TimeRangeFieldHiddenInputsProps,
	TimeRangeFieldInputCommonProps,
	TimeRangeFieldInputOptions,
	TimeRangeFieldInputProps,
	TimeRangeFieldInputRenderProps,
	TimeRangeFieldLabelCommonProps,
	TimeRangeFieldLabelOptions,
	TimeRangeFieldLabelProps,
	TimeRangeFieldLabelRenderProps,
	TimeRangeFieldRootCommonProps,
	TimeRangeFieldRootOptions,
	TimeRangeFieldRootProps,
	TimeRangeFieldRootRenderProps,
	TimeRangeFieldSegmentCommonProps,
	TimeRangeFieldSegmentOptions,
	TimeRangeFieldSegmentProps,
	TimeRangeFieldSegmentRenderProps,
	TimeRangeFieldSeparatorCommonProps,
	TimeRangeFieldSeparatorOptions,
	TimeRangeFieldSeparatorProps,
	TimeRangeFieldSeparatorRenderProps,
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

export const TimeRangeField = Object.assign(Root, {
	Label,
	Input,
	Segment,
	Separator,
	HiddenInputs,
	Description,
	ErrorMessage,
});
