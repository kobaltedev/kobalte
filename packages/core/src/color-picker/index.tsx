import {
	type FormControlDescriptionCommonProps as ColorPickerDescriptionCommonProps,
	type FormControlDescriptionOptions as ColorPickerDescriptionOptions,
	type FormControlDescriptionProps as ColorPickerDescriptionProps,
	type FormControlDescriptionRenderProps as ColorPickerDescriptionRenderProps,
	type FormControlErrorMessageCommonProps as ColorPickerErrorMessageCommonProps,
	type FormControlErrorMessageOptions as ColorPickerErrorMessageOptions,
	type FormControlErrorMessageProps as ColorPickerErrorMessageProps,
	type FormControlErrorMessageRenderProps as ColorPickerErrorMessageRenderProps,
	FormControlDescription as Description,
	FormControlErrorMessage as ErrorMessage,
} from "../form-control/index.ts";
import {
	Arrow,
	CloseButton,
	type PopoverArrowCommonProps as ColorPickerArrowCommonProps,
	type PopoverArrowOptions as ColorPickerArrowOptions,
	type PopoverArrowProps as ColorPickerArrowProps,
	type PopoverArrowRenderProps as ColorPickerArrowRenderProps,
	type PopoverCloseButtonCommonProps as ColorPickerCloseButtonCommonProps,
	type PopoverCloseButtonOptions as ColorPickerCloseButtonOptions,
	type PopoverCloseButtonProps as ColorPickerCloseButtonProps,
	type PopoverCloseButtonRenderProps as ColorPickerCloseButtonRenderProps,
} from "../popover/index.tsx";
import {
	COLOR_PICKER_INTL_TRANSLATIONS,
	type ColorPickerIntlTranslations,
} from "./color-picker.intl.ts";
import {
	type ColorPickerContentCommonProps,
	type ColorPickerContentOptions,
	type ColorPickerContentProps,
	type ColorPickerContentRenderProps,
	ColorPickerContent as Content,
} from "./color-picker-content.tsx";
import {
	type ColorPickerEyeDropperTriggerCommonProps,
	type ColorPickerEyeDropperTriggerOptions,
	type ColorPickerEyeDropperTriggerProps,
	type ColorPickerEyeDropperTriggerRenderProps,
	ColorPickerEyeDropperTrigger as EyeDropperTrigger,
} from "./color-picker-eye-dropper-trigger.tsx";
import {
	type ColorPickerFormatSelectCommonProps,
	type ColorPickerFormatSelectOptions,
	type ColorPickerFormatSelectProps,
	type ColorPickerFormatSelectRenderProps,
	ColorPickerFormatSelect as FormatSelect,
} from "./color-picker-format-select.tsx";
import {
	type ColorPickerFormatTriggerCommonProps,
	type ColorPickerFormatTriggerOptions,
	type ColorPickerFormatTriggerProps,
	type ColorPickerFormatTriggerRenderProps,
	ColorPickerFormatTrigger as FormatTrigger,
} from "./color-picker-format-trigger.tsx";
import {
	type ColorPickerHiddenInputCommonProps,
	type ColorPickerHiddenInputOptions,
	type ColorPickerHiddenInputProps,
	type ColorPickerHiddenInputRenderProps,
	ColorPickerHiddenInput as HiddenInput,
} from "./color-picker-hidden-input.tsx";
import {
	type ColorPickerLabelCommonProps,
	type ColorPickerLabelOptions,
	type ColorPickerLabelProps,
	type ColorPickerLabelRenderProps,
	ColorPickerLabel as Label,
} from "./color-picker-label.tsx";
import {
	type ColorPickerPortalProps,
	ColorPickerPortal as Portal,
} from "./color-picker-portal.tsx";
import {
	type ColorPickerRootCommonProps,
	type ColorPickerRootOptions,
	type ColorPickerRootProps,
	type ColorPickerRootRenderProps,
	ColorPickerRoot as Root,
} from "./color-picker-root.tsx";
import {
	type ColorPickerTriggerCommonProps,
	type ColorPickerTriggerOptions,
	type ColorPickerTriggerProps,
	type ColorPickerTriggerRenderProps,
	ColorPickerTrigger as Trigger,
} from "./color-picker-trigger.tsx";
import {
	type ColorPickerValueSwatchCommonProps,
	type ColorPickerValueSwatchOptions,
	type ColorPickerValueSwatchProps,
	type ColorPickerValueSwatchRenderProps,
	ColorPickerValueSwatch as ValueSwatch,
} from "./color-picker-value-swatch.tsx";
import {
	type ColorPickerValueTextCommonProps,
	type ColorPickerValueTextOptions,
	type ColorPickerValueTextProps,
	type ColorPickerValueTextRenderProps,
	ColorPickerValueText as ValueText,
} from "./color-picker-value-text.tsx";
import type { ColorPickerFormat } from "./utils.ts";

