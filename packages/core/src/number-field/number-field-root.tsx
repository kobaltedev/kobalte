import { NumberFormatter, NumberParser } from "@internationalized/number";
import {
	getPrecision,
	snapValueToStep,
	type ValidationState,
} from "@kobalte/utils";
import { createControllableSignal } from "@solid-primitives/controlled-signal";
import { createFormResetListener } from "@solid-primitives/form";
import { access } from "@solid-primitives/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	omit,
	type Ref,
	untrack,
} from "solid-js";
import {
	createFormControl,
	FORM_CONTROL_PROP_NAMES,
	FormControlContext,
	type FormControlDataSet,
} from "../form-control/index.ts";
import { useLocale } from "../i18n/i18n-provider.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import type { SpinButtonRootOptions } from "../spin-button/index.tsx";
import {
	NumberFieldContext,
	type NumberFieldContextValue,
} from "./number-field-context.tsx";

export interface NumberFieldRootOptions
	extends Pick<SpinButtonRootOptions, "textValue" | "translations"> {
	/** The controlled value of the number field. */
	value?: string | number;

	/**
	 * The default value when initially rendered.
	 * Useful when you do not need to control the value.
	 */
	defaultValue?: string | number;

	/**
	 * Event handler called when the value of the number field changes.
	 * Hands back the formatted string when `format` is `true`, and the raw
	 * number when it is `false`, so that a controlled round-trip
	 * (`value={count()}` paired with `onChange={setCount}`) keeps the type it
	 * was given. An empty field is reported as an empty string.
	 */
	onChange?: (value: string | number) => void;

	/** The controlled raw value of the number field. */
	rawValue?: number;

	/**
	 * Event handler called when the raw value of the number field changes.
	 * `NaN` is reported when the field is empty.
	 */
	onRawValueChange?: (value: number) => void;

	/** The smallest value allowed, defaults to `Number.MIN_SAFE_INTEGER`. */
	minValue?: number;

	/** The largest value allowed, defaults to `Number.MAX_SAFE_INTEGER`. */
	maxValue?: number;

	/** Increment/Decrement step (Arrow). */
	step?: number;

	/** Increment/Decrement step (Page Up/Down), defaults `10 * step`. */
	largeStep?: number;

	/** Whether to increment/decrement on wheel. */
	changeOnWheel?: boolean;

	/** Whether to format the input value. */
	format?: boolean;

	/** Options for formatting input value. */
	formatOptions?: Intl.NumberFormatOptions;

	/** Allowed input characters, defaults to valid format characters. */
	allowedInput?: RegExp;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * The name of the text field, used when submitting an HTML form.
	 * See [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname).
	 */
	name?: string;

	/** Whether the text field should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must fill the text field before the owning form can be submitted. */
	required?: boolean;

	/** Whether the text field is disabled. */
	disabled?: boolean;

	/** Whether the text field is read only. */
	readOnly?: boolean;
}

export interface NumberFieldRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
}

export interface NumberFieldRootRenderProps
	extends NumberFieldRootCommonProps,
		FormControlDataSet {
	role: "group";
}

export type NumberFieldRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = NumberFieldRootOptions & Partial<NumberFieldRootCommonProps<ElementOf<T>>>;

/**
 * A text input that allow users to input custom text entries with a keyboard.
 */
