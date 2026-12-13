/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/70e7caf1946c423bc9aa9cb0e50dbdbe953d239b/packages/@react-aria/radio/src/useCheckbox.ts
 * https://github.com/adobe/react-spectrum/blob/3155e4db7eba07cf06525747ce0adb54c1e2a086/packages/@react-aria/toggle/src/useToggle.ts
 */

import { callHandler, visuallyHiddenStyles } from "@kobalte/utils";
import { createFormResetListener } from "@solid-primitives/form";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createSignal,
	flush,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import {
	createFormControlField,
	type FormControlDataSet,
	useFormControlContext,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	type CheckboxDataSet,
	useCheckboxContext,
} from "./checkbox-context.tsx";

export interface CheckboxInputOptions {}

export interface CheckboxInputCommonProps<
	T extends HTMLElement = HTMLInputElement,
> {
	id: string;
	ref: Ref<T>;
	style: JSX.CSSProperties | string;
	onChange: JSX.EventHandlerUnion<T, InputEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
	onBlur: JSX.EventHandlerUnion<T, FocusEvent>;
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
}

export interface CheckboxInputRenderProps
	extends CheckboxInputCommonProps,
		FormControlDataSet,
		CheckboxDataSet {
	type: "checkbox";
	name: string | undefined;
	value: string;
	checked: boolean;
	required: boolean | undefined;
	disabled: boolean | undefined;
	readonly: boolean | undefined;
	"aria-invalid": "true" | undefined;
	"aria-required": "true" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-readonly": "true" | undefined;
}

export type CheckboxInputProps<
	T extends ValidComponent | HTMLElement = HTMLInputElement,
> = CheckboxInputOptions & Partial<CheckboxInputCommonProps<ElementOf<T>>>;

/**
 * The native html input that is visually hidden in the checkbox.
 */
export function CheckboxInput<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, CheckboxInputProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLInputElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const formControlContext = useFormControlContext();
	const context = useCheckboxContext();

	const mergedProps = merge(
		{
			id: context.generateId("input"),
		},
		props as CheckboxInputProps,
	);

	const formControlFieldProps = omit(
		mergedProps,
		"ref",
		"style",
		"onChange",
		"onFocus",
		"onBlur",
	);
	const others = omit(
		mergedProps,
		"ref",
		"style",
		"onChange",
		"onFocus",
		"onBlur",
		"id",
		"aria-label",
		"aria-labelledby",
		"aria-describedby",
	);

	const { fieldProps } = createFormControlField(formControlFieldProps);

	const [isInternalChangeEvent, setIsInternalChangeEvent] = createSignal(false);

	const onChange: JSX.EventHandlerUnion<HTMLInputElement, InputEvent> = (e) => {
		callHandler(e, mergedProps.onChange);

		e.stopPropagation();

		if (!untrack(isInternalChangeEvent)) {
			const target = e.target as HTMLInputElement;

			context.setIsChecked(target.checked);

			// Unlike in React, inputs `checked` state can be out of sync with our toggle state.
			// for example a readonly `<input type="checkbox" />` is always "checkable".
			//
			// Also, even if an input is controlled (ex: `<input type="checkbox" checked={isChecked} />`,
			// clicking on the input will change its internal `checked` state.
			//
			// To prevent this, we need to force the input `checked` state to be in sync with the toggle state.
			target.checked = untrack(() => context.checked());
		}
		setIsInternalChangeEvent(false);
	};

	const onFocus: JSX.EventHandlerUnion<HTMLInputElement, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onFocus);
		context.setIsFocused(true);
	};

	const onBlur: JSX.EventHandlerUnion<HTMLInputElement, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onBlur);
		context.setIsFocused(false);
	};

	createEffect(
		() => [context.checked(), context.value()],
		() => {
			setIsInternalChangeEvent(true);

			untrack(ref)?.dispatchEvent(
				new Event("input", { bubbles: true, cancelable: true }),
			);
			untrack(ref)?.dispatchEvent(
				new Event("change", { bubbles: true, cancelable: true }),
			);
		},
		{ defer: true },
	);

	// The `reset` event fires before the browser resets the form controls, which
	// sets every input's `checked` to its `defaultChecked` (always false, since
	// `checked` is set as a property). An input whose state the reset does not
	// change is never re-rendered, so sync it once the native reset is done.
	createFormResetListener(ref, () => {
		queueMicrotask(() => {
			flush();
			const el = untrack(ref);
			if (el) {
				el.checked = untrack(() => context.checked());
			}
		});
	});

	// indeterminate is a property, but it can only be set via javascript
	// https://css-tricks.com/indeterminate-checkboxes/
	// Unlike in React, inputs `indeterminate` state can be out of sync with our.
	// Clicking on the input will change its internal `indeterminate` state.
	// To prevent this, we need to force the input `indeterminate` state to be in sync with our.
	createEffect(
		() => [ref(), context.indeterminate(), context.checked()] as const,
		([elRef, indeterminate]) => {
			if (elRef) {
				elRef.indeterminate = indeterminate;
			}
		},
	);

	return (
		<Polymorphic<CheckboxInputRenderProps>
			as="input"
			ref={[
				(el: HTMLInputElement) => {
					context.setInputRef(el);
					setRef(el);
				},
				untrack(() => mergedProps.ref),
			]}
			type="checkbox"
			id={fieldProps.id()}
			// A "select all" checkbox is not submitted with the form.
			name={context.isParent() ? undefined : formControlContext.name()}
			value={context.value()}
			checked={context.checked()}
			required={formControlContext.isRequired()}
			disabled={formControlContext.isDisabled()}
			readonly={formControlContext.isReadOnly()}
			style={combineStyle(visuallyHiddenStyles, mergedProps.style)}
			aria-label={fieldProps.ariaLabel()}
			aria-labelledby={fieldProps.ariaLabelledBy()}
			aria-describedby={fieldProps.ariaDescribedBy()}
			aria-invalid={
				formControlContext.validationState() === "invalid" ? "true" : undefined
			}
			aria-required={formControlContext.isRequired() ? "true" : undefined}
			aria-disabled={formControlContext.isDisabled() ? "true" : undefined}
			aria-readonly={formControlContext.isReadOnly() ? "true" : undefined}
			onChange={onChange}
			onFocus={onFocus}
			onBlur={onBlur}
			{...formControlContext.dataset()}
			{...context.dataset()}
			{...others}
		/>
	);
}
