import { isServer, type JSX, type ValidComponent } from "@solidjs/web";
import { createEffect, merge, omit, Show, untrack } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	type FormControlDataSet,
	useFormControlContext,
} from "./form-control-context.tsx";

export interface FormControlErrorMessageOptions {
	/**
	 * Used to force mounting when more control is needed.
	 * Useful when controlling animation with SolidJS animation libraries.
	 */
	forceMount?: boolean;
}

export interface FormControlErrorMessageCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	id: string;
}

export interface FormControlErrorMessageRenderProps
	extends FormControlErrorMessageCommonProps,
		FormControlDataSet {
	role: "alert";
	children: JSX.Element;
}

export type FormControlErrorMessageProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = FormControlErrorMessageOptions &
	Partial<FormControlErrorMessageCommonProps<ElementOf<T>>>;

/**
 * The error message that gives the user information about how to fix a validation error on the form control.
 */
export function FormControlErrorMessage<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, FormControlErrorMessageProps<T>>,
) {
	const context = useFormControlContext();

	const defaultId = untrack(() => context.generateId("error-message"));

	const mergedProps = merge(
		{
			id: defaultId,
		},
		props as FormControlErrorMessageProps & { children?: JSX.Element },
	);

	const others = omit(mergedProps, "id", "forceMount", "children");

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => mergedProps.id ?? defaultId;

	const isInvalid = () => context.validationState() === "invalid";

	// Without children, render the errors a `Form` assigned to the control.
	// Outside a `Form` there are none, so the element stays empty as before.
	const fallback = () => {
		const errors = context.errors?.() ?? [];
		return errors.length > 0 ? errors.join(" ") : undefined;
	};

	// Register while rendering, so a field rendered after the error message can
	// read the id in the same pass. The effect keeps the registration in sync
	// when the id changes and unregisters it on unmount. Registration is a
	// signal write, so it stays client-side: on the server the association
	// falls back to the part's deterministic id (`${rootId}-error-message`).
	// The id is registered whatever the validation state: the form control only
	// exposes it while invalid, so `aria-describedby` follows `validationState`
	// in the same flush instead of one flush later. While valid and not force
	// mounted, the underlying registration holds the id of an element that isn't
	// rendered, so always read it through the form control's gated
	// `errorMessageId` / `getAriaDescribedBy`, never from the primitive.
	if (!isServer) untrack(() => context.registerErrorMessage(id()));

	createEffect(
		() => id(),
		(id) => context.registerErrorMessage(id),
	);

	return (
		<Show when={mergedProps.forceMount || isInvalid()}>
			<Polymorphic<FormControlErrorMessageRenderProps>
				as="div"
				id={id()}
				// Errors are usually rendered after hydration, when the field has
				// already been read, so they need to be announced.
				role="alert"
				{...context.dataset()}
				{...others}
			>
				{mergedProps.children ?? fallback()}
			</Polymorphic>
		</Show>
	);
}
