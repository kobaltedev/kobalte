import { createFocusGroup, type FocusGroup } from "@solid-primitives/focus";
import { type Accessor, createSignal } from "solid-js";
import { createRegisterId } from "../primitives/index.ts";
import type { DateFieldState } from "./create-date-field-state.ts";
import type { DateFieldContextValue } from "./date-field-context.tsx";

export interface CreateDateFieldContextValueOptions {
	/**
	 * The focus group the segments move through. Defaults to a group scoped to the
	 * field's own input element.
	 */
	focusManager?: FocusGroup;

	/** Ids describing the field, appended after its value description. */
	ariaDescribedBy: Accessor<string | undefined>;

	generateId: (part: string) => string;
	isDisabled: Accessor<boolean>;
}

/**
 * Wraps a `DateFieldState` into the full `DateFieldContextValue` the `DateField` parts read:
 * the input ref, the focus group, the field-level ARIA signals and the value description
 * registration.
 */
export function createDateFieldContextValue(
	state: DateFieldState,
	options: CreateDateFieldContextValueOptions,
): DateFieldContextValue {
	const [inputRef, setInputRef] = createSignal<HTMLElement>();
	const [valueDescriptionId, setValueDescriptionId] = createSignal<string>();

	const [fieldAriaLabel, setFieldAriaLabel] = createSignal<string>();
	const [fieldAriaLabelledBy, setFieldAriaLabelledBy] = createSignal<string>();
	const [fieldAriaDescribedBy, setFieldAriaDescribedBy] =
		createSignal<string>();

	// Segment navigation is driven manually (see `date-field-segment.tsx`), so
	// disable `createFocusGroup`'s automatic arrow-key/Home/End/Tab handling.
	const focusManager =
		options.focusManager ??
		createFocusGroup(inputRef, () => ({
			keyboardNavigation: false,
		}));

	const ariaDescribedBy = () =>
		[valueDescriptionId(), options.ariaDescribedBy()]
			.filter(Boolean)
			.join(" ") || undefined;

	return {
		...state,
		isDisabled: options.isDisabled,
		focusManager: () => focusManager,
		ariaDescribedBy,
		inputRef,
		setInputRef,
		valueDescriptionId,
		registerValueDescriptionId: createRegisterId(setValueDescriptionId),
		generateId: options.generateId,
		fieldAriaLabel,
		fieldAriaLabelledBy,
		fieldAriaDescribedBy,
		setFieldAriaLabel,
		setFieldAriaLabelledBy,
		setFieldAriaDescribedBy,
	};
}
