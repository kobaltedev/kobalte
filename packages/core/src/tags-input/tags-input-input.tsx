import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { merge, omit, type Ref, untrack } from "solid-js";
import {
	createFormControlField,
	FORM_CONTROL_FIELD_PROP_NAMES,
	type FormControlDataSet,
	useFormControlContext,
} from "../form-control/index.ts";
import { getElementDirection } from "../i18n/get-element-direction.ts";
import { useLocale } from "../i18n/index.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	findPreviousEnabledTagIndex,
	useTagsInputContext,
} from "./tags-input-context.tsx";

export interface TagsInputInputOptions {}

export interface TagsInputInputCommonProps<
	T extends HTMLElement = HTMLInputElement,
> {
	id: string;
	ref: Ref<T>;
	onInput: JSX.EventHandlerUnion<T, InputEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onPaste: JSX.EventHandlerUnion<T, ClipboardEvent>;
	onBlur: JSX.EventHandlerUnion<T, FocusEvent>;
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
}

export interface TagsInputInputRenderProps
	extends TagsInputInputCommonProps,
		FormControlDataSet {
	value: string;
	type: "text";
	disabled: boolean | undefined;
	required: boolean | undefined;
	readonly: boolean | undefined;
	"aria-invalid": "true" | undefined;
	"aria-required": "true" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-readonly": "true" | undefined;
}

export type TagsInputInputProps<
	T extends ValidComponent | HTMLElement = HTMLInputElement,
> = TagsInputInputOptions & Partial<TagsInputInputCommonProps<ElementOf<T>>>;

export function TagsInputInput<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, TagsInputInputProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useTagsInputContext();
	const { direction: localeDirection } = useLocale();

	const mergedProps = merge(
		{ id: context.generateId("input") },
		props as TagsInputInputProps,
	);

	const formControlFieldProps = omit(
		mergedProps,
		"ref",
		"onInput",
		"onKeyDown",
		"onPaste",
		"onBlur",
	);
	const others = omit(
		mergedProps,
		"ref",
		"onInput",
		"onKeyDown",
		"onPaste",
		"onBlur",
		...FORM_CONTROL_FIELD_PROP_NAMES,
	);

	const { fieldProps } = createFormControlField(formControlFieldProps);

	const isInteractive = () =>
		!formControlContext.isDisabled() && !formControlContext.isReadOnly();

	// The browser has already written the raw text to the DOM input. When the
	// text we keep is the same as the signal's previous value (e.g. both are
	// ""), the `value` binding sees no change and won't touch the DOM, so the
	// element is synced explicitly.
	const syncInputValue = (target: HTMLInputElement, text: string) => {
		context.setInputValue(text);
		target.value = text;
	};

	const joinRejected = (rejected: string[]) => {
		const delimiter = context.delimiter();
		return rejected.join(typeof delimiter === "string" ? delimiter : " ");
	};

	const onInput: JSX.EventHandlerUnion<HTMLInputElement, InputEvent> = (e) => {
		callHandler(e, mergedProps.onInput);

		if (!isInteractive()) {
			return;
		}

		const target = e.currentTarget;
		const text = target.value;

		// A paste we don't split (no `addOnPaste`) is accepted as plain text.
		if (e.inputType === "insertFromPaste") {
			context.setInputValue(text);
			return;
		}

		const segments = text.split(context.delimiter());

		if (segments.length === 1) {
			context.setInputValue(text);
			return;
		}

		// Every segment but the last one is complete: typing the delimiter
		// commits the tag before it. The last segment stays in the input.
		const remainder = segments.pop() ?? "";
		const rejected = context.addTags(segments);

		// A single rejected tag (the common "typed a delimiter" case) is kept in
		// the input so it can be fixed instead of silently discarded.
		syncInputValue(
			target,
			rejected.length > 0 ? joinRejected(rejected) + remainder : remainder,
		);
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLInputElement, KeyboardEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onKeyDown);

		if (!isInteractive() || e.isComposing) {
			return;
		}

		const target = e.currentTarget;
		const isRtl = getElementDirection(target, localeDirection()) === "rtl";
		const prevKey = isRtl ? "ArrowRight" : "ArrowLeft";

		switch (e.key) {
			case "Enter": {
				e.preventDefault();

				const text = context.inputValue();

				if (text !== "" && context.addTagValue(text)) {
					syncInputValue(target, "");
				}

				break;
			}
			case "Backspace": {
				if (
					context.inputValue() === "" &&
					target.selectionStart === 0 &&
					target.selectionEnd === 0 &&
					context.value().length > 0
				) {
					context.removeTagAt(context.value().length - 1);
				}

				break;
			}
			case prevKey: {
				if (target.selectionStart === 0 && target.selectionEnd === 0) {
					const prevIndex = findPreviousEnabledTagIndex(
						context.listState().collection(),
						context.value().length,
					);

					if (prevIndex !== undefined) {
						e.preventDefault();
						context.focusItemAt(prevIndex);
					}
				}

				break;
			}
		}
	};

	const onPaste: JSX.EventHandlerUnion<HTMLInputElement, ClipboardEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPaste);

		if (!isInteractive() || !context.addOnPaste()) {
			return;
		}

		e.preventDefault();

		const target = e.currentTarget;
		const pasted = e.clipboardData?.getData("text") ?? "";
		const current = target.value;
		const start = target.selectionStart ?? current.length;
		const end = target.selectionEnd ?? current.length;
		const text = current.slice(0, start) + pasted + current.slice(end);

		// Every pasted segment, including the last one, becomes a tag. Rejected
		// segments stay in the input so they can be fixed.
		const rejected = context.addTags(text.split(context.delimiter()));

		syncInputValue(target, joinRejected(rejected));
	};

	const onBlur: JSX.EventHandlerUnion<HTMLInputElement, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onBlur);

		if (!isInteractive()) {
			return;
		}

		const text = context.inputValue();

		if (text === "") {
			return;
		}

		if (context.blurBehavior() === "add") {
			if (context.addTagValue(text)) {
				syncInputValue(e.currentTarget, "");
			}
		} else if (context.blurBehavior() === "clear") {
			syncInputValue(e.currentTarget, "");
		}
	};

	return (
		<Polymorphic<TagsInputInputRenderProps>
			as="input"
			ref={[context.setInputRef, untrack(() => mergedProps.ref)]}
			id={fieldProps.id()}
			value={context.inputValue()}
			type="text"
			disabled={formControlContext.isDisabled()}
			// Constraint validation only sees this compose box, which is usually
			// empty, so it is only required while there are no tags at all.
			required={formControlContext.isRequired() && context.isEmpty()}
			readonly={formControlContext.isReadOnly()}
			aria-label={fieldProps.ariaLabel()}
			aria-labelledby={fieldProps.ariaLabelledBy()}
			aria-describedby={fieldProps.ariaDescribedBy()}
			aria-invalid={
				formControlContext.validationState() === "invalid" ? "true" : undefined
			}
			aria-required={formControlContext.isRequired() ? "true" : undefined}
			aria-disabled={formControlContext.isDisabled() ? "true" : undefined}
			aria-readonly={formControlContext.isReadOnly() ? "true" : undefined}
			onInput={onInput}
			onKeyDown={onKeyDown}
			onPaste={onPaste}
			onBlur={onBlur}
			{...formControlContext.dataset()}
			{...others}
		/>
	);
}
