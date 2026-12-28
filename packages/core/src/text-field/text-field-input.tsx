/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/0af91c08c745f4bb35b6ad4932ca17a0d85dd02c/packages/@react-aria/textfield/src/useTextField.ts
 */

import { composeEventHandlers } from "@kobalte/utils";
import { isDev, type JSX, type ValidComponent } from "@solidjs/web";
import { createEffect, merge, omit, type Ref, untrack } from "solid-js";

import {
	createFormControlField,
	FORM_CONTROL_FIELD_PROP_NAMES,
	type FormControlDataSet,
	useFormControlContext,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useTextFieldContext } from "./text-field-context.tsx";

export interface TextFieldInputOptions {}

export interface TextFieldInputCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	onInput: JSX.EventHandlerUnion<T, InputEvent>;
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
}

export interface TextFieldInputRenderProps
	extends TextFieldInputCommonProps,
		FormControlDataSet {
	name: string;
	value: string | undefined;
	required: boolean | undefined;
	disabled: boolean | undefined;
	readonly: boolean | undefined;
	"aria-invalid": "true" | undefined;
	"aria-errormessage": string | undefined;
	"aria-required": "true" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-readonly": "true" | undefined;
}

export type TextFieldInputProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TextFieldInputOptions & Partial<TextFieldInputCommonProps<ElementOf<T>>>;

export function TextFieldInput<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, TextFieldInputProps<T>>,
) {
	return <TextFieldInputBase type="text" {...(props as TextFieldInputProps)} />;
}

export function TextFieldInputBase<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, TextFieldInputProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useTextFieldContext();

	const defaultId = untrack(() => context.generateId("input"));

	const mergedProps = merge(
		{
			id: defaultId,
		},
		props as TextFieldInputProps,
	);

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const formControlFieldProps = merge(omit(mergedProps, "onInput"), {
		id: () => mergedProps.id ?? defaultId,
	});
	const others = omit(
		mergedProps,
		"ref",
		"onInput",
		...FORM_CONTROL_FIELD_PROP_NAMES,
	);

	const { fieldProps } = createFormControlField(formControlFieldProps);

	if (isDev) {
		// The root keeps the element's value in sync with its own state, so a
		// `value` or `defaultValue` given to the input part is overwritten. Track
		// both so a value that arrives after mount (e.g. from a form library)
		// warns too, but only once per input.
		let warned = false;
		createEffect(
			() => {
				const p = props as { value?: unknown; defaultValue?: unknown };
				return p.value !== undefined || p.defaultValue !== undefined;
			},
			(hasValue) => {
				if (!hasValue || warned) return;
				warned = true;
				console.warn(
					"[kobalte]: `value` and `defaultValue` passed to the input part of a text field (`TextField.Input`, `TextField.TextArea`, `PasswordInput.Input`, `ColorField.Input`) are overwritten by the root. Set them on the root component (`TextField`, `PasswordInput` or `ColorField`) instead.",
				);
			},
		);
	}

	return (
		<Polymorphic<TextFieldInputRenderProps>
			as="input"
			id={fieldProps.id()}
			ref={[context.setInputRef, untrack(() => mergedProps.ref)]}
			name={formControlContext.name()}
			value={context.value() ?? ""}
			required={formControlContext.isRequired()}
			disabled={formControlContext.isDisabled()}
			readonly={formControlContext.isReadOnly()}
			aria-label={fieldProps.ariaLabel()}
			aria-labelledby={fieldProps.ariaLabelledBy()}
			aria-describedby={fieldProps.ariaDescribedBy()}
			aria-errormessage={formControlContext.errorMessageId()}
			aria-invalid={
				formControlContext.validationState() === "invalid" ? "true" : undefined
			}
			aria-required={formControlContext.isRequired() ? "true" : undefined}
			aria-disabled={formControlContext.isDisabled() ? "true" : undefined}
			aria-readonly={formControlContext.isReadOnly() ? "true" : undefined}
			onInput={composeEventHandlers([
				mergedProps.onInput,
				context.onInput as JSX.EventHandlerUnion<HTMLElement, InputEvent>,
			])}
			{...formControlContext.dataset()}
			{...others}
		/>
	);
}
