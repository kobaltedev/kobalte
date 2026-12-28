import { isServer, type ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createSignal,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createTagName } from "../primitives/create-tag-name/index.ts";
import {
	type FormControlDataSet,
	useFormControlContext,
} from "./form-control-context.tsx";

export interface FormControlLabelOptions {}

export interface FormControlLabelCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
}

export interface FormControlLabelRenderProps
	extends FormControlLabelCommonProps,
		FormControlDataSet {
	for: string | undefined;
}

export type FormControlLabelProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = FormControlLabelOptions &
	Partial<FormControlLabelCommonProps<ElementOf<T>>>;

/**
 * The label that gives the user information on the form control.
 */
export function FormControlLabel<T extends ValidComponent = "label">(
	props: PolymorphicProps<T, FormControlLabelProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const context = useFormControlContext();

	const defaultId = untrack(() => context.generateId("label"));

	const mergedProps = merge(
		{
			id: defaultId,
		},
		props as FormControlLabelProps,
	);

	const others = omit(mergedProps, "id", "ref");

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => mergedProps.id ?? defaultId;

	// Seed the tag name from the rendered tag, so a part that renders another
	// element (`as="span"`) does not start as "label" and correct it after mount.
	// A component `as` keeps the "label" seed: its tag is only known from the
	// ref, and the server never gets one, so `for` must not wait for it.
	const tagName = createTagName(ref, () => {
		const as = (mergedProps as { as?: ValidComponent }).as;
		return typeof as === "string" ? as : "label";
	});

	// Register while rendering, so the field rendered after the label can read
	// the id in the same pass. The effect keeps the registration in sync when
	// the id changes and unregisters it on unmount. Registration is a signal
	// write, so it stays client-side: on the server the association falls back
	// to the part's deterministic id (`${rootId}-label`).
	if (!isServer) untrack(() => context.registerLabel(id()));

	createEffect(
		() => id(),
		(id) => context.registerLabel(id),
	);

	return (
		<Polymorphic<FormControlLabelRenderProps>
			as="label"
			id={id()}
			ref={[setRef, untrack(() => mergedProps.ref)]}
			for={tagName() === "label" ? context.fieldId() : undefined}
			{...context.dataset()}
			{...others}
		/>
	);
}
