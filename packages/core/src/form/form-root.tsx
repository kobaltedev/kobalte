import { callHandler } from "@kobalte/utils";
import { getFocusableTreeWalker } from "@solid-primitives/focus";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import {
	type FormControlRegistration,
	type FormValidationBehavior,
	FormValidationContext,
	isValidatableElement,
	readNativeValidity,
	setCustomValiditySource,
	type ValidatableElement,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { FormContext, type FormContextValue } from "./form-context.tsx";

export type { FormValidationBehavior } from "../form-control/index.ts";

/** Server errors keyed by field name. Empty values are ignored. */
export type FormValidationErrors = Record<
	string,
	string | string[] | null | undefined
>;

export interface FormInvalidDetails {
	/** The merged errors (server and client) keyed by name, at the failed attempt. */
	errors: Record<string, string[]>;

	/** The control that will receive focus, if any. */
	target: HTMLElement | undefined;

	/** Skips the built-in focus of the first invalid control. */
	preventDefault: () => void;

	/** Whether `preventDefault` was called. */
	readonly defaultPrevented: boolean;
}

export interface FormRootOptions {
	/**
	 * Server errors keyed by field name. Every Kobalte form control (and
	 * `Field`) whose `name` matches is marked invalid and shows the message.
	 * Re-read whenever the object identity changes.
	 */
	validationErrors?: FormValidationErrors;

	/**
	 * - `"native"`: the browser blocks the submission of an invalid form.
	 * - `"aria"`: invalid controls are marked, but the submission is never blocked.
	 * @defaultValue "native"
	 */
	validationBehavior?: FormValidationBehavior;

	/**
	 * Called when the form is submitted. In `"native"` mode it only fires when the
	 * browser lets the submission through; in `"aria"` mode it fires on every submit.
	 */
	onSubmit?: JSX.EventHandlerUnion<HTMLFormElement, SubmitEvent>;

	/** Called once per failed submit attempt, before focus moves. */
	onInvalid?: (details: FormInvalidDetails) => void;

	/**
	 * Called with the names whose errors the form cleared itself: when their
	 * value changed, on reset, on submit or through `clearErrors`.
	 */
	onClearErrors?: (names: string[]) => void;
}

export interface FormRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	onReset: JSX.EventHandlerUnion<T, Event>;
}

export interface FormRootRenderProps extends FormRootCommonProps {
	novalidate: true | undefined;
	"data-invalid": "" | undefined;
	onSubmit: JSX.EventHandlerUnion<HTMLElement, SubmitEvent>;
}

export type FormRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = FormRootOptions & Partial<FormRootCommonProps<ElementOf<T>>>;

type ErrorRecord = Record<string, string[]>;

const NO_ERRORS: string[] = [];

function getRecord(record: ErrorRecord, name: string): string[] | undefined {
	return Object.hasOwn(record, name) ? record[name] : undefined;
}

function setRecord(record: ErrorRecord, name: string, value: string[]) {
	Object.defineProperty(record, name, {
		value,
		enumerable: true,
		writable: true,
		configurable: true,
	});
	return record;
}

/** Turns strings into `[string]` and drops empty values. */
function normalizeErrors(errors: FormValidationErrors | undefined) {
	const result: ErrorRecord = {};

	if (!errors) return result;

	for (const [name, value] of Object.entries(errors)) {
		const messages = (Array.isArray(value) ? value : [value]).filter(
			(message): message is string => typeof message === "string" && !!message,
		);

		if (messages.length > 0) setRecord(result, name, messages);
	}

	return result;
}

/** Server errors first, then client errors, without duplicates. */
function mergeErrors(server: ErrorRecord, client: ErrorRecord) {
	const result: ErrorRecord = {};

	for (const name of new Set([
		...Object.keys(server),
		...Object.keys(client),
	])) {
		setRecord(result, name, [
			...new Set([
				...(getRecord(server, name) ?? []),
				...(getRecord(client, name) ?? []),
			]),
		]);
	}

	return result;
}

function withoutNames(record: ErrorRecord, names: Iterable<string>) {
	const result = { ...record };
	for (const name of names) {
		if (Object.hasOwn(result, name)) delete result[name];
	}
	return result;
}

function sameRecords(a: ErrorRecord, b: ErrorRecord) {
	const keys = Object.keys(a);
	if (keys.length !== Object.keys(b).length) return false;
	return keys.every((key) => {
		const other = getRecord(b, key);
		return (
			other !== undefined &&
			a[key].length === other.length &&
			a[key].every((message, i) => message === other[i])
		);
	});
}

