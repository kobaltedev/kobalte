import { isDev, type JSX, type ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createUniqueId,
	merge,
	omit,
	onCleanup,
	Show,
	untrack,
} from "solid-js";

import {
	FormControlErrorMessage,
	type FormControlErrorMessageCommonProps,
	type FormControlErrorMessageOptions,
	type FormControlErrorMessageRenderProps,
	useFormControlContext,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	type FieldCustomMatcher,
	type FieldValidityMatcher,
	useFieldValidityContext,
} from "./field-context.tsx";

export interface FieldErrorMessageOptions
	extends FormControlErrorMessageOptions {
	/**
	 * Show the message only when this constraint fails. A function is a custom
	 * constraint: it marks the control invalid while it returns `true`.
	 * Without `match`, the message shows whenever the field is invalid.
	 */
	match?: FieldValidityMatcher | FieldCustomMatcher;
}

export interface FieldErrorMessageCommonProps<
	T extends HTMLElement = HTMLElement,
> extends FormControlErrorMessageCommonProps<T> {}

export interface FieldErrorMessageRenderProps
	extends FormControlErrorMessageRenderProps {}

export type FieldErrorMessageProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = FieldErrorMessageOptions &
	Partial<FieldErrorMessageCommonProps<ElementOf<T>>>;

/**
 * The error message of the field. Without `match` it shows whenever the field
 * is invalid; with `match` it shows only when that constraint fails.
 */
export function FieldErrorMessage<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, FieldErrorMessageProps<T>>,
) {
	// The matcher is read once: a message matches one constraint for its lifetime.
	const match = untrack(() => (props as FieldErrorMessageProps).match);

	if (match === undefined) {
		const others = omit(props as FieldErrorMessageProps, "match");
		return <FormControlErrorMessage {...(others as any)} />;
	}

	return <FieldMatchErrorMessage {...(props as any)} match={match} />;
}

function FieldMatchErrorMessage(
	props: FieldErrorMessageProps & {
		match: FieldValidityMatcher | FieldCustomMatcher;
		children?: JSX.Element;
	},
) {
	const formControlContext = useFormControlContext();
	const validity = useFieldValidityContext();

	const match = untrack(() => props.match);

	const defaultId = untrack(() =>
		typeof match === "string"
			? formControlContext.generateId(`error-message-${match}`)
			: formControlContext.generateId(`error-message-${createUniqueId()}`),
	);

	const mergedProps = merge({ id: defaultId }, props);

	const others = omit(mergedProps, "id", "forceMount", "match", "children");

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => mergedProps.id ?? defaultId;

	if (
		isDev &&
		typeof match === "function" &&
		untrack(() => props.children) == null
	) {
		console.warn(
			"[kobalte]: A `Field.ErrorMessage` with a function `match` needs children: the browser has no message for a custom constraint.",
		);
	}

	onCleanup(validity.optIn());

	const { matched, unregister } = validity.registerMatcher(match);
	onCleanup(unregister);

	createEffect(
		() => (matched() ? id() : undefined),
		(id) => {
			if (!id) return;
			return validity.registerErrorMessageId(id);
		},
	);

	const content = () =>
		mergedProps.children ??
		(typeof match === "string" ? validity.validationMessage() : undefined);

	return (
		<Show when={mergedProps.forceMount || matched()}>
			<Polymorphic<FieldErrorMessageRenderProps>
				as="div"
				id={id()}
				role="alert"
				{...formControlContext.dataset()}
				{...others}
			>
				{content()}
			</Polymorphic>
		</Show>
	);
}
