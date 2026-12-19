import { createFocusGroup, type FocusGroup } from "@solid-primitives/focus";
import { isServer } from "@solidjs/web";
import { type Accessor, createSignal } from "solid-js";
import type { DateFieldState } from "./create-date-field-state.ts";
import type {
	DateFieldContextValue,
	FieldAriaSource,
} from "./date-field-context.tsx";

export interface CreateDateFieldContextValueOptions {
	/**
	 * The focus group the segments move through. Defaults to a group scoped to the
	 * field's own input element.
	 */
	focusManager?: FocusGroup;

	/** Ids describing the field, appended after its value description. */
	ariaDescribedBy: Accessor<string | undefined>;

	/**
	 * Whether this field renders its own hidden `DateFieldValueDescription` element.
	 * Defaults to `true`. Range fields set this to `false` because the range root
	 * renders a single range-level value description instead.
	 */
	hasValueDescription?: boolean;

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
	// The hidden value description is rendered while there is a value, so its id is derived
	// from the value rather than registered by an effect one flush after the value changes.
	const hasValueDescription = options.hasValueDescription ?? true;
	const valueDescriptionDefaultId = options.generateId("value-description");
	const valueDescriptionId = () =>
		hasValueDescription && state.value() !== undefined
			? valueDescriptionDefaultId
			: undefined;

	// The Input registers accessors for its field-level ARIA values once, and the segments
	// read through them, so a prop change reaches the segments in the same flush. Copying
	// the values into signals from an effect left every reader one flush behind. On the
	// server a render is single-pass, so keep it in a local binding to avoid SERVER_WRITE.
	let serverFieldAriaSource: FieldAriaSource | undefined;
	const [fieldAriaSource, setFieldAriaSource] = createSignal<
		FieldAriaSource | undefined
	>(undefined, { ownedWrite: true });

	const getFieldAriaSource = () =>
		isServer ? serverFieldAriaSource : fieldAriaSource();

	const fieldAriaLabel = () => getFieldAriaSource()?.label();
	const fieldAriaLabelledBy = () => getFieldAriaSource()?.labelledBy();
	const fieldAriaDescribedBy = () => getFieldAriaSource()?.describedBy();
	const registerFieldAria = (source: FieldAriaSource) => {
		if (isServer) {
			serverFieldAriaSource = source;
			return;
		}
		setFieldAriaSource(() => source);
	};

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
		generateId: options.generateId,
		fieldAriaLabel,
		fieldAriaLabelledBy,
		fieldAriaDescribedBy,
		registerFieldAria,
	};
}