export type {
	ColorPickerArrowCommonProps,
	ColorPickerArrowOptions,
	ColorPickerArrowProps,
	ColorPickerArrowRenderProps,
	ColorPickerCloseButtonCommonProps,
	ColorPickerCloseButtonOptions,
	ColorPickerCloseButtonProps,
	ColorPickerCloseButtonRenderProps,
	ColorPickerContentCommonProps,
	ColorPickerContentOptions,
	ColorPickerContentProps,
	ColorPickerContentRenderProps,
	ColorPickerDescriptionCommonProps,
	ColorPickerDescriptionOptions,
	ColorPickerDescriptionProps,
	ColorPickerDescriptionRenderProps,
	ColorPickerErrorMessageCommonProps,
	ColorPickerErrorMessageOptions,
	ColorPickerErrorMessageProps,
	ColorPickerErrorMessageRenderProps,
	ColorPickerEyeDropperTriggerCommonProps,
	ColorPickerEyeDropperTriggerOptions,
	ColorPickerEyeDropperTriggerProps,
	ColorPickerEyeDropperTriggerRenderProps,
	ColorPickerFormat,
	ColorPickerFormatSelectCommonProps,
	ColorPickerFormatSelectOptions,
	ColorPickerFormatSelectProps,
	ColorPickerFormatSelectRenderProps,
	ColorPickerFormatTriggerCommonProps,
	ColorPickerFormatTriggerOptions,
	ColorPickerFormatTriggerProps,
	ColorPickerFormatTriggerRenderProps,
	ColorPickerHiddenInputCommonProps,
	ColorPickerHiddenInputOptions,
	ColorPickerHiddenInputProps,
	ColorPickerHiddenInputRenderProps,
	ColorPickerIntlTranslations,
	ColorPickerLabelCommonProps,
	ColorPickerLabelOptions,
	ColorPickerLabelProps,
	ColorPickerLabelRenderProps,
	ColorPickerPortalProps,
	ColorPickerRootCommonProps,
	ColorPickerRootOptions,
	ColorPickerRootProps,
	ColorPickerRootRenderProps,
	ColorPickerTriggerCommonProps,
	ColorPickerTriggerOptions,
	ColorPickerTriggerProps,
	ColorPickerTriggerRenderProps,
	ColorPickerValueSwatchCommonProps,
	ColorPickerValueSwatchOptions,
	ColorPickerValueSwatchProps,
	ColorPickerValueSwatchRenderProps,
	ColorPickerValueTextCommonProps,
	ColorPickerValueTextOptions,
	ColorPickerValueTextProps,
	ColorPickerValueTextRenderProps,
};

export {
	Arrow,
	CloseButton,
	COLOR_PICKER_INTL_TRANSLATIONS,
	Content,
	Description,
	ErrorMessage,
	EyeDropperTrigger,
	FormatSelect,
	FormatTrigger,
	HiddenInput,
	Label,
	Portal,
	Root,
	Trigger,
	ValueSwatch,
	ValueText,
};

export const ColorPicker = Object.assign(Root, {
	Arrow,
	CloseButton,
	Content,
	Description,
	ErrorMessage,
	EyeDropperTrigger,
	FormatSelect,
	FormatTrigger,
	HiddenInput,
	Label,
	Portal,
	Trigger,
	ValueSwatch,
	ValueText,
});

export {
	type ColorPickerContextValue,
	useColorPickerContext,
} from "./color-picker-context.tsx";