function serializeEntry(value: FormDataEntryValue) {
	return typeof value === "string"
		? value
		: `${value.name}:${value.size}:${value.lastModified}`;
}

function sameValues(a: FormDataEntryValue[], b: FormDataEntryValue[] = []) {
	return (
		a.length === b.length &&
		a.every((value, i) => serializeEntry(value) === serializeEntry(b[i]))
	);
}

/** Every validatable element of `form` whose `name` is `name`. */
function elementsNamed(form: HTMLFormElement, name: string) {
	const result: ValidatableElement[] = [];

	for (const el of Array.from(form.elements)) {
		if (isValidatableElement(el) && el.name === name) {
			result.push(el);
		}
	}

	return result;
}

/** Whether `el` is associated with `form` (descendant or `form="..."`). */
function belongsToForm(el: ValidatableElement, form: HTMLFormElement) {
	const owner = (el as { form?: HTMLFormElement | null }).form;
	if (owner !== undefined) return owner === form;
	return Array.from(form.elements).includes(el);
}

/** The first message of every invalid validatable element, by name. */
function readClientErrors(form: HTMLFormElement) {
	const result: ErrorRecord = {};

	for (const el of Array.from(form.elements)) {
		if (!isValidatableElement(el) || !el.willValidate || !el.name) continue;

		const { message } = readNativeValidity(el);

		if (message && !Object.hasOwn(result, el.name)) {
			setRecord(result, el.name, [message]);
		}
	}

	return result;
}

function isFocusableElement(el: Element | null): el is HTMLElement {
	return (
		el instanceof HTMLElement &&
		el.isConnected &&
		el.tabIndex >= 0 &&
		!(el as HTMLInputElement).disabled
	);
}

/** Whether `el` submits its form when activated. */
function isSubmitter(
	el: Element | null | undefined,
): el is HTMLButtonElement | HTMLInputElement {
	if (el instanceof HTMLButtonElement) return el.type === "submit";
	return (
		el instanceof HTMLInputElement &&
		(el.type === "submit" || el.type === "image")
	);
}

const CLEAR_ON_CHANGE_EVENTS = [
	"input",
	"change",
	"keyup",
	"pointerup",
	"focusout",
] as const;

/**
 * A `<form>` that distributes server errors to every Kobalte form control by
 * `name`, runs native constraint validation and focuses the first invalid
 * control when a submit attempt fails.
 */
