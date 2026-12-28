/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/5c1920e50d4b2b80c826ca91aff55c97350bf9f9/packages/@react-aria/select/src/useSelect.ts
 * https://github.com/adobe/react-spectrum/blob/5c1920e50d4b2b80c826ca91aff55c97350bf9f9/packages/@react-aria/menu/src/useMenuTrigger.ts
 */

import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createEffect,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import {
	ButtonRoot,
	type ButtonRootCommonProps,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import {
	createFormControlField,
	type FormControlDataSet,
	useFormControlContext,
} from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { createTypeSelect } from "../selection/index.ts";
import { type SelectDataSet, useSelectContext } from "./select-context.tsx";

export interface SelectTriggerOptions {}

export interface SelectTriggerCommonProps<T extends HTMLElement = HTMLElement>
	extends ButtonRootCommonProps<T> {
	id: string;
	ref: Ref<T>;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
	onBlur: JSX.EventHandlerUnion<T, FocusEvent>;
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
}

export interface SelectTriggerRenderProps
	extends SelectTriggerCommonProps,
		SelectDataSet,
		FormControlDataSet,
		ButtonRootRenderProps {
	"aria-haspopup": "listbox";
	"aria-expanded": "true" | "false";
	"aria-controls": string | undefined;
}

export type SelectTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = SelectTriggerOptions & Partial<SelectTriggerCommonProps<ElementOf<T>>>;

const NESTED_INTERACTIVE_SELECTOR =
	"button, input, select, textarea, a[href], [role='button'], [role='link'], [contenteditable]:not([contenteditable='false'])";

/**
 * Whether a keyboard event comes from a native interactive element nested in
 * the trigger (not the trigger itself), whose own key handling must win.
 */
function isFromNestedInteractive(
	e: KeyboardEvent & { currentTarget: Element },
) {
	const target = e.target;
	if (!(target instanceof Element) || target === e.currentTarget) {
		return false;
	}

	const interactive = target.closest(NESTED_INTERACTIVE_SELECTOR);

	return (
		interactive != null &&
		interactive !== e.currentTarget &&
		e.currentTarget.contains(interactive)
	);
}

export function SelectTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, SelectTriggerProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useSelectContext();

	const mergedProps = merge(
		{
			id: context.generateId("trigger"),
		},
		props as SelectTriggerProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"disabled",
		"onPointerDown",
		"onClick",
		"onKeyDown",
		"onFocus",
		"onBlur",
		"id",
		"aria-label",
		"aria-labelledby",
		"aria-describedby",
	);

	const selectionManager = () => context.listState().selectionManager();
	const keyboardDelegate = () => context.keyboardDelegate();

	const isDisabled = () => mergedProps.disabled || context.isDisabled();
	const isReadOnly = () => formControlContext.isReadOnly();

	const { fieldProps } = createFormControlField(mergedProps);

	// Typeahead on the closed trigger, matching native <select> and React Aria:
	// a match replaces the selection (never toggles it off), and a search starts
	// from the selected option so a repeated letter cycles. Multi-select has no
	// closed-trigger typeahead.
	const { typeSelectHandlers } = createTypeSelect({
		isDisabled: () => context.disallowTypeAhead() || context.isMultiple(),
		keyboardDelegate: keyboardDelegate,
		selectionManager: selectionManager,
		searchFromKey: () => selectionManager().firstSelectedKey(),
		onTypeSelect: (key) => selectionManager().replaceSelection(key),
	});

	const ariaLabelledBy = () => {
		return (
			[context.listboxAriaLabelledBy(), context.valueId()]
				.filter(Boolean)
				.join(" ") || undefined
		);
	};

	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerDown);

		e.currentTarget.dataset.pointerType = e.pointerType;

		// For consistency with native, open the select on mouse down (main button), but touch up.
		if (
			!isDisabled() &&
			!isReadOnly() &&
			e.pointerType !== "touch" &&
			e.button === 0
		) {
			// prevent trigger from stealing focus from the active item after opening.
			e.preventDefault();

			context.toggle(true);
		}
	};

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, mergedProps.onClick);

		if (
			!isDisabled() &&
			!isReadOnly() &&
			e.currentTarget.dataset.pointerType === "touch"
		) {
			context.toggle(true);
		}
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		callHandler(e, mergedProps.onKeyDown);

		if (isDisabled() || isReadOnly()) {
			return;
		}

		// Keys from interactive content nested in the trigger (e.g. a chip's remove
		// button) keep their native behaviour and must not open the listbox.
		if (isFromNestedInteractive(e)) {
			return;
		}

		callHandler(e, typeSelectHandlers.onKeyDown);

		switch (e.key) {
			case " ":
				// A Space typed during an active search is part of it: typeahead has
				// already handled it and prevented its default.
				if (e.defaultPrevented) {
					break;
				}
				e.stopPropagation();
				e.preventDefault();
				context.toggle("first");
				break;
			case "Enter":
			case "ArrowDown":
				e.stopPropagation();
				e.preventDefault();
				context.toggle("first");
				break;
			case "ArrowUp":
				e.stopPropagation();
				e.preventDefault();
				context.toggle("last");
				break;
			case "ArrowLeft": {
				// prevent scrolling containers
				e.preventDefault();

				if (context.isMultiple()) {
					return;
				}

				const firstSelectedKey = selectionManager().firstSelectedKey();

				const key =
					firstSelectedKey != null
						? keyboardDelegate().getKeyAbove?.(firstSelectedKey)
						: keyboardDelegate().getFirstKey?.();

				if (key != null) {
					selectionManager().select(key);
				}

				break;
			}
			case "ArrowRight": {
				// prevent scrolling containers
				e.preventDefault();

				if (context.isMultiple()) {
					return;
				}

				const firstSelectedKey = selectionManager().firstSelectedKey();

				const key =
					firstSelectedKey != null
						? keyboardDelegate().getKeyBelow?.(firstSelectedKey)
						: keyboardDelegate().getFirstKey?.();

				if (key != null) {
					selectionManager().select(key);
				}

				break;
			}
		}
	};

	const onFocus: JSX.EventHandlerUnion<HTMLElement, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onFocus);

		if (untrack(() => selectionManager().isFocused())) {
			return;
		}

		selectionManager().setFocused(true);
	};

	const onBlur: JSX.EventHandlerUnion<HTMLElement, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onBlur);

		if (untrack(() => context.isOpen())) {
			return;
		}

		selectionManager().setFocused(false);
	};

	createEffect(
		() => fieldProps.id()!,
		(id) => context.registerTriggerId(id),
	);

	// Register the derivation once so the listbox label tracks the field props
	// in the same flush, instead of relaying the value with an effect.
	context.registerListboxAriaLabelledBy(
		() =>
			[
				fieldProps.ariaLabelledBy(),
				fieldProps.ariaLabel() && !fieldProps.ariaLabelledBy()
					? fieldProps.id()
					: null,
			]
				.filter(Boolean)
				.join(" ") || undefined,
	);

	return (
		<ButtonRoot<
			Component<Omit<SelectTriggerRenderProps, keyof ButtonRootRenderProps>>
		>
			ref={[context.setTriggerRef, untrack(() => mergedProps.ref)]}
			id={fieldProps.id()}
			disabled={isDisabled()}
			aria-haspopup="listbox"
			aria-expanded={context.isOpen() ? "true" : "false"}
			aria-controls={context.isOpen() ? context.listboxId() : undefined}
			aria-label={fieldProps.ariaLabel()}
			aria-labelledby={ariaLabelledBy()}
			aria-describedby={fieldProps.ariaDescribedBy()}
			onPointerDown={onPointerDown}
			onClick={onClick}
			onKeyDown={onKeyDown}
			onFocus={onFocus}
			onBlur={onBlur}
			{...context.dataset()}
			{...formControlContext.dataset()}
			{...others}
		/>
	);
}
