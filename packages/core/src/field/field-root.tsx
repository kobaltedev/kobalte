import type { ValidationState } from "@kobalte/utils";
import { access } from "@solid-primitives/utils";
import type { ValidComponent } from "@solidjs/web";
import { createUniqueId, merge, omit, type Ref } from "solid-js";

import {
	createFormControl,
	FORM_CONTROL_PROP_NAMES,
	FormControlContext,
	type FormControlDataSet,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";

export interface FieldRootOptions {
	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * The name of the field control, used when submitting an HTML form.
	 * See [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname).
	 */
	name?: string;

	/** Whether the field should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must fill the field before the owning form can be submitted. */
	required?: boolean;

	/** Whether the field is disabled. */
	disabled?: boolean;

	/** Whether the field is read only. */
	readOnly?: boolean;
}

export interface FieldRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
}

export interface FieldRootRenderProps
	extends FieldRootCommonProps,
		FormControlDataSet {
	role: "group";
}

export type FieldRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = FieldRootOptions & Partial<FieldRootCommonProps<ElementOf<T>>>;

/**
 * Wires a label, description and error message to a native or third-party
 * control rendered with `Field.Control`.
 */
export function FieldRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, FieldRootProps<T>>,
) {
	const defaultId = `field-${createUniqueId()}`;

	const mergedProps = merge({ id: defaultId }, props as FieldRootProps);

	const others = omit(mergedProps, "ref", ...FORM_CONTROL_PROP_NAMES);

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => access(mergedProps.id) ?? defaultId;

	const { formControlContext } = createFormControl(merge(mergedProps, { id }));

	return (
		<FormControlContext value={formControlContext}>
			<Polymorphic<FieldRootRenderProps>
				as="div"
				ref={mergedProps.ref}
				role="group"
				id={id()}
				{...formControlContext.dataset()}
				{...others}
			/>
		</FormControlContext>
	);
}
