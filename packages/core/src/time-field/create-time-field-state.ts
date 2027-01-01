import { NumberParser } from "@internationalized/number";
import { createFocusGroup, type FocusGroup } from "@solid-primitives/focus";
import { isServer } from "@solidjs/web";
import { type Accessor, createMemo, createSignal } from "solid-js";
import { createFilter } from "../i18n/create-filter.ts";
import { useLocale } from "../i18n/i18n-provider.tsx";
import type { TimeFieldIntlTranslations } from "./time-field.intl.ts";
import type {
	FieldAriaSource,
	TimeFieldContextValue,
} from "./time-field-context.tsx";
import type {
	SegmentType,
	Time,
	TimeFieldGranularity,
	TimeFieldHourCycle,
} from "./types.ts";
import { resolveTimeGranularity } from "./utils.ts";

export interface CreateTimeFieldStateProps {
	/** The committed (possibly partial) value. */
	value: Accessor<Partial<Time> | undefined>;

	/** Commits a merged value (or clears it with `undefined`). */
	setValue: (value: Partial<Time> | undefined) => void;

	granularity: Accessor<TimeFieldGranularity | undefined>;
	hourCycle: Accessor<TimeFieldHourCycle | undefined>;
	forceLeadingZeros: Accessor<boolean | undefined>;
	placeholder: Accessor<Time | undefined>;
	translations: Accessor<TimeFieldIntlTranslations>;
}

/** The part of `TimeFieldContextValue` that holds the segment state. */
export type TimeFieldState = Pick<
	TimeFieldContextValue,
	| "translations"
	| "value"
	| "hourCycle"
	| "resolvedGranularity"
	| "forceLeadingZeros"
	| "placeholder"
	| "formattedValue"
	| "segments"
> & {
	/** Merges a partial update into the current value; `undefined` clears it. */
	setValue: (value: Partial<Time> | undefined) => void;
};

/**
 * The segment state of a time field. The owner of the value (a `TimeField` or one side of a
 * `TimeRangeField`) passes it in through `value`/`setValue`; `setValue` here merges a partial
 * segment update into the current value before handing it on.
 */
export function createTimeFieldState(
	props: CreateTimeFieldStateProps,
): TimeFieldState {
	const value = props.value;

	const setValue = (v: Partial<Time> | undefined) => {
		if (!v) {
			props.setValue(undefined);
			return;
		}

		const newValue = { ...value() };

		if ("hour" in v) newValue.hour = v.hour;
		if ("minute" in v) newValue.minute = v.minute;
		if ("second" in v) newValue.second = v.second;

		props.setValue(newValue);
	};

	const resolvedGranularity = createMemo(() =>
		resolveTimeGranularity(props.granularity()),
	);

	// Formats the value the way the segments show it: in a 12-hour cycle midnight is
	// "12 AM" and noon "12 PM"; minutes and seconds are always two digits.
	const formattedValue = createMemo(() => {
		const hour24 = value()?.hour ?? 0;
		const is12Hour = props.hourCycle() === 12;
		const pm = hour24 >= 12;
		const hour = is12Hour ? hour24 % 12 || 12 : hour24;

		const segments: string[] = [];

		if (resolvedGranularity().hour) {
			segments.push(
				hour.toString().padStart(props.forceLeadingZeros() ? 2 : 1, "0"),
			);
		}

		if (resolvedGranularity().minute) {
			segments.push((value()?.minute ?? 0).toString().padStart(2, "0"));
		}

		if (resolvedGranularity().second) {
			segments.push((value()?.second ?? 0).toString().padStart(2, "0"));
		}

		let val = segments.join(":");

		if (is12Hour) {
			val += ` ${pm ? props.translations()?.pm : props.translations()?.am}`;
		}

		return val;
	});

	const segments = createMemo(() => {
		const seg: SegmentType[] = (
			Object.keys(resolvedGranularity()) as Array<"hour" | "minute" | "second">
		).filter((k) => resolvedGranularity()[k]);

		if (seg.includes("hour") && props.hourCycle() === 12) seg.push("dayPeriod");

		return seg;
	});

	return {
		translations: props.translations,
		value,
		setValue,
		hourCycle: props.hourCycle,
		resolvedGranularity,
		forceLeadingZeros: () => props.forceLeadingZeros() ?? false,
		placeholder: props.placeholder,
		formattedValue,
		segments,
	};
}

export interface CreateTimeFieldContextValueOptions {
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
 * Wraps a `TimeFieldState` into the full `TimeFieldContextValue` the `TimeField` parts read.
 */
export function createTimeFieldContextValue(
	state: TimeFieldState,
	options: CreateTimeFieldContextValueOptions,
): TimeFieldContextValue {
	const [inputRef, setInputRef] = createSignal<HTMLElement>();
	const { locale } = useLocale();

	// Shared across all segments in this field instead of allocating per segment.
	const filter = createFilter({ sensitivity: "base" });
	const numberParser = createMemo(() => {
		return new NumberParser(locale(), {
			maximumFractionDigits: 0,
		});
	});
	// The hidden value description is rendered while there is a value, so its id is derived
	// from the value rather than registered by an effect one flush after the value changes.
	const valueDescriptionDefaultId = options.generateId("value-description");
	const valueDescriptionId = () =>
		state.value()?.toString() !== undefined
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

	// Segment navigation is driven manually (see `time-field-segment.tsx`), so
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
		numberParser,
		filter,
		fieldAriaLabel,
		fieldAriaLabelledBy,
		fieldAriaDescribedBy,
		registerFieldAria,
	};
}