export function FormRoot<T extends ValidComponent = "form">(
	props: PolymorphicProps<T, FormRootProps<T>>,
) {
	const defaultId = `form-${createUniqueId()}`;

	const mergedProps = merge({ id: defaultId }, props as FormRootProps);

	const others = omit(
		mergedProps,
		"ref",
		"id",
		"validationErrors",
		"validationBehavior",
		"onSubmit",
		"onReset",
		"onInvalid",
		"onClearErrors",
	);

	const [formRef, setFormRef] = createSignal<HTMLFormElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => mergedProps.id ?? defaultId;

	const validationBehavior = (): FormValidationBehavior =>
		mergedProps.validationBehavior ?? "native";

	// Reset to the prop whenever its identity changes; written locally to clear names.
	const [serverErrors, setServerErrors] = createSignal<ErrorRecord>(() =>
		normalizeErrors(mergedProps.validationErrors),
	);

	// Native constraint messages, filled by `invalid` events.
	const [clientErrors, setClientErrors] = createSignal<ErrorRecord>({});

	// After the first failed attempt, client errors follow the user's edits.
	const [submitAttempted, setSubmitAttempted] = createSignal(false);

	const errors = createMemo(() => mergeErrors(serverErrors(), clientErrors()));

	const isInvalid = () => Object.keys(errors()).length > 0;

	const hasServerErrors = () => Object.keys(serverErrors()).length > 0;

	const getErrors = (name: string) => getRecord(errors(), name) ?? NO_ERRORS;

	const entries = new Set<FormControlRegistration>();

	// The values of the names with a server error, when the error was applied.
	const snapshot = new Map<string, FormDataEntryValue[]>();

	// The elements whose custom validity carries a server error (element -> error name).
	const appliedElements = new Map<ValidatableElement, string>();

	const clearAppliedElements = (names?: Set<string>) => {
		for (const [el, name] of appliedElements) {
			if (names && !names.has(name)) continue;
			setCustomValiditySource(el, "server", "");
			appliedElements.delete(el);
		}
	};

	/**
	 * Applies server error snapshots and native custom validity to every
	 * matching element currently associated with the form, including fields
	 * mounted dynamically after `validationErrors` was set.
	 */
	const syncServerErrors = (
		form = untrack(formRef),
		server = untrack(serverErrors),
		behavior = untrack(validationBehavior),
	) => {
		if (!form) return;

		const names = Object.keys(server);
		if (names.length === 0) {
			clearAppliedElements();
			return;
		}

		let data: FormData | undefined;
		const matched = new Set<ValidatableElement>();

		for (const name of names) {
			const messages = getRecord(server, name);
			if (!messages?.length) continue;

			const elements = elementsNamed(form, name);

			if (elements.length === 0) {
				snapshot.delete(name);
				continue;
			}

			// Snapshot only once an element for `name` exists, so mounting a
			// dynamic field later does not look like a value change ([] -> [""]).
			if (!snapshot.has(name)) {
				data ??= new FormData(form);
				snapshot.set(name, data.getAll(name));
			}

			if (behavior !== "native") continue;

			for (const el of elements) {
				matched.add(el);
				if (appliedElements.get(el) !== name) {
					setCustomValiditySource(el, "server", messages[0]);
					appliedElements.set(el, name);
				}
			}
		}

		for (const [el] of appliedElements) {
			if (!matched.has(el)) {
				setCustomValiditySource(el, "server", "");
				appliedElements.delete(el);
			}
		}
	};

	/**
	 * Removes the errors of `names` (every name when omitted) and reports the
	 * names that had one.
	 */
	const clearErrors = (
		names?: string[],
		options: { server?: boolean; client?: boolean } = {},
	) => {
		const { server = true, client = true } = options;

		const cleared = new Set<string>();

		const remove = (record: ErrorRecord) => {
			const targets = names ?? Object.keys(record);
			const present = targets.filter((name) => Object.hasOwn(record, name));
			for (const name of present) cleared.add(name);
			return present.length > 0 ? withoutNames(record, present) : record;
		};

		if (server) setServerErrors(remove);
		if (client) setClientErrors(remove);

		if (cleared.size === 0) return;

		if (server) {
			// Clear the custom validity now, so the browser doesn't block a
			// submission that happens before the effect re-runs.
			clearAppliedElements(names ? new Set(names) : undefined);
			for (const name of cleared) snapshot.delete(name);
		}

		mergedProps.onClearErrors?.([...cleared]);
	};

	// Apply: snapshot the values and, in native mode, block resubmission
	// through the custom validity of the named elements.
	createEffect(
		() => [formRef(), serverErrors(), validationBehavior()] as const,
		([form, server, behavior]) => {
			if (!form) return;

			syncServerErrors(form, server, behavior);

			return () => {
				clearAppliedElements();
				snapshot.clear();
			};
		},
	);

	// Keep dynamically mounted controls (including plain native inputs and
	// external `form="..."` controls) in sync while server errors are active.
	createEffect(
		() => [formRef(), hasServerErrors()] as const,
		([form, active]) => {
			if (!form || !active || typeof MutationObserver === "undefined") return;

			const root = form.getRootNode();
			const observer = new MutationObserver(() => syncServerErrors());
			observer.observe(root, {
				childList: true,
				subtree: true,
				attributes: true,
				attributeFilter: ["name", "form"],
			});

			return () => observer.disconnect();
		},
	);

	// Clear on change: compare the form values with the snapshot after each
	// user interaction, and re-validate the client errors once submitted.
	let checkTimer: ReturnType<typeof setTimeout> | undefined;

	const check = () => {
		checkTimer = undefined;

		const form = formRef();
		if (!form) return;

		if (snapshot.size > 0) {
			const data = new FormData(form);
			const changed = [...snapshot.keys()].filter(
				(name) => !sameValues(data.getAll(name), snapshot.get(name)),
			);

			if (changed.length > 0) clearErrors(changed, { client: false });
		}

		if (untrack(submitAttempted)) {
			const next = readClientErrors(form);
			if (!sameRecords(next, untrack(clientErrors))) setClientErrors(next);
		}
	};

	const scheduleCheck = () => {
		// Run after Solid's microtask flush has written the hidden inputs.
		if (checkTimer === undefined) checkTimer = setTimeout(check, 0);
	};

	createEffect(
		() => hasServerErrors() || submitAttempted(),
		(listening) => {
			if (!listening) return;

			for (const type of CLEAR_ON_CHANGE_EVENTS) {
				document.addEventListener(type, scheduleCheck, true);
			}

			return () => {
				for (const type of CLEAR_ON_CHANGE_EVENTS) {
					document.removeEventListener(type, scheduleCheck, true);
				}
				if (checkTimer !== undefined) clearTimeout(checkTimer);
				checkTimer = undefined;
			};
		},
	);

	// Focus of the first invalid control.
	const entryTarget = (entry: FormControlRegistration) => {
		const fieldId = entry.fieldId();
		const field = fieldId ? document.getElementById(fieldId) : null;

		if (isFocusableElement(field)) return field;

		const root = document.getElementById(entry.rootId());
		if (!root) return undefined;

		return (
			(getFocusableTreeWalker(root, {
				tabbable: true,
			}).nextNode() as HTMLElement | null) ?? undefined
		);
	};

	const findFocusTarget = (form: HTMLFormElement, invalid: Element[]) => {
		const targets = new Set<HTMLElement>();

		const byName = (name: string) =>
			[...entries].filter((entry) => entry.name() === name);

		for (const entry of entries) {
			if (entry.isInvalid()) {
				const target = entryTarget(entry);
				if (target) targets.add(target);
			}
		}

		const nativeInvalid =
			validationBehavior() === "native"
				? Array.from(form.elements).filter(
						(el) =>
							isValidatableElement(el) && el.willValidate && !el.validity.valid,
					)
				: [];

		for (const el of new Set([...invalid, ...nativeInvalid])) {
			const name = (el as ValidatableElement).name;
			const owners = name ? byName(name) : [];

			if (owners.length > 0) {
				for (const owner of owners) {
					const target = entryTarget(owner);
					if (target) targets.add(target);
				}
			} else if (isFocusableElement(el)) {
				targets.add(el);
			}
		}

		return [...targets]
			.filter((el) => el.isConnected)
			.sort((a, b) =>
				a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
					? -1
					: 1,
			)[0];
	};

	// Native invalid events, processed once per attempt.
	let invalidBatch: { elements: Element[]; errors: ErrorRecord } | undefined;

	// A native submit attempt: started by a submitter click, Enter in an input
	// or `requestSubmit()`, and ended with the task. Only the `invalid` events
	// of an attempt count as a failed submit; a consumer's `checkValidity()` or
	// `reportValidity()` call is left alone. A browser can run microtasks
	// between the `invalid` listeners of a user click, so events that arrive
	// after the attempt was processed only add their errors.
	let attempt: "idle" | "pending" | "processed" = "idle";
	let attemptTimer: ReturnType<typeof setTimeout> | undefined;

	const endAttempt = () => {
		attempt = "idle";
		if (attemptTimer !== undefined) clearTimeout(attemptTimer);
		attemptTimer = undefined;
	};

	const beginAttempt = () => {
		syncServerErrors();
		endAttempt();
		attempt = "pending";
		attemptTimer = setTimeout(endAttempt, 0);
	};

	const processInvalid = () => {
		const batch = invalidBatch;
		invalidBatch = undefined;

		const form = formRef();
		if (!batch || !form) return;

		if (attempt === "pending") attempt = "processed";

		setSubmitAttempted(true);

		if (!sameRecords(batch.errors, untrack(clientErrors))) {
			setClientErrors(batch.errors);
		}

		let defaultPrevented = false;

		const details: FormInvalidDetails = {
			errors: mergeErrors(untrack(serverErrors), batch.errors),
			target: findFocusTarget(form, batch.elements),
			preventDefault: () => {
				defaultPrevented = true;
			},
			get defaultPrevented() {
				return defaultPrevented;
			},
		};

		mergedProps.onInvalid?.(details);

		if (!defaultPrevented) details.target?.focus();
	};

	let collectingSync = false;

	const onInvalidCapture = (event: Event) => {
		const form = formRef();
		const el = event.target;
		if (!form || !isValidatableElement(el) || !belongsToForm(el, form)) return;

		// In aria mode the browser never validates on submit: only `onSubmit` does.
		const native = !collectingSync && validationBehavior() === "native";
		if (native && attempt === "idle") return;
		if (!native && !collectingSync) return;

		// The messages render in each control's error message instead.
		event.preventDefault();

		const { message } = readNativeValidity(el);

		if (native && attempt === "processed") {
			if (el.name && message) {
				const name = el.name;
				setClientErrors((prev) =>
					Object.hasOwn(prev, name)
						? prev
						: setRecord({ ...prev }, name, [message]),
				);
			}
			return;
		}

		if (!invalidBatch) {
			invalidBatch = { elements: [], errors: {} };
			if (!collectingSync) queueMicrotask(processInvalid);
		}

		invalidBatch.elements.push(el);

		if (el.name && message && !Object.hasOwn(invalidBatch.errors, el.name)) {
			setRecord(invalidBatch.errors, el.name, [message]);
		}
	};

	createEffect(formRef, (form) => {
		if (!form) return;

		const onClickCapture = (event: MouseEvent) => {
			const el = (event.target as Element | null)?.closest?.("button, input");
			if (isSubmitter(el) && el.form === form) beginAttempt();
		};

		// Implicit submission.
		const onKeyDownCapture = (event: KeyboardEvent) => {
			const el = event.target;
			if (
				event.key === "Enter" &&
				!event.isComposing &&
				el instanceof HTMLInputElement &&
				el.form === form
			) {
				beginAttempt();
			}
		};

		const ownRequestSubmit = Object.hasOwn(form, "requestSubmit");
		const requestSubmit = form.requestSubmit;
		const ownCheckValidity = Object.hasOwn(form, "checkValidity");
		const checkValidity = form.checkValidity;
		const ownReportValidity = Object.hasOwn(form, "reportValidity");
		const reportValidity = form.reportValidity;

		form.requestSubmit = function (submitter) {
			beginAttempt();
			return requestSubmit.call(this, submitter);
		};
		form.checkValidity = function () {
			syncServerErrors();
			return checkValidity.call(this);
		};
		form.reportValidity = function () {
			syncServerErrors();
			return reportValidity.call(this);
		};

		// `invalid` doesn't bubble, and external controls (`form="..."`) sit
		// outside `<form>`, so capture from the document (or shadow root).
		const invalidRoot =
			form.getRootNode() instanceof ShadowRoot ? form.getRootNode() : document;
		invalidRoot.addEventListener("invalid", onInvalidCapture, true);
		// Submitters can live outside the form (`form` attribute).
		document.addEventListener("click", onClickCapture, true);
		document.addEventListener("keydown", onKeyDownCapture, true);

		return () => {
			invalidRoot.removeEventListener("invalid", onInvalidCapture, true);
			document.removeEventListener("click", onClickCapture, true);
			document.removeEventListener("keydown", onKeyDownCapture, true);

			if (ownRequestSubmit) form.requestSubmit = requestSubmit;
			else delete (form as Partial<HTMLFormElement>).requestSubmit;
			if (ownCheckValidity) form.checkValidity = checkValidity;
			else delete (form as Partial<HTMLFormElement>).checkValidity;
			if (ownReportValidity) form.reportValidity = reportValidity;
			else delete (form as Partial<HTMLFormElement>).reportValidity;

			invalidBatch = undefined;
			endAttempt();
		};
	});

	const onSubmit: JSX.EventHandler<HTMLFormElement, SubmitEvent> = (event) => {
		// Server errors are cleared before re-submission.
		clearErrors(undefined, { client: false });

		if (validationBehavior() === "aria") {
			collectingSync = true;
			let valid: boolean;
			try {
				valid = event.currentTarget.checkValidity();
			} finally {
				collectingSync = false;
			}

			if (valid) {
				invalidBatch = undefined;
				setClientErrors({});
			} else {
				processInvalid();
			}
		} else {
			// The browser let the submission through: every constraint passes.
			setClientErrors({});
		}

		callHandler(event, mergedProps.onSubmit);
	};

	const onReset: JSX.EventHandler<HTMLElement, Event> = (event) => {
		setSubmitAttempted(false);
		clearErrors();
		callHandler(
			event,
			mergedProps.onReset as JSX.EventHandlerUnion<HTMLElement, Event>,
		);
	};

	const context: FormContextValue & {
		registerControl: (entry: FormControlRegistration) => () => void;
	} = {
		validationBehavior,
		errors,
		serverErrors,
		getErrors,
		isInvalid,
		clearErrors: (names) => clearErrors(names),
		registerControl: (entry) => {
			entries.add(entry);
			syncServerErrors();
			return () => {
				entries.delete(entry);
				syncServerErrors();
			};
		},
	};

	return (
		<FormValidationContext value={context}>
			<FormContext value={context}>
				<Polymorphic<FormRootRenderProps>
					as="form"
					ref={[
						(el: HTMLElement) => setFormRef(el as HTMLFormElement),
						untrack(() => mergedProps.ref),
					]}
					id={id()}
					novalidate={validationBehavior() === "aria" ? true : undefined}
					data-invalid={isInvalid() ? "" : undefined}
					onSubmit={onSubmit as JSX.EventHandler<HTMLElement, SubmitEvent>}
					onReset={onReset}
					{...others}
				/>
			</FormContext>
		</FormValidationContext>
	);
}
