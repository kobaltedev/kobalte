import { callHandler, composeEventHandlers } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createEffect, createMemo, omit, type Ref, untrack } from "solid-js";
import {
	createFormControlField,
	useFormControlContext,
} from "../form-control/index.ts";
import { announce, clearAnnouncer } from "../live-announcer/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	SPIN_BUTTON_INTL_TRANSLATIONS,
	type SpinButtonIntlTranslations,
} from "../spin-button/spin-button.intl.ts";
import { useNumberFieldContext } from "./number-field-context.tsx";

export interface NumberFieldInputOptions {
	/** The localized strings of the component. */
	translations?: SpinButtonIntlTranslations;
}

export interface NumberFieldInputCommonProps<
	T extends HTMLElement = HTMLInputElement,
> {
	id: string;
	style?: JSX.CSSProperties | string | false;
	ref: Ref<T>;
	onInput: JSX.EventHandlerUnion<T, InputEvent>;
	onChange: JSX.EventHandlerUnion<T, Event>;
	onWheel: JSX.EventHandlerUnion<T, WheelEvent>;
	onKeyDown?: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onKeyUp?: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onFocus?: JSX.EventHandlerUnion<T, FocusEvent>;
	onBlur?: JSX.EventHandlerUnion<T, FocusEvent>;
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
	inputMode?: string;
	autocomplete?: string;
	autocorrect?: string;
	spellcheck?: boolean;
}

export interface NumberFieldInputRenderProps
	extends NumberFieldInputCommonProps {
	type: "text";
	value: string;
	role: "spinbutton";
	required: boolean | undefined;
	disabled: boolean | undefined;
	readonly: boolean | undefined;
	"aria-valuenow": number | string | undefined;
	"aria-valuetext": string | undefined;
	"aria-valuemin": number | undefined;
	"aria-valuemax": number | undefined;
	"aria-required": "true" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-readonly": "true" | undefined;
	"aria-invalid": "true" | undefined;
}

export type NumberFieldInputProps<
	T extends ValidComponent | HTMLElement = HTMLInputElement,
> = NumberFieldInputOptions &
	Partial<NumberFieldInputCommonProps<ElementOf<T>>>;

const TOUCH_ACTION_NONE_STYLE: JSX.CSSProperties = { "touch-action": "none" };

