// PasswordInput is a TextField with a visibility toggle, hence the import aliases.
import {
	FormControlDescription as Description,
	FormControlErrorMessage as ErrorMessage,
	FormControlLabel as Label,
	type FormControlDescriptionCommonProps as PasswordInputDescriptionCommonProps,
	type FormControlDescriptionOptions as PasswordInputDescriptionOptions,
	type FormControlDescriptionProps as PasswordInputDescriptionProps,
	type FormControlDescriptionRenderProps as PasswordInputDescriptionRenderProps,
	type FormControlErrorMessageCommonProps as PasswordInputErrorMessageCommonProps,
	type FormControlErrorMessageOptions as PasswordInputErrorMessageOptions,
	type FormControlErrorMessageProps as PasswordInputErrorMessageProps,
	type FormControlErrorMessageRenderProps as PasswordInputErrorMessageRenderProps,
	type FormControlLabelCommonProps as PasswordInputLabelCommonProps,
	type FormControlLabelOptions as PasswordInputLabelOptions,
	type FormControlLabelProps as PasswordInputLabelProps,
	type FormControlLabelRenderProps as PasswordInputLabelRenderProps,
} from "../form-control/index.ts";
import {
	PasswordInputIndicator as Indicator,
	type PasswordInputIndicatorCommonProps,
	type PasswordInputIndicatorOptions,
	type PasswordInputIndicatorProps,
	type PasswordInputIndicatorRenderProps,
} from "./password-input-indicator.tsx";
import {
	PasswordInputInput as Input,
	type PasswordInputInputCommonProps,
	type PasswordInputInputOptions,
	type PasswordInputInputProps,
	type PasswordInputInputRenderProps,
} from "./password-input-input.tsx";
import {
	type PasswordInputRootCommonProps,
	type PasswordInputRootOptions,
	type PasswordInputRootProps,
	type PasswordInputRootRenderProps,
	PasswordInputRoot as Root,
} from "./password-input-root.tsx";
import {
	type PasswordInputVisibilityTriggerCommonProps,
	type PasswordInputVisibilityTriggerOptions,
	type PasswordInputVisibilityTriggerProps,
	type PasswordInputVisibilityTriggerRenderProps,
	PasswordInputVisibilityTrigger as VisibilityTrigger,
} from "./password-input-visibility-trigger.tsx";

export type {
	PasswordInputDescriptionCommonProps,
	PasswordInputDescriptionOptions,
	PasswordInputDescriptionProps,
	PasswordInputDescriptionRenderProps,
	PasswordInputErrorMessageCommonProps,
	PasswordInputErrorMessageOptions,
	PasswordInputErrorMessageProps,
	PasswordInputErrorMessageRenderProps,
	PasswordInputIndicatorCommonProps,
	PasswordInputIndicatorOptions,
	PasswordInputIndicatorProps,
	PasswordInputIndicatorRenderProps,
	PasswordInputInputCommonProps,
	PasswordInputInputOptions,
	PasswordInputInputProps,
	PasswordInputInputRenderProps,
	PasswordInputLabelCommonProps,
	PasswordInputLabelOptions,
	PasswordInputLabelProps,
	PasswordInputLabelRenderProps,
	PasswordInputRootCommonProps,
	PasswordInputRootOptions,
	PasswordInputRootProps,
	PasswordInputRootRenderProps,
	PasswordInputVisibilityTriggerCommonProps,
	PasswordInputVisibilityTriggerOptions,
	PasswordInputVisibilityTriggerProps,
	PasswordInputVisibilityTriggerRenderProps,
};
export {
	Description,
	ErrorMessage,
	Indicator,
	Input,
	Label,
	Root,
	VisibilityTrigger,
};

export const PasswordInput = Object.assign(Root, {
	Description,
	ErrorMessage,
	Indicator,
	Input,
	Label,
	VisibilityTrigger,
});

/**
 * API will most change
 */
export {
	type PasswordInputContextValue,
	usePasswordInputContext,
} from "./password-input-context.tsx";
