import {
	CLIPBOARD_INTL_TRANSLATIONS,
	type ClipboardIntlTranslations,
} from "./clipboard.intl.ts";
import {
	type ClipboardIndicatorCommonProps,
	type ClipboardIndicatorOptions,
	type ClipboardIndicatorProps,
	type ClipboardIndicatorRenderProps,
	ClipboardIndicator as Indicator,
} from "./clipboard-indicator.tsx";
import {
	type ClipboardRootCommonProps,
	type ClipboardRootOptions,
	type ClipboardRootProps,
	type ClipboardRootRenderProps,
	ClipboardRoot as Root,
} from "./clipboard-root.tsx";
import {
	type ClipboardTriggerCommonProps,
	type ClipboardTriggerOptions,
	type ClipboardTriggerProps,
	type ClipboardTriggerRenderProps,
	ClipboardTrigger as Trigger,
} from "./clipboard-trigger.tsx";
import {
	type ClipboardValueTextCommonProps,
	type ClipboardValueTextOptions,
	type ClipboardValueTextProps,
	type ClipboardValueTextRenderProps,
	ClipboardValueText as ValueText,
} from "./clipboard-value-text.tsx";

export type {
	ClipboardIndicatorCommonProps,
	ClipboardIndicatorOptions,
	ClipboardIndicatorProps,
	ClipboardIndicatorRenderProps,
	ClipboardIntlTranslations,
	ClipboardRootCommonProps,
	ClipboardRootOptions,
	ClipboardRootProps,
	ClipboardRootRenderProps,
	ClipboardTriggerCommonProps,
	ClipboardTriggerOptions,
	ClipboardTriggerProps,
	ClipboardTriggerRenderProps,
	ClipboardValueTextCommonProps,
	ClipboardValueTextOptions,
	ClipboardValueTextProps,
	ClipboardValueTextRenderProps,
};

export { CLIPBOARD_INTL_TRANSLATIONS, Indicator, Root, Trigger, ValueText };

export const Clipboard = Object.assign(Root, {
	Indicator,
	Trigger,
	ValueText,
});

export {
	type ClipboardContextValue,
	useClipboardContext,
} from "./clipboard-context.tsx";
