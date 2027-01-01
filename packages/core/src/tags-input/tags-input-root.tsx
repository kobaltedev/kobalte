import type { ValidationState } from "@kobalte/utils";
import { createFormResetListener } from "@solid-primitives/form";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	children,
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import {
	createFormControl,
	FORM_CONTROL_PROP_NAMES,
	FormControlContext,
	type FormControlDataSet,
} from "../form-control/index.ts";
import { announce } from "../live-announcer/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createRovingCollection } from "../primitives/create-roving-collection/index.ts";
import { createControllableSignal } from "../primitives/index.ts";
import {
	TAGS_INPUT_INTL_TRANSLATIONS,
	type TagsInputIntlTranslations,
} from "./tags-input.intl.ts";
import {
	isTagItemDisabled,
	TagsInputContext,
	type TagsInputContextValue,
} from "./tags-input-context.tsx";

export interface TagsInputValidateDetails {
	/** The candidate tag value being validated (already sanitized and length-clamped). */
	value: string;

	/** The tags already present (excluding the candidate). */
	values: string[];
}

export type TagsInputInvalidReason =
	/** Adding the tag would exceed `max`. */
	| "rangeOverflow"
	/** The tag is already present and `allowDuplicates` is `false`. */
	| "duplicate"
	/** `validate` returned `false`. */
	| "invalidTag";

export interface TagsInputInvalidDetails {
	/** The rejected tag value (already sanitized and length-clamped). */
	value: string;

	/** Why the tag was rejected. */
	reason: TagsInputInvalidReason;
}

export interface TagsInputRootState {
	/** The current tag values. */
	value: Accessor<string[]>;

	/** The current value of the text input. */
	inputValue: Accessor<string>;

	/** Whether there are no tags. */
	isEmpty: Accessor<boolean>;

	/** Whether the number of tags has reached `max`. */
	isAtMax: Accessor<boolean>;
}

export interface TagsInputRootOptions {
	/** The controlled value of the tags. */
	value?: string[];

	/** The value of the tags when initially rendered. */
	defaultValue?: string[];

	/** Event handler called when the tags change. */
	onChange?: (value: string[]) => void;

	/** The controlled value of the text input used to compose a new tag. */
	inputValue?: string;

	/** The value of the text input when initially rendered. */
	defaultInputValue?: string;

	/** Event handler called when the text input value changes. */
	onInputChange?: (value: string) => void;

	/** Event handler called when a candidate tag is rejected. */
	onValueInvalid?: (details: TagsInputInvalidDetails) => void;

	/**
	 * Whether an existing tag can be edited (double click, or focus + Enter).
	 * @defaultValue true
	 */
	editable?: boolean;

	/**
	 * Whether pasting text into the input should split it by `delimiter` and
	 * add each resulting segment as its own tag.
	 * @defaultValue false
	 */
	addOnPaste?: boolean;

	/**
	 * The character (or pattern) that commits a tag when typed, and splits
	 * pasted text into separate tags.
	 * @defaultValue ","
	 */
	delimiter?: string | RegExp;

	/**
	 * What to do with any leftover input text when the input loses focus.
	 * `"add"` commits it as a new tag, `"clear"` discards it. By default the
	 * text is kept.
	 */
	blurBehavior?: "add" | "clear";

	/**
	 * Whether the same tag value is allowed to appear more than once.
	 * @defaultValue false
	 */
	allowDuplicates?: boolean;

	/**
	 * The maximum number of tags allowed.
	 * @defaultValue Infinity
	 */
	max?: number;

	/**
	 * Whether tags can still be added past `max`. When the number of tags
	 * exceeds `max`, the tags input is marked invalid.
	 * @defaultValue false
	 */
	allowOverflow?: boolean;

	/** The maximum number of characters allowed in a single tag. Longer values are truncated. */
	maxLength?: number;

	/**
	 * A function applied to every new or edited tag before it is validated.
	 * @defaultValue (value) => value.trim()
	 */
	sanitizeValue?: (value: string) => string;

	/** A function that validates a candidate tag value, returning `false` to reject it. */
	validate?: (details: TagsInputValidateDetails) => boolean;

	/** The localized strings of the component. */
	translations?: TagsInputIntlTranslations;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components (Label, Description, ErrorMessage).
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/** The name of the tags input, used when submitting an HTML form. */
	name?: string;

	/** Whether the tags input should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must add at least one tag before the owning form can be submitted. */
	required?: boolean;

	/** Whether the tags input is disabled. */
	disabled?: boolean;

	/** Whether the tags input is read only. */
	readOnly?: boolean;

	/**
	 * The children of the tags input.
	 * Can be a `JSX.Element` or a _render prop_ for having access to the internal state.
	 */
	children?: JSX.Element | ((state: TagsInputRootState) => JSX.Element);
}

export interface TagsInputRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	"aria-labelledby": string | undefined;
}

export interface TagsInputRootRenderProps
	extends TagsInputRootCommonProps,
		FormControlDataSet {
	role: "group";
	"data-empty": "" | undefined;
	children: JSX.Element;
}

