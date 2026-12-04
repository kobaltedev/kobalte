import {
	TAGS_INPUT_INTL_TRANSLATIONS,
	type TagsInputIntlTranslations,
} from "./tags-input.intl.ts";
import {
	TagsInputClearTrigger as ClearTrigger,
	type TagsInputClearTriggerCommonProps,
	type TagsInputClearTriggerOptions,
	type TagsInputClearTriggerProps,
	type TagsInputClearTriggerRenderProps,
} from "./tags-input-clear-trigger.tsx";
import {
	TagsInputControl as Control,
	type TagsInputControlCommonProps,
	type TagsInputControlOptions,
	type TagsInputControlProps,
	type TagsInputControlRenderProps,
} from "./tags-input-control.tsx";
import {
	TagsInputDescription as Description,
	type TagsInputDescriptionCommonProps,
	type TagsInputDescriptionOptions,
	type TagsInputDescriptionProps,
	type TagsInputDescriptionRenderProps,
} from "./tags-input-description.tsx";
import {
	TagsInputErrorMessage as ErrorMessage,
	type TagsInputErrorMessageCommonProps,
	type TagsInputErrorMessageOptions,
	type TagsInputErrorMessageProps,
	type TagsInputErrorMessageRenderProps,
} from "./tags-input-error-message.tsx";
import {
	TagsInputHiddenInput as HiddenInput,
	type TagsInputHiddenInputProps,
} from "./tags-input-hidden-input.tsx";
import {
	TagsInputInput as Input,
	type TagsInputInputCommonProps,
	type TagsInputInputOptions,
	type TagsInputInputProps,
	type TagsInputInputRenderProps,
} from "./tags-input-input.tsx";
import {
	TagsInputItem as Item,
	type TagsInputItemCommonProps,
	type TagsInputItemOptions,
	type TagsInputItemProps,
	type TagsInputItemRenderProps,
} from "./tags-input-item.tsx";
import {
	TagsInputItemDeleteTrigger as ItemDeleteTrigger,
	type TagsInputItemDeleteTriggerCommonProps,
	type TagsInputItemDeleteTriggerOptions,
	type TagsInputItemDeleteTriggerProps,
	type TagsInputItemDeleteTriggerRenderProps,
} from "./tags-input-item-delete-trigger.tsx";
import {
	TagsInputItemInput as ItemInput,
	type TagsInputItemInputCommonProps,
	type TagsInputItemInputOptions,
	type TagsInputItemInputProps,
	type TagsInputItemInputRenderProps,
} from "./tags-input-item-input.tsx";
import {
	TagsInputItemPreview as ItemPreview,
	type TagsInputItemPreviewCommonProps,
	type TagsInputItemPreviewOptions,
	type TagsInputItemPreviewProps,
	type TagsInputItemPreviewRenderProps,
} from "./tags-input-item-preview.tsx";
import {
	TagsInputItemText as ItemText,
	type TagsInputItemTextCommonProps,
	type TagsInputItemTextOptions,
	type TagsInputItemTextProps,
	type TagsInputItemTextRenderProps,
} from "./tags-input-item-text.tsx";
import {
	TagsInputLabel as Label,
	type TagsInputLabelCommonProps,
	type TagsInputLabelOptions,
	type TagsInputLabelProps,
	type TagsInputLabelRenderProps,
} from "./tags-input-label.tsx";
import {
	TagsInputRoot as Root,
	type TagsInputInvalidDetails,
	type TagsInputInvalidReason,
	type TagsInputRootCommonProps,
	type TagsInputRootOptions,
	type TagsInputRootProps,
	type TagsInputRootRenderProps,
	type TagsInputRootState,
	type TagsInputValidateDetails,
} from "./tags-input-root.tsx";

export type {
	TagsInputClearTriggerCommonProps,
	TagsInputClearTriggerOptions,
	TagsInputClearTriggerProps,
	TagsInputClearTriggerRenderProps,
	TagsInputControlCommonProps,
	TagsInputControlOptions,
	TagsInputControlProps,
	TagsInputControlRenderProps,
	TagsInputDescriptionCommonProps,
	TagsInputDescriptionOptions,
	TagsInputDescriptionProps,
	TagsInputDescriptionRenderProps,
	TagsInputErrorMessageCommonProps,
	TagsInputErrorMessageOptions,
	TagsInputErrorMessageProps,
	TagsInputErrorMessageRenderProps,
	TagsInputHiddenInputProps,
	TagsInputInputCommonProps,
	TagsInputInputOptions,
	TagsInputInputProps,
	TagsInputInputRenderProps,
	TagsInputIntlTranslations,
	TagsInputInvalidDetails,
	TagsInputInvalidReason,
	TagsInputItemCommonProps,
	TagsInputItemDeleteTriggerCommonProps,
	TagsInputItemDeleteTriggerOptions,
	TagsInputItemDeleteTriggerProps,
	TagsInputItemDeleteTriggerRenderProps,
	TagsInputItemInputCommonProps,
	TagsInputItemInputOptions,
	TagsInputItemInputProps,
	TagsInputItemInputRenderProps,
	TagsInputItemOptions,
	TagsInputItemPreviewCommonProps,
	TagsInputItemPreviewOptions,
	TagsInputItemPreviewProps,
	TagsInputItemPreviewRenderProps,
	TagsInputItemProps,
	TagsInputItemRenderProps,
	TagsInputItemTextCommonProps,
	TagsInputItemTextOptions,
	TagsInputItemTextProps,
	TagsInputItemTextRenderProps,
	TagsInputLabelCommonProps,
	TagsInputLabelOptions,
	TagsInputLabelProps,
	TagsInputLabelRenderProps,
	TagsInputRootCommonProps,
	TagsInputRootOptions,
	TagsInputRootProps,
	TagsInputRootRenderProps,
	TagsInputRootState,
	TagsInputValidateDetails,
};

export {
	ClearTrigger,
	Control,
	Description,
	ErrorMessage,
	HiddenInput,
	Input,
	Item,
	ItemDeleteTrigger,
	ItemInput,
	ItemPreview,
	ItemText,
	Label,
	Root,
	TAGS_INPUT_INTL_TRANSLATIONS,
};

export const TagsInput = Object.assign(Root, {
	ClearTrigger,
	Control,
	Description,
	ErrorMessage,
	HiddenInput,
	Input,
	Item,
	ItemDeleteTrigger,
	ItemInput,
	ItemPreview,
	ItemText,
	Label,
});

export {
	type TagsInputContextValue,
	useTagsInputContext,
} from "./tags-input-context.tsx";
export {
	type TagsInputItemContextValue,
	useTagsInputItemContext,
} from "./tags-input-item-context.tsx";