export function NumberFieldRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, NumberFieldRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultId = `NumberField-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{
			id: defaultId,
			format: true,
			minValue: Number.MIN_SAFE_INTEGER,
			maxValue: Number.MAX_SAFE_INTEGER,
			step: 1,
			changeOnWheel: true,
		},
		props as NumberFieldRootProps,
	);

	const formControlProps = omit(
		mergedProps,
		"ref",
		"value",
		"defaultValue",
		"onChange",
		"rawValue",
		"onRawValueChange",
		"translations",
		"format",
		"formatOptions",
		"textValue",
		"minValue",
		"maxValue",
		"step",
		"largeStep",
		"changeOnWheel",
		"allowedInput",
	) as unknown as typeof mergedProps;
	const others = omit(
		mergedProps,
		"ref",
		"value",
		"defaultValue",
		"onChange",
		"rawValue",
		"onRawValueChange",
		"translations",
		"format",
		"formatOptions",
		"textValue",
		"minValue",
		"maxValue",
		"step",
		"largeStep",
		"changeOnWheel",
		"allowedInput",
		...FORM_CONTROL_PROP_NAMES,
	);

	const { locale } = useLocale();

	const numberParser = createMemo(() => {
		return new NumberParser(locale(), mergedProps.formatOptions);
	});

	const numberFormatter = createMemo(() => {
		return new NumberFormatter(locale(), mergedProps.formatOptions);
	});

	const formatNumber = (number: number) =>
		mergedProps.format ? numberFormatter().format(number) : number.toString();

	// A bound of `0` clamps too: only a missing bound is skipped.
	const clampRawValue = (rawValue: number) => {
		const min = mergedProps.minValue;
		const max = mergedProps.maxValue;
		let clamped = rawValue;
		if (min != null) clamped = Math.max(clamped, min);
		if (max != null) clamped = Math.min(clamped, max);
		return clamped;
	};

	const parseRawValue = (value: string | number | undefined) => {
		// An empty field is a state of its own: `Number("")` would report a zero,
		// which is below `minValue` and indistinguishable from a real one.
		if (value === undefined || (typeof value === "string" && value === "")) {
			return Number.NaN;
		}

		return mergedProps.format && typeof value !== "number"
			? numberParser().parse(value)
			: Number(value);
	};

	// The start of a number that `Number()` can't read yet: "-", "." or "-.".
	const isPartialNumber = (value: string) =>
		/^-?\.?$/.test(value) &&
		(!value.startsWith("-") || mergedProps.minValue! < 0);

	const isValidPartialValue = (value: string | number | undefined) =>
		mergedProps.format && typeof value !== "number"
			? numberParser().isValidPartialNumber(
					value ?? "",
					mergedProps.minValue,
					mergedProps.maxValue,
				)
			: !Number.isNaN(Number(value)) || isPartialNumber(String(value));

	const [value, writeValue] = createControllableSignal({
		value: () => mergedProps.value,
		defaultValue: () => mergedProps.defaultValue ?? mergedProps.rawValue,
		onChange: (value) => {
			// Only a formatted value is reported as a string: an unformatted
			// field hands back the number, so feeding the result back into
			// `value` keeps the type the consumer gave it.
			mergedProps.onChange?.(
				typeof value === "number" && mergedProps.format
					? formatNumber(value)
					: value,
			);
		},
	});

	// The parsed numeric value and the text the input shows.
	const rawValue = createMemo(() => parseRawValue(value()));
	const displayText = (raw: number) =>
		Number.isNaN(raw) ? "" : formatNumber(raw);
	const displayValue = createMemo(() => displayText(rawValue()));

	function isAllowedInput(char: string): boolean {
		if (mergedProps.allowedInput !== undefined)
			return mergedProps.allowedInput.test(char);
		return true;
	}

	// The text the user is typing. Formatting it on every key would drop the
	// parts that don't change the number yet ("-", "1.", "1.0"), so it is shown
	// as typed until the input is committed or the value changes to another one.
	const [typedText, setTypedText] = createSignal<string | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const shownText = createMemo(() => {
		const typed = typedText();
		const current = value();
		const isCurrent =
			typed !== undefined &&
			(current === typed ||
				// A controlled value can come back as the number that was typed.
				(current !== undefined &&
					current !== "" &&
					Object.is(parseRawValue(typed), rawValue())));

		return isCurrent ? typed : displayValue();
	});

	// Every write but typing replaces the typed text.
	function setValue(next: string | number) {
		setTypedText(undefined);
		writeValue(next);
	}

	const { formControlContext } = createFormControl(formControlProps);

	const [inputRef, setInputRef] = createSignal<HTMLInputElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [hiddenInputRef, setHiddenInputRef] = createSignal<
		HTMLInputElement | undefined
	>(undefined, { ownedWrite: true });

	// Native reset restores defaultValue after dispatching the reset event,
	// even when the value signal hasn't changed and neither binding re-runs.
	const getInputValues = (next: string | number | undefined) => {
		const raw = parseRawValue(next);
		return {
			input: inputRef(),
			hidden: hiddenInputRef(),
			text: displayText(raw),
			raw: Number.isNaN(raw) ? "" : String(raw),
		};
	};
	// Either part can be rendered `as` another element, so only write
	// `defaultValue` where the element has one.
	const syncDefaultValue = (el: HTMLElement | undefined, next: string) => {
		if (el && "defaultValue" in el && el.defaultValue !== next) {
			el.defaultValue = next;
		}
	};
	const syncResetValues = ({
		input,
		hidden,
		text,
		raw,
	}: ReturnType<typeof getInputValues>) => {
		syncDefaultValue(input, text);
		syncDefaultValue(hidden, raw);
	};

	createFormResetListener(ref, () => {
		const next = mergedProps.defaultValue ?? "";
		// form.reset() can restore the controls before Solid flushes the edit.
		if (mergedProps.value === undefined) syncResetValues(getInputValues(next));
		setValue(next);
	});

	// Bumped by every input event so the normalization below also runs when the
	// change was rejected, in which case the value signal never changes.
	const [inputEventCount, setInputEventCount] = createSignal(0, {
		ownedWrite: true,
	});

	let caretPosition: number | null | undefined;
	// Whether the input was written to after the last key, e.g. to take back a
	// rejected one. WebKit doesn't fire `change` for the typed text after that.
	let isInputRewritten = false;

	const onInput: JSX.EventHandlerUnion<HTMLInputElement, InputEvent> = (e) => {
		if (formControlContext.isReadOnly() || formControlContext.isDisabled()) {
			return;
		}

		const target = e.target as HTMLInputElement;
		// cache the cursor position in case we need to update the input's value.
		let cursorPosition = target.selectionStart;

		if (isValidPartialValue(target.value)) {
			if (e.inputType !== "insertText" || isAllowedInput(e.data || "")) {
				setTypedText(target.value);
				writeValue(target.value);
			}
		} else {
			if (e.inputType === "deleteContentBackward") {
				if (cursorPosition !== null) cursorPosition += 1;
			}
		}

		caretPosition = cursorPosition;
		isInputRewritten = false;
		setInputEventCount((count) => count + 1);
	};

	// Unlike in React, inputs `value` can be out of sync with our value state.
	// even if an input is controlled (ex: `<input value="foo" />`,
	// typing on the input will change its internal `value`.
	//
	// To prevent this, we need to force the input `value` to be in sync with the text field value state.
	// This has to happen once the batch has been flushed: reading `value()` in
	// the input handler returns the value from before the write, which would put
	// the previous text back for the rest of the task.
	createEffect(
		() => {
			const raw = rawValue();
			return {
				input: inputRef(),
				hidden: hiddenInputRef(),
				text: displayValue(),
				raw: Number.isNaN(raw) ? "" : String(raw),
				inputEventCount: inputEventCount(),
			};
		},
		(values) => {
			// A reset button can also flush a parent's value or format change
			// before native reset, so keep the defaults in sync with the result.
			syncResetValues(values);
			const { input } = values;
			// Typed text that is dropped without a new value is replaced by the
			// `value` binding of the input.
			const text = untrack(shownText);
			if (!input || input.value === text) return;

			input.value = text;
			isInputRewritten = true;

			if (typeof input.selectionStart === "number") {
				const position = Math.min(caretPosition ?? text.length, text.length);
				input.setSelectionRange?.(position, position);
			}
		},
	);

	const context: NumberFieldContextValue = {
		value,
		setValue,
		rawValue,
		generateId: (suffix: string) =>
			`${untrack(() => access(formControlProps.id))}-${suffix}`,
		formatNumber,
		displayValue: shownText,
		format: (nextRawValue?: number) => {
			setTypedText(undefined);
			isInputRewritten = false;
			if (!mergedProps.format) return;
			// A caller that just wrote the value passes it: the write is not
			// visible to `context.rawValue()` until the next flush.
			let rawValue = nextRawValue ?? context.rawValue();

			if (Number.isNaN(rawValue)) {
				if (hiddenInputRef()) hiddenInputRef()!.value = "";
				return;
			}

			rawValue = clampRawValue(rawValue);

			const formattedValue = context.formatNumber(rawValue);

			// biome-ignore lint/suspicious/noDoubleEquals: loose comparison
			if (value() != formattedValue) setValue(formattedValue);
			if (inputRef()) inputRef()!.value = formattedValue;

			if (hiddenInputRef()) hiddenInputRef()!.value = String(rawValue);
		},
		commitTypedText: () => {
			const typed = typedText();
			if (typed === undefined) return;
			// The value has changed to another one since.
			if (shownText() !== typed) setTypedText(undefined);
			else if (isInputRewritten) context.format();
		},
		onInput,
		textValue: () => mergedProps.textValue,
		minValue: () => mergedProps.minValue!,
		maxValue: () => mergedProps.maxValue!,
		step: () => mergedProps.step!,
		largeStep: () => mergedProps.largeStep ?? mergedProps.step! * 10,
		changeOnWheel: () => mergedProps.changeOnWheel!,
		translations: () => mergedProps.translations,
		inputRef,
		setInputRef,
		hiddenInputRef,
		setHiddenInputRef,
		varyValue: (offset) => {
			if (formControlContext.isReadOnly() || formControlContext.isDisabled())
				return;
			let rawValue = context.rawValue() ?? 0;
			if (Number.isNaN(rawValue)) rawValue = 0;

			let newValue = rawValue;

			const operation = offset > 0 ? "+" : "-";
			const localStep = Math.abs(offset);
			// If there was no min or max provided, don't use our default values
			// use NaN instead to help with the calculation which will use 0
			// instead for a NaN value
			const min =
				props.minValue === undefined ? Number.NaN : context.minValue();
			const max =
				props.maxValue === undefined ? Number.NaN : context.maxValue();

			// Try to snap the value to the nearest step
			newValue = snapValueToStep(rawValue, min, max, localStep);

			// If the value didn't change in the direction we wanted to,
			// then add the step and snap that value
			if (
				!(
					(operation === "+" && newValue > rawValue) ||
					(operation === "-" && newValue < rawValue)
				)
			) {
				newValue = snapValueToStep(
					handleDecimalOperation(operation, rawValue, localStep),
					min,
					max,
					localStep,
				);
			}

			context.setValue(newValue);
		},
	};

	// Follows a controlled `rawValue`. The clamped, formatted text is derived in
	// the compute half so the format, bounds and formatter are tracked there;
	// the apply half only writes it. The input and the hidden input already
	// follow `value()`, so no DOM writes are needed here.
	let lastRawValue = untrack(() => mergedProps.rawValue);
	createEffect(
		() => {
			const rawValue = mergedProps.rawValue;
			if (rawValue === undefined) return { rawValue, next: "" };
			if (Number.isNaN(rawValue)) return { rawValue, next: "" };
			if (!mergedProps.format) return { rawValue, next: rawValue };
			return { rawValue, next: formatNumber(clampRawValue(rawValue)) };
		},
		({ rawValue, next }) => {
			// The compute also re-runs when the format, bounds or locale change;
			// only a new `rawValue` is applied, as before.
			if (Object.is(rawValue, lastRawValue)) return;
			lastRawValue = rawValue;
			// An empty field is `NaN` too, and so is one where only "-" is typed.
			if (Object.is(rawValue, untrack(context.rawValue))) return;
			setValue(next);
		},
		{ defer: true },
	);

	// Reported from an effect, not from the render body: the consumer's
	// callback is owned by `<NumberField>`'s scope there, and writing state
	// from it throws `REACTIVE_WRITE_IN_OWNED_SCOPE` and halts reactivity.
	createEffect(
		() => (value() === undefined ? undefined : rawValue()),
		(raw) => {
			if (raw === undefined) return;
			untrack(() => mergedProps.onRawValueChange)?.(raw);
		},
	);

	return (
		<FormControlContext value={formControlContext}>
			<NumberFieldContext value={context}>
				<Polymorphic<NumberFieldRootRenderProps>
					as="div"
					ref={[setRef, untrack(() => mergedProps.ref)]}
					role="group"
					id={access(formControlProps.id)}
					{...formControlContext.dataset()}
					{...others}
				/>
			</NumberFieldContext>
		</FormControlContext>
	);
}

function handleDecimalOperation(
	operator: "-" | "+",
	value1: number,
	value2: number,
): number {
	let result = operator === "+" ? value1 + value2 : value1 - value2;
	if (
		Number.isFinite(value1) &&
		Number.isFinite(value2) &&
		(value2 % 1 !== 0 || value1 % 1 !== 0)
	) {
		const offsetPrecision = getPrecision(value2);
		const valuePrecision = getPrecision(value1);

		const multiplier = 10 ** Math.max(offsetPrecision, valuePrecision);

		const multipliedOffset = Math.round(value2 * multiplier);
		const multipliedValue = Math.round(value1 * multiplier);

		const next =
			operator === "+"
				? multipliedValue + multipliedOffset
				: multipliedValue - multipliedOffset;

		// Undo multiplier to get the new value
		result = next / multiplier;
	}

	return result;
}
