import type { ValidComponent } from "@solidjs/web";
import { merge, omit, type Ref, untrack, useContext } from "solid-js";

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
import { FieldValidityContext } from "./field-context.tsx";

export interface FieldControlOptions {}

export interface FieldControlCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
}

export interface FieldControlRenderProps
	extends FieldControlCommonProps,
		FormControlDataSet {
	name: string;
	required: boolean | undefined;
	disabled: boolean | undefined;
	readonly: boolean | undefined;
	"aria-invalid": "true" | undefined;
	"aria-required": "true" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-readonly": "true" | undefined;
}

export type FieldControlProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = FieldControlOptions & Partial<FieldControlCommonProps<ElementOf<T>>>;

/**
 * The control of the field: a native `<input>` by default. Use the `as` prop
 * to render a `<select>`, a `<textarea>` or a third-party component instead.
 */
export function FieldControl<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, FieldControlProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const fieldValidityContext = useContext(FieldValidityContext);

	const defaultId = untrack(() => formControlContext.generateId("input"));

	const mergedProps = merge({ id: defaultId }, props as FieldControlProps);

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const formControlFieldProps = merge(mergedProps, {
		id: () => mergedProps.id ?? defaultId,
	});

	const others = omit(mergedProps, "ref", ...FORM_CONTROL_FIELD_PROP_NAMES);

	const { fieldProps } = createFormControlField(formControlFieldProps);

	return (
		<Polymorphic<FieldControlRenderProps>
			as="input"
			id={fieldProps.id()}
			ref={[
				(el: HTMLElement) => fieldValidityContext?.setControlRef(el),
				untrack(() => mergedProps.ref),
			]}
			name={formControlContext.name()}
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
			{...formControlContext.dataset()}
			{...others}
		/>
	);
}
