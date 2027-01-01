/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/70e7caf1946c423bc9aa9cb0e50dbdbe953d239b/packages/@react-aria/radio/src/useRadio.ts
 */

import { callHandler, visuallyHiddenStyles } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createSignal,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";
import { useFormControlContext } from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useRadioGroupContext } from "./radio-group-context.tsx";
import {
	type RadioGroupItemDataSet,
	useRadioGroupItemContext,
} from "./radio-group-item-context.tsx";

export interface RadioGroupItemInputOptions {}

export interface RadioGroupItemInputCommonProps<
	T extends HTMLElement = HTMLInputElement,
> {
	id: string;
	ref: Ref<T>;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
	onChange: JSX.EventHandlerUnion<T, Event>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
	onBlur: JSX.EventHandlerUnion<T, FocusEvent>;
	"aria-label"?: string;
	style?: JSX.CSSProperties | string;
}

export interface RadioGroupItemInputRenderProps
	extends RadioGroupItemInputCommonProps,
		RadioGroupItemDataSet {
	type: "radio";
	name: string;
	value: string;
	checked: boolean;
	required: boolean | undefined;
	disabled: boolean | undefined;
	readonly: boolean | undefined;
}

export type RadioGroupItemInputProps<
	T extends ValidComponent | HTMLElement = HTMLInputElement,
> = RadioGroupItemInputOptions &
	Partial<RadioGroupItemInputCommonProps<ElementOf<T>>>;

/**
 * The native html input that is visually hidden in the radio button.
 */
export function RadioGroupItemInput<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, RadioGroupItemInputProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const radioGroupContext = useRadioGroupContext();
	const radioContext = useRadioGroupItemContext();

	const mergedProps = merge(
		{
			id: radioContext.generateId("input"),
		},
		props as RadioGroupItemInputProps & {
			onKeyDown?: JSX.EventHandlerUnion<HTMLInputElement, KeyboardEvent>;
		},
	);

	const others = omit(
		mergedProps,
		"ref",
		"style",
		"aria-labelledby",
		"aria-describedby",
		"onChange",
		"onFocus",
		"onBlur",
		"onKeyDown",
	);

	const ariaLabelledBy = () => {
		return (
			[
				mergedProps["aria-labelledby"],
				radioContext.labelId(),
				// If there is both an aria-label and aria-labelledby, add the input itself has an aria-labelledby
				mergedProps["aria-labelledby"] != null && others["aria-label"] != null
					? others.id
					: undefined,
			]
				.filter(Boolean)
				.join(" ") || undefined
		);
	};

	const ariaDescribedBy = () => {
		return (
			[
				mergedProps["aria-describedby"],
				radioContext.descriptionId(),
				radioGroupContext.ariaDescribedBy(),
			]
				.filter(Boolean)
				.join(" ") || undefined
		);
	};

	const [isInternalChangeEvent, setIsInternalChangeEvent] = createSignal(false);

	const onChange: JSX.EventHandlerUnion<HTMLInputElement, Event> = (e) => {
		callHandler(e, mergedProps.onChange);

		e.stopPropagation();

		if (!untrack(isInternalChangeEvent)) {
			radioGroupContext.setSelectedValue(radioContext.value());

			const target = e.target as HTMLInputElement;

			// Unlike in React, inputs `checked` state can be out of sync with our state.
			// for example a readonly `<input type="radio" />` is always "checkable".
			//
			// Also, even if an input is controlled (ex: `<input type="radio" checked={isChecked} />`,
			// clicking on the input will change its internal `checked` state.
			//
			// To prevent this, we need to force the input `checked` state to be in sync with our state.
			target.checked = untrack(() => radioContext.isSelected());
		}
		setIsInternalChangeEvent(false);
	};

	const onFocus: JSX.EventHandlerUnion<HTMLInputElement, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onFocus);
		radioContext.setIsFocused(true);
	};

	const onBlur: JSX.EventHandlerUnion<HTMLInputElement, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onBlur);
		radioContext.setIsFocused(false);
	};

	const onKeyDown: JSX.EventHandler<HTMLInputElement, KeyboardEvent> = (e) => {
		if (callHandler(e, mergedProps.onKeyDown)) return;
		radioGroupContext.onInputKeyDown(e);
	};

	createEffect(
		() => [radioContext.isSelected(), radioContext.value()] as const,
		([isSelected]) => {
			if (!isSelected) return;
			setIsInternalChangeEvent(true);

			const ref = untrack(() => radioContext.inputRef());
			ref?.dispatchEvent(
				new Event("input", { bubbles: true, cancelable: true }),
			);
			ref?.dispatchEvent(
				new Event("change", { bubbles: true, cancelable: true }),
			);
		},
		{ defer: true },
	);

	// Keep the `checked` content attribute (`defaultChecked`) in sync with the
	// selection, because a native form reset puts it back into the input.
	createEffect(
		() => [radioContext.inputRef(), radioContext.isSelected()] as const,
		([el, isSelected]) => {
			if (el) {
				el.defaultChecked = isSelected;
			}
		},
	);

	createEffect(radioContext.inputRef, (el) => {
		if (el) return radioGroupContext.registerInput(el);
	});

	createEffect(
		() => others.id,
		(id) => radioContext.registerInput(id!),
	);

	return (
		<Polymorphic<
			RadioGroupItemInputRenderProps & {
				onKeyDown?: JSX.EventHandlerUnion<HTMLInputElement, KeyboardEvent>;
			}
		>
			as="input"
			ref={[radioContext.setInputRef, untrack(() => mergedProps.ref)]}
			type="radio"
			name={formControlContext.name()}
			value={radioContext.value()}
			checked={radioContext.isSelected()}
			required={formControlContext.isRequired()}
			disabled={radioContext.isDisabled()}
			readonly={formControlContext.isReadOnly()}
			style={combineStyle(visuallyHiddenStyles, mergedProps.style)}
			aria-labelledby={ariaLabelledBy()}
			aria-describedby={ariaDescribedBy()}
			onChange={onChange}
			onFocus={onFocus}
			onBlur={onBlur}
			onKeyDown={
				radioGroupContext.isManual() ? onKeyDown : mergedProps.onKeyDown
			}
			{...radioContext.dataset()}
			{...others}
		/>
	);
}