export function NumberFieldInput<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, NumberFieldInputProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useNumberFieldContext();

	const mergedProps = mergeDefaults(
		{
			id: context.generateId("input"),
			inputMode: "decimal",
			autocomplete: "off",
			autocorrect: "off",
			spellcheck: false,
			translations: SPIN_BUTTON_INTL_TRANSLATIONS,
		},
		props as NumberFieldInputProps,
	);

	const formControlFieldProps = omit(
		mergedProps as typeof mergedProps & { as: ValidComponent },
		"ref",
		"onInput",
		"onChange",
		"onWheel",
		"onKeyDown",
		"onKeyUp",
		"onFocus",
		"onBlur",
		"as",
		"inputMode",
		"autocomplete",
		"autocorrect",
		"spellcheck",
		"translations",
	);
	const others = omit(
		mergedProps as typeof mergedProps & { as: ValidComponent },
		"ref",
		"style",
		"onInput",
		"onChange",
		"onWheel",
		"onKeyDown",
		"onKeyUp",
		"onFocus",
		"onBlur",
		"as",
		"id",
		"aria-label",
		"aria-labelledby",
		"aria-describedby",
		"translations",
	);

	const { fieldProps } = createFormControlField(formControlFieldProps);

	let isFocused = false;

	// Replace Unicode hyphen-minus with minus sign for VoiceOver; replace empty string with "Empty" for iOS VoiceOver.
	// Without a caller's `textValue`, a field without a number (no value, an
	// empty string or `NaN`) is announced as empty, not as "undefined" or "NaN".
	const textValue = createMemo(() => {
		const tv =
			context.textValue() ??
			(Number.isNaN(context.rawValue()) ? "" : `${context.value()}`);
		if (tv === "") {
			return mergedProps.translations?.empty;
		}
		return tv.replace("-", "−");
	});

	const onKeyDown: JSX.EventHandlerUnion<HTMLInputElement, KeyboardEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onKeyDown);

		if (
			e.ctrlKey ||
			e.metaKey ||
			e.shiftKey ||
			e.altKey ||
			formControlContext.isReadOnly()
		) {
			return;
		}

		switch (e.key) {
			case "PageUp":
				e.preventDefault();
				context.varyValue(context.largeStep());
				break;
			case "ArrowUp":
			case "Up":
				e.preventDefault();
				context.varyValue(context.step());
				break;
			case "PageDown":
				e.preventDefault();
				context.varyValue(-context.largeStep());
				break;
			case "ArrowDown":
			case "Down":
				e.preventDefault();
				context.varyValue(-context.step());
				break;
			case "Home":
				e.preventDefault();
				context.setValue(context.minValue());
				break;
			case "End":
				e.preventDefault();
				context.setValue(context.maxValue());
				break;
		}
	};

	// On key up, `change` has already been fired if the browser does so on Enter.
	const onKeyUp: JSX.EventHandlerUnion<HTMLInputElement, KeyboardEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onKeyUp);
		if (e.key === "Enter") context.commitTypedText();
	};

	const onFocus: JSX.EventHandlerUnion<HTMLInputElement, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onFocus);
		isFocused = true;
	};

	const onBlur: JSX.EventHandlerUnion<HTMLInputElement, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onBlur);
		isFocused = false;
		context.commitTypedText();
	};

	createEffect(
		() => textValue(),
		(tv) => {
			if (isFocused) {
				clearAnnouncer("assertive");
				announce(tv ?? "", "assertive");
			}
		},
		{ defer: true },
	);

	const asComponent: ValidComponent = untrack(
		() => (mergedProps as any).as || "input",
	);

	return (
		<Polymorphic<NumberFieldInputRenderProps>
			as={asComponent}
			role="spinbutton"
			type="text"
			id={fieldProps.id()}
			ref={[context.setInputRef, untrack(() => mergedProps.ref)]}
			value={context.displayValue()}
			required={formControlContext.isRequired()}
			disabled={formControlContext.isDisabled()}
			readonly={formControlContext.isReadOnly()}
			aria-valuenow={
				context.rawValue() != null && !Number.isNaN(context.rawValue())
					? context.rawValue()
					: undefined
			}
			aria-valuetext={textValue()}
			aria-valuemin={context.minValue()}
			aria-valuemax={context.maxValue()}
			aria-required={formControlContext.isRequired() ? "true" : undefined}
			aria-disabled={formControlContext.isDisabled() ? "true" : undefined}
			aria-readonly={formControlContext.isReadOnly() ? "true" : undefined}
			aria-invalid={
				formControlContext.validationState() === "invalid" ? "true" : undefined
			}
			aria-label={fieldProps.ariaLabel()}
			aria-labelledby={fieldProps.ariaLabelledBy()}
			aria-describedby={fieldProps.ariaDescribedBy()}
			style={combineStyle(
				TOUCH_ACTION_NONE_STYLE,
				(mergedProps as any).style || undefined,
			)}
			onKeyDown={onKeyDown}
			onKeyUp={onKeyUp}
			onFocus={onFocus}
			onBlur={onBlur}
			onChange={(e) => {
				callHandler(e, mergedProps.onChange);
				context.format();
			}}
			onWheel={(e) => {
				callHandler(e, mergedProps.onWheel);
				if (
					!context.changeOnWheel() ||
					formControlContext.isDisabled() ||
					formControlContext.isReadOnly() ||
					document.activeElement !== context.inputRef()
				)
					return;
				e.preventDefault();
				if (e.deltaY < 0) context.varyValue(context.step());
				else context.varyValue(-context.step());
			}}
			onInput={composeEventHandlers([mergedProps.onInput, context.onInput])}
			{...formControlContext.dataset()}
			{...others}
		/>
	);
}