export type TagsInputRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TagsInputRootOptions & Partial<TagsInputRootCommonProps<ElementOf<T>>>;

/**
 * An input for composing a list of string values ("tags").
 */
export function TagsInputRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TagsInputRootProps<T>>,
) {
	const defaultId = `tags-input-${createUniqueId()}`;

	const mergedProps = merge(
		{ id: defaultId, translations: TAGS_INPUT_INTL_TRANSLATIONS },
		props as TagsInputRootProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"children",
		"value",
		"defaultValue",
		"onChange",
		"inputValue",
		"defaultInputValue",
		"onInputChange",
		"onValueInvalid",
		"editable",
		"addOnPaste",
		"delimiter",
		"blurBehavior",
		"allowDuplicates",
		"max",
		"allowOverflow",
		"maxLength",
		"sanitizeValue",
		"validate",
		"translations",
		"aria-labelledby",
		...FORM_CONTROL_PROP_NAMES,
	);

	// `merge()` treats an explicitly passed `undefined` as an override, so the
	// defaults are applied here instead of in the `merge()` call above.
	const id = () => mergedProps.id ?? defaultId;
	const max = () => mergedProps.max ?? Number.POSITIVE_INFINITY;
	const translations = () =>
		mergedProps.translations ?? TAGS_INPUT_INTL_TRANSLATIONS;

	// Controllability is decided on first render only.
	const initialValueIsControlled = untrack(
		() => mergedProps.value !== undefined,
	);
	const [value, setValueRaw] = createControllableSignal<string[]>({
		value: () =>
			initialValueIsControlled ? (mergedProps.value ?? []) : undefined,
		defaultValue: () => mergedProps.defaultValue ?? [],
		onChange: (v) => mergedProps.onChange?.(v),
	});

	const initialInputValueIsControlled = untrack(
		() => mergedProps.inputValue !== undefined,
	);
	const [inputValue, setInputValueRaw] = createControllableSignal<string>({
		value: () =>
			initialInputValueIsControlled
				? (mergedProps.inputValue ?? "")
				: undefined,
		defaultValue: () => mergedProps.defaultInputValue ?? "",
		onChange: (v) => mergedProps.onInputChange?.(v),
	});

	const tags = () => value() ?? [];
	const setTags = (v: string[]) => setValueRaw(v);
	const setInputValue = (v: string) => setInputValueRaw(v);

	const [editingIndex, setEditingIndex] = createSignal<number | undefined>(
		undefined,
	);
	const [isFocused, setIsFocused] = createSignal(false);

	const isOverflowing = () => tags().length > max();

	// Tags past `max` (only possible with `allowOverflow`, or a controlled
	// value) mark the field invalid unless the caller decides otherwise.
	const { formControlContext } = createFormControl({
		get id() {
			return id();
		},
		get name() {
			return mergedProps.name;
		},
		get validationState() {
			return (
				mergedProps.validationState ??
				(isOverflowing() ? ("invalid" as const) : undefined)
			);
		},
		get required() {
			return mergedProps.required;
		},
		get disabled() {
			return mergedProps.disabled;
		},
		get readOnly() {
			return mergedProps.readOnly;
		},
	});

	const isInteractive = () =>
		!formControlContext.isDisabled() && !formControlContext.isReadOnly();

	const {
		DomCollectionProvider,
		listState,
		focusItemAt: focusRovingKey,
	} = createRovingCollection();

	const sanitize = (raw: string) => {
		let candidate = mergedProps.sanitizeValue
			? mergedProps.sanitizeValue(raw)
			: raw.trim();

		if (mergedProps.maxLength != null) {
			candidate = candidate.slice(0, mergedProps.maxLength);
		}

		return candidate;
	};

	/** Returns why `candidate` can't join `others`, if it can't. */
	const getInvalidReason = (
		candidate: string,
		others: string[],
		isNew: boolean,
	): TagsInputInvalidReason | undefined => {
		if (isNew && !mergedProps.allowOverflow && others.length >= max()) {
			return "rangeOverflow";
		}

		if (!mergedProps.allowDuplicates && others.includes(candidate)) {
			return "duplicate";
		}

		if (
			mergedProps.validate &&
			!mergedProps.validate({ value: candidate, values: others })
		) {
			return "invalidTag";
		}

		return undefined;
	};

	// Writes are only visible after the next flush, so every operation below
	// computes the next list locally and writes it once, instead of adding
	// tags one by one and reading the (stale) value back in between.
	const addTags = (rawValues: string[]): string[] => {
		if (!isInteractive()) {
			return rawValues;
		}

		const next = [...tags()];
		const added: string[] = [];
		const rejected: string[] = [];

		for (const raw of rawValues) {
			const candidate = sanitize(raw);

			if (candidate === "") {
				continue;
			}

			const reason = getInvalidReason(candidate, next, true);

			if (reason) {
				rejected.push(raw);
				mergedProps.onValueInvalid?.({ value: candidate, reason });
				continue;
			}

			next.push(candidate);
			added.push(candidate);
		}

		if (added.length > 0) {
			setTags(next);
			announce(translations().tagsAdded(added), "polite");
		}

		return rejected;
	};

	const addTagValue = (raw: string) => {
		if (sanitize(raw) === "") {
			return false;
		}

		return addTags([raw]).length === 0;
	};

	const removeTagAt = (index: number) => {
		if (!isInteractive()) {
			return;
		}

		const current = tags();

		if (
			index < 0 ||
			index >= current.length ||
			isTagItemDisabled(listState().collection(), index)
		) {
			return;
		}

		setTags([...current.slice(0, index), ...current.slice(index + 1)]);
		announce(translations().tagDeleted(current[index]), "polite");

		setEditingIndex((editing) => {
			if (editing === index) {
				return undefined;
			}

			if (editing != null && editing > index) {
				return editing - 1;
			}

			return editing;
		});
	};

	const editTagAt = (index: number, raw: string) => {
		if (!isInteractive()) {
			return false;
		}

		const current = tags();

		if (
			index < 0 ||
			index >= current.length ||
			isTagItemDisabled(listState().collection(), index)
		) {
			return false;
		}

		const candidate = sanitize(raw);

		if (candidate === "") {
			return false;
		}

		if (candidate === current[index]) {
			return true;
		}

		const others = current.filter((_, i) => i !== index);
		const reason = getInvalidReason(candidate, others, false);

		if (reason) {
			mergedProps.onValueInvalid?.({ value: candidate, reason });
			return false;
		}

		const next = [...current];
		next[index] = candidate;
		setTags(next);
		announce(translations().tagUpdated(candidate), "polite");

		return true;
	};

	const clearTags = () => {
		if (!isInteractive() || tags().length === 0) {
			return;
		}

		setTags([]);
		setEditingIndex(undefined);
		announce(translations().tagsCleared, "polite");
	};

	const [ref, setRef] = createSignal<HTMLElement>();
	const [inputRef, setInputRef] = createSignal<HTMLInputElement>();

	createFormResetListener(ref, () => {
		setTags(mergedProps.defaultValue ?? []);
		setInputValue(mergedProps.defaultInputValue ?? "");
		setEditingIndex(undefined);
	});

	// Name the group after `TagsInput.Label`, so a tag announced on its own
	// still carries the field name (the label only labels the text input).
	const ariaLabelledBy = () =>
		formControlContext.getAriaLabelledBy(
			id(),
			(others as { "aria-label"?: string })["aria-label"],
			mergedProps["aria-labelledby"],
		);

	const context: TagsInputContextValue = {
		value: tags,
		inputValue: () => inputValue() ?? "",
		setInputValue,
		isEmpty: () => tags().length === 0,
		isAtMax: () => tags().length >= max(),
		editingIndex,
		setEditingIndex: (index) => {
			if (index != null && isTagItemDisabled(listState().collection(), index)) {
				return;
			}

			setEditingIndex(index);

			if (index != null) {
				const tag = tags()[index];

				if (tag != null) {
					announce(translations().tagEdited(tag), "polite");
				}
			}
		},
		isEditable: () => mergedProps.editable ?? true,
		addOnPaste: () => mergedProps.addOnPaste ?? false,
		delimiter: () => mergedProps.delimiter ?? ",",
		blurBehavior: () => mergedProps.blurBehavior,
		isFocused,
		setIsFocused,
		listState,
		translations,
		generateId: (part) => `${id()}-${part}`,
		addTags,
		addTagValue,
		removeTagAt,
		editTagAt,
		setValue: (v) => {
			if (isInteractive()) {
				setTags(v);
			}
		},
		clearTags,
		focusInput: () => inputRef()?.focus(),
		focusItemAt: (index) => focusRovingKey(String(index)),
		setInputRef: (el) => setInputRef(() => el),
	};

	const state: TagsInputRootState = {
		value: context.value,
		inputValue: context.inputValue,
		isEmpty: context.isEmpty,
		isAtMax: context.isAtMax,
	};

	return (
		<FormControlContext value={formControlContext}>
			<TagsInputContext value={context}>
				<DomCollectionProvider>
					<Polymorphic<TagsInputRootRenderProps>
						as="div"
						ref={[
							(el: HTMLElement) => setRef(() => el),
							untrack(() => mergedProps.ref),
						]}
						role="group"
						id={id()}
						aria-labelledby={ariaLabelledBy()}
						data-empty={context.isEmpty() ? "" : undefined}
						{...formControlContext.dataset()}
						{...others}
					>
						<TagsInputRootChild state={state}>
							{mergedProps.children}
						</TagsInputRootChild>
					</Polymorphic>
				</DomCollectionProvider>
			</TagsInputContext>
		</FormControlContext>
	);
}

interface TagsInputRootChildProps
	extends Pick<TagsInputRootOptions, "children"> {
	state: TagsInputRootState;
}

function TagsInputRootChild(props: TagsInputRootChildProps) {
	const resolvedChildren = children(() => {
		const body = props.children;
		return typeof body === "function" ? body(props.state) : body;
	});

	return <>{resolvedChildren()}</>;
}
