import type { ValidationState } from "@kobalte/utils";
import { createFormResetListener } from "@solid-primitives/form";
import { access } from "@solid-primitives/utils";
import { isServer, type ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createSignal,
	createUniqueId,
	merge,
	omit,
	onCleanup,
	type Ref,
	type Setter,
	untrack,
} from "solid-js";

import {
	createFormControl,
	FORM_CONTROL_PROP_NAMES,
	FormControlContext,
	type FormControlContextValue,
	type FormControlDataSet,
	getCustomValiditySource,
	isValidatableElement,
	type NativeValidityResult,
	readNativeValidity,
	setCustomValiditySource,
	useFormValidationContext,
	type ValidatableElement,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	type FieldCustomMatcher,
	FieldValidityContext,
	type FieldValidityContextValue,
} from "./field-context.tsx";

/** The custom validity message a failing custom matcher sets. */
const CUSTOM_MATCHER_MESSAGE = "Invalid";

interface CustomMatcherEntry {
	fn: FieldCustomMatcher;
	setResult: Setter<boolean>;
}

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
		FormControlDataSet {}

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

	const form = useFormValidationContext();

	// Native validity of the control. It only feeds the validation state once
	// the field opted in (inside a `Form`, or with a `match` message or a
	// `Field.Validity` mounted), so a plain field behaves as a plain input.
	const [control, setControl] = createSignal<ValidatableElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [validated, setValidated] = createSignal(false, { ownedWrite: true });
	const [nativeValidity, setNativeValidity] = createSignal<
		NativeValidityResult | undefined
	>(undefined, { ownedWrite: true });
	const [optInCount, setOptInCount] = createSignal(0, { ownedWrite: true });
	const [matchedIds, setMatchedIds] = createSignal<string[]>([], {
		ownedWrite: true,
	});
	const [matchersVersion, setMatchersVersion] = createSignal(0, {
		ownedWrite: true,
	});

	const customMatchers = new Set<CustomMatcherEntry>();

	const optedIn = () => form != null || optInCount() > 0;

	const validationState = (): ValidationState | undefined => {
		const own = access(mergedProps.validationState);
		if (own) return own;

		const native = nativeValidity();

		return optedIn() && validated() && native && !native.validity.valid
			? "invalid"
			: undefined;
	};

	const runCustomMatchers = (el: ValidatableElement) => {
		if (customMatchers.size === 0) {
			setCustomValiditySource(el, "field", "");
			return;
		}

		const value = (el as HTMLInputElement).value ?? "";
		const owner = (el as HTMLInputElement).form;
		const formData = owner ? new FormData(owner) : undefined;

		let failing = false;

		for (const matcher of customMatchers) {
			const result = Boolean(matcher.fn(value, formData));
			matcher.setResult(result);
			if (result) failing = true;
		}

		setCustomValiditySource(el, "field", failing ? CUSTOM_MATCHER_MESSAGE : "");
	};

	const refresh = (el: ValidatableElement) => {
		runCustomMatchers(el);
		setNativeValidity(readNativeValidity(el));
	};

	// Custom matchers run on mount (and whenever one is added or removed), so
	// the constraint is current before the first submit.
	createEffect(
		() => [control(), matchersVersion()] as const,
		([el]) => {
			if (el) refresh(el);
		},
	);

	createEffect(control, (el) => {
		if (!el) return;

		const onInvalid = () => {
			setValidated(true);
			setNativeValidity(readNativeValidity(el));
		};

		const onChange = () => refresh(el);

		// A custom matcher may read other fields through `formData`, so it re-runs
		// when any control of the same form changes, before the next validation.
		const onFormChange = (event: Event) => {
			if (customMatchers.size === 0 || event.target === el) return;
			const owner = (el as HTMLInputElement).form;
			const target = event.target as HTMLInputElement | null;
			if (owner && target?.form === owner) refresh(el);
		};

		el.addEventListener("invalid", onInvalid);
		el.addEventListener("input", onChange);
		el.addEventListener("change", onChange);
		document.addEventListener("input", onFormChange, true);
		document.addEventListener("change", onFormChange, true);

		return () => {
			el.removeEventListener("invalid", onInvalid);
			el.removeEventListener("input", onChange);
			el.removeEventListener("change", onChange);
			document.removeEventListener("input", onFormChange, true);
			document.removeEventListener("change", onFormChange, true);
			if (getCustomValiditySource(el, "field")) {
				setCustomValiditySource(el, "field", "");
			}
		};
	});

	let resetTimer: ReturnType<typeof setTimeout> | undefined;

	createFormResetListener(control, () => {
		setValidated(false);

		if (resetTimer !== undefined) clearTimeout(resetTimer);
		// The `reset` event fires before the values are restored.
		resetTimer = setTimeout(() => {
			resetTimer = undefined;
			const el = control();
			if (el) refresh(el);
		}, 0);
	});

	onCleanup(() => {
		if (resetTimer !== undefined) clearTimeout(resetTimer);
	});

	const { formControlContext: baseContext } = createFormControl(
		merge(mergedProps, { id, validationState }),
	);

	const formControlContext: FormControlContextValue = {
		...baseContext,
		// Every mounted `match` message describes the control too.
		getAriaDescribedBy: (fieldAriaDescribedBy) =>
			[
				baseContext.getAriaDescribedBy(undefined),
				...matchedIds(),
				fieldAriaDescribedBy,
			]
				.filter(Boolean)
				.join(" ") || undefined,
	};

	const fieldValidityContext: FieldValidityContextValue = {
		validity: () => (validated() ? nativeValidity()?.validity : undefined),
		validationMessage: () => nativeValidity()?.message ?? "",
		registerMatcher: (matcher) => {
			if (isServer) {
				return {
					matched: () => false,
					unregister: () => {},
				};
			}

			if (typeof matcher === "string") {
				return {
					matched: () =>
						validated() && Boolean(nativeValidity()?.validity[matcher]),
					unregister: () => {},
				};
			}

			const [result, setResult] = createSignal(false, { ownedWrite: true });
			const entry: CustomMatcherEntry = { fn: matcher, setResult };

			customMatchers.add(entry);
			setMatchersVersion((v) => v + 1);

			return {
				matched: () => validated() && result(),
				unregister: () => {
					customMatchers.delete(entry);
					setMatchersVersion((v) => v + 1);
				},
			};
		},
		registerErrorMessageId: (messageId) => {
			setMatchedIds((ids) => [...ids, messageId]);
			return () => setMatchedIds((ids) => ids.filter((i) => i !== messageId));
		},
		optIn: () => {
			if (isServer) return () => {};
			setOptInCount((count) => count + 1);
			return () => setOptInCount((count) => count - 1);
		},
		setControlRef: (el) => {
			setControl(() => (isValidatableElement(el) ? el : undefined));
		},
	};

	return (
		<FieldValidityContext value={fieldValidityContext}>
			<FormControlContext value={formControlContext}>
				<Polymorphic<FieldRootRenderProps>
					as="div"
					ref={untrack(() => mergedProps.ref)}
					id={id()}
					{...formControlContext.dataset()}
					{...others}
				/>
			</FormControlContext>
		</FieldValidityContext>
	);
}
