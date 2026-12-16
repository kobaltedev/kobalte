import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { flush, merge, omit, type Ref, untrack } from "solid-js";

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
import { useEditableContext } from "./editable-context.tsx";

export interface EditableInputOptions {}

export interface EditableInputCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	onInput: JSX.EventHandlerUnion<T, InputEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onInvalid: JSX.EventHandlerUnion<T, Event>;
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
}

export interface EditableInputRenderProps
	extends EditableInputCommonProps,
		FormControlDataSet {
	type: "text";
	name: string;
	value: string;
	placeholder: string | undefined;
	hidden: boolean | undefined;
	required: boolean | undefined;
	disabled: boolean | undefined;
	readonly: boolean | undefined;
	"aria-invalid": "true" | undefined;
	"aria-required": "true" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-readonly": "true" | undefined;
}

export type EditableInputProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = EditableInputOptions & Partial<EditableInputCommonProps<ElementOf<T>>>;

/**
 * The input used while editing. It stays mounted (and `hidden` while not
 * editing), so the value is still submitted with a form.
 */
export function EditableInput<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, EditableInputProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useEditableContext();

	const defaultId = untrack(() => context.generateId("input"));

	const mergedProps = merge({ id: defaultId }, props as EditableInputProps);

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const formControlFieldProps = merge(
		omit(mergedProps, "onInput", "onKeyDown", "onInvalid"),
		{ id: () => mergedProps.id ?? defaultId },
	);

	const others = omit(
		mergedProps,
		"ref",
		"onInput",
		"onKeyDown",
		"onInvalid",
		...FORM_CONTROL_FIELD_PROP_NAMES,
	);

	const { fieldProps } = createFormControlField(formControlFieldProps);

	const onInput: JSX.EventHandlerUnion<HTMLInputElement, InputEvent> = (e) => {
		callHandler(e, mergedProps.onInput as typeof onInput);
		context.onInput(e);
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLInputElement, KeyboardEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onKeyDown as typeof onKeyDown);

		if (e.defaultPrevented || e.isComposing || !context.isEditing()) {
			return;
		}

		if (e.key === "Escape") {
			e.preventDefault();
			e.stopPropagation();
			context.cancel();
			return;
		}

		if (e.key === "Enter") {
			const mode = context.submitMode();

			if (mode === "enter" || mode === "both") {
				// Don't also submit the owning form.
				e.preventDefault();
				context.submit();
			}
		}
	};

	// The input stays mounted (and hidden) while not editing, so native
	// constraint validation still runs on it. A browser can't focus or report a
	// hidden invalid control, which would silently block form submission. The
	// `invalid` event fires before the browser reports, so enter edit mode and
	// flush synchronously to un-hide the input in time for its native message.
	const onInvalid: JSX.EventHandlerUnion<HTMLInputElement, Event> = (e) => {
		callHandler(e, mergedProps.onInvalid as typeof onInvalid);

		if (!context.isEditing() && context.isInteractive()) {
			context.edit();
			flush();
		}
	};

	return (
		<Polymorphic<EditableInputRenderProps>
			as="input"
			type="text"
			id={fieldProps.id()}
			ref={[
				(el: HTMLElement) => context.setInputRef(el as HTMLInputElement),
				untrack(() => mergedProps.ref),
			]}
			name={formControlContext.name()}
			value={context.value()}
			placeholder={context.placeholder()}
			hidden={!context.isEditing()}
			required={formControlContext.isRequired()}
			disabled={formControlContext.isDisabled()}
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
			onInput={onInput as JSX.EventHandlerUnion<HTMLElement, InputEvent>}
			onKeyDown={onKeyDown as JSX.EventHandlerUnion<HTMLElement, KeyboardEvent>}
			onInvalid={onInvalid as JSX.EventHandlerUnion<HTMLElement, Event>}
			{...formControlContext.dataset()}
			{...others}
		/>
	);
}
