/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/99ca82e87ba2d7fdd54f5b49326fd242320b4b51/packages/@react-stately/datepicker/src/useDateFieldState.ts
 *
 * Reworked for native `Date` values — no calendar-system (`createCalendar`) or explicit
 * time-zone concept, so the historical calendar-conversion/timezone-tracking logic is gone.
 */

import {
	type Accessor,
	createEffect,
	createMemo,
	createSignal,
	untrack,
} from "solid-js";
import {
	setDay,
	setHours,
	setMinutes,
	setMonth,
	setSeconds,
	setYear,
} from "../calendar/date-math.ts";
import { createDateFormatter, useLocale } from "../i18n/index.tsx";
import type { DateFieldIntlTranslations } from "./date-field.intl.ts";
import type { DateFieldContextValue } from "./date-field-context.tsx";
import type {
	DateFieldGranularity,
	DateFieldHourCycle,
	DateFieldMaxGranularity,
	DateFieldOptions,
	DateSegment,
	DateValue,
	SegmentType,
} from "./types.ts";
import {
	addSegment,
	createPlaceholderDate,
	type FormatterOptions,
	getDateFieldFormatOptions,
	getPlaceholder,
	getSegmentLimits,
	setSegmentBase,
} from "./utils.ts";

const EDITABLE_SEGMENTS = {
	year: true,
	month: true,
	day: true,
	hour: true,
	minute: true,
	second: true,
	dayPeriod: true,
};

const PAGE_STEP = {
	year: 5,
	month: 2,
	day: 7,
	hour: 2,
	minute: 15,
	second: 15,
};

// Node seems to convert everything to lowercase...
const TYPE_MAPPING = {
	dayperiod: "dayPeriod",
};

function getFieldValue(date: Date, part: SegmentType): number | undefined {
	switch (part) {
		case "year":
			return date.getFullYear();
		case "month":
			return date.getMonth() + 1;
		case "day":
			return date.getDate();
		case "hour":
			return date.getHours();
		case "minute":
			return date.getMinutes();
		case "second":
			return date.getSeconds();
		default:
			return undefined;
	}
}

function applyFieldValue(date: Date, part: SegmentType, value: number): Date {
	switch (part) {
		case "year":
			return setYear(date, value);
		case "month":
			return setMonth(date, value - 1);
		case "day":
			return setDay(date, value);
		case "hour":
			return setHours(date, value);
		case "minute":
			return setMinutes(date, value);
		case "second":
			return setSeconds(date, value);
		default:
			return date;
	}
}

export interface CreateDateFieldStateProps {
	/** The committed value. */
	value: Accessor<DateValue | undefined>;

	/** Commits a new value (or clears it with `undefined`). */
	setValue: (value: DateValue | undefined) => void;

	placeholderValue: Accessor<DateValue | undefined>;
	granularity: Accessor<DateFieldGranularity | undefined>;
	maxGranularity: Accessor<DateFieldMaxGranularity | undefined>;
	hourCycle: Accessor<DateFieldHourCycle | undefined>;
	shouldForceLeadingZeros: Accessor<boolean | undefined>;
	translations: Accessor<DateFieldIntlTranslations>;

	/**
	 * Optional signal that increments when the owner re-seeds its value from outside
	 * (e.g., `DateRangeField` clearing partial segments on an external write).
	 */
	resetTrigger?: Accessor<unknown>;
}

/** The part of `DateFieldContextValue` that holds the segment state. */
export type DateFieldState = Pick<
	DateFieldContextValue,
	| "translations"
	| "value"
	| "setValue"
	| "granularity"
	| "dateValue"
	| "dateFormatterResolvedOptions"
	| "segments"
	| "formattedValue"
	| "increment"
	| "decrement"
	| "incrementPage"
	| "decrementPage"
	| "setSegment"
	| "clearSegment"
	| "formatValue"
> & {
	/**
	 * Returns every segment to its placeholder, discarding a partly entered value. Used by a
	 * range field on form reset; a value that arrives afterwards marks the segments valid again.
	 */
	resetSegments: () => void;
};

/**
 * The segment state of a date field: placeholder handling, the segments to render and the
 * segment editing operations. The owner of the value (a `DateField` or one side of a
 * `DateRangeField`) passes it in through `value`/`setValue`.
 */
export function createDateFieldState(
	props: CreateDateFieldStateProps,
): DateFieldState {
	const value = props.value;

	const { locale } = useLocale();

	const formatOpts: Accessor<FormatterOptions> = createMemo(() => ({
		granularity: props.granularity() ?? "day",
		maxGranularity: props.maxGranularity() ?? "year",
		hourCycle: props.hourCycle(),
		shouldForceLeadingZeros: props.shouldForceLeadingZeros(),
	}));

	const opts = createMemo(() => getDateFieldFormatOptions({}, formatOpts()));

	const dateFormatter = createDateFormatter(opts);
	const resolvedOptions = createMemo(() => dateFormatter().resolvedOptions());

	// Determine how many editable segments there are for validation purposes.
	const allSegments: Accessor<Partial<typeof EDITABLE_SEGMENTS>> = createMemo(
		() => {
			return dateFormatter()
				.formatToParts(new Date())
				.filter(
					(segment) =>
						EDITABLE_SEGMENTS[segment.type as keyof typeof EDITABLE_SEGMENTS],
				)
				.reduce(
					(acc, segment) => {
						acc[segment.type as keyof typeof EDITABLE_SEGMENTS] = true;
						return acc;
					},
					{} as Partial<typeof EDITABLE_SEGMENTS>,
				);
		},
	);

	type ValidSegments = Partial<typeof EDITABLE_SEGMENTS>;

	const isCompleteFor = (valid: ValidSegments, all: ValidSegments) =>
		Object.keys(valid).length >= Object.keys(all).length;

	const freshPlaceholderDate = () =>
		createPlaceholderDate(untrack(() => props.placeholderValue()));

	// The segments the user has filled in, and the placeholder date that holds them, so that
	// onChange is not called until all segments are set. This is a writable derived signal:
	// the segment operations write it directly, and a change of value (or of the segment set)
	// re-derives it from the latest write. A value marks every segment valid; clearing a
	// complete value from outside resets the segments and the placeholder. Doing this in the
	// derivation, rather than in effects that wrote back the state they read, means readers
	// see the new value and its segments in the same flush.
	let lastResetTrigger: unknown;
	const [segmentState, setSegmentState] = createSignal<{
		valid: ValidSegments;
		placeholderDate: DateValue;
	}>((prev) => {
		const all = allSegments();
		const hasValue = value() != null;
		const resetTrigger = props.resetTrigger?.();
		const didReset = prev !== undefined && resetTrigger !== lastResetTrigger;
		lastResetTrigger = resetTrigger;

		if (prev === undefined) {
			return {
				valid: hasValue ? { ...all } : {},
				placeholderDate: freshPlaceholderDate(),
			};
		}

		if (hasValue) {
			return isCompleteFor(prev.valid, all)
				? prev
				: { ...prev, valid: { ...all } };
		}

		return didReset || isCompleteFor(prev.valid, all)
			? { valid: {}, placeholderDate: freshPlaceholderDate() }
			: prev;
	});

	const validSegments = createMemo(() => segmentState().valid);
	const placeholderDate = createMemo(() => segmentState().placeholderDate);

	const setValidSegments = (
		next: ValidSegments | ((prev: ValidSegments) => ValidSegments),
	) =>
		setSegmentState((state) => ({
			...state,
			valid: typeof next === "function" ? next(state.valid) : next,
		})).valid;

	const setPlaceholderDate = (date: DateValue) => {
		setSegmentState((state) => ({ ...state, placeholderDate: date }));
	};

	// If all segments are valid, use the date from state, otherwise use the placeholder date.
	const displayValue = createMemo(() => {
		return value() &&
			Object.keys(validSegments()).length >= Object.keys(allSegments()).length
			? value()
			: placeholderDate();
	});

	const isComplete = (valid: ValidSegments) =>
		isCompleteFor(valid, allSegments());

	// A write isn't visible to reads until the next flush, so the callers that just changed
	// `validSegments` pass the value the setter returned instead of reading it back.
	const commit = (
		newValue: DateValue,
		valid: ValidSegments = validSegments(),
	) => {
		if (isComplete(valid)) {
			props.setValue(newValue);
		} else {
			setPlaceholderDate(newValue);
		}
	};

	// `dateValue` used to be a separate `.toDate(timeZone)` conversion of `displayValue`
	// (needed to bridge `@internationalized/date`'s value types to a native `Date` for
	// `Intl.DateTimeFormat`) — values are already native `Date` now, so it's the same value.
	const dateValue = displayValue;

	const segments = createMemo(() => {
		const resolvedDateValue = dateValue();
		const resolvedDisplayValue = displayValue();

		if (!resolvedDateValue || !resolvedDisplayValue) {
			return [];
		}

		return dateFormatter()
			.formatToParts(resolvedDateValue)
			.map((segment) => {
				const isEditable =
					EDITABLE_SEGMENTS[segment.type as keyof typeof EDITABLE_SEGMENTS];

				const isPlaceholder =
					isEditable && !(validSegments() as any)[segment.type];

				const placeholder = isEditable
					? getPlaceholder(props.translations(), segment.type, segment.value)
					: null;

				return {
					type:
						TYPE_MAPPING[segment.type as keyof typeof TYPE_MAPPING] ||
						segment.type,
					text: isPlaceholder ? placeholder : segment.value,
					...getSegmentLimits(
						resolvedDisplayValue,
						segment.type,
						resolvedOptions(),
					),
					isPlaceholder,
					placeholder,
					isEditable,
				} as DateSegment;
			});
	});

	const markValid = (part: Intl.DateTimeFormatPartTypes) =>
		setValidSegments((prev) => ({ ...prev, [part]: true }));

	const adjustSegment = (
		type: Intl.DateTimeFormatPartTypes,
		amount: number,
	) => {
		const resolvedDisplayValue = displayValue();

		if (!(validSegments() as any)[type]) {
			const valid = markValid(type);
			if (resolvedDisplayValue && isComplete(valid)) {
				commit(resolvedDisplayValue, valid);
			}
		} else if (resolvedDisplayValue) {
			const newValue = addSegment(
				resolvedDisplayValue,
				type,
				amount,
				resolvedOptions(),
			);

			if (newValue) {
				commit(newValue);
			}
		}
	};

	/**
	 * Increments the given segment.
	 * Upon reaching the minimum or maximum value, the value wraps around to the opposite limit.
	 */
	const increment = (part: SegmentType) => {
		adjustSegment(part, 1);
	};

	/**
	 * Decrements the given segment.
	 * Upon reaching the minimum or maximum value, the value wraps around to the opposite limit.
	 */
	const decrement = (part: SegmentType) => {
		adjustSegment(part, -1);
	};

	/**
	 * Increments the given segment by a larger amount, rounding it to the nearest increment.
	 */
	const incrementPage = (part: SegmentType) => {
		adjustSegment(part, PAGE_STEP[part as keyof typeof PAGE_STEP] || 1);
	};

	/**
	 * Decrements the given segment by a larger amount, rounding it to the nearest increment.
	 */
	const decrementPage = (part: SegmentType) => {
		adjustSegment(part, -(PAGE_STEP[part as keyof typeof PAGE_STEP] || 1));
	};

	/** Sets the value of the given segment. */
	const setSegment = (part: SegmentType, segmentValue: number) => {
		const valid = markValid(part);

		const resolvedDisplayValue = displayValue();

		if (resolvedDisplayValue) {
			const newValue = setSegmentBase(
				resolvedDisplayValue,
				part,
				segmentValue,
				resolvedOptions(),
			);

			if (newValue) {
				commit(newValue, valid);
			}
		}
	};

	/** Clears the value of the given segment, reverting it to the placeholder. */
	const clearSegment = (part: SegmentType) => {
		const valid = setValidSegments((prev) => {
			const newValue = { ...prev };
			delete newValue[part as keyof typeof newValue];
			return newValue;
		});

		const placeholder = createPlaceholderDate(props.placeholderValue());
		const resolvedDisplayValue = displayValue();
		let newValue = resolvedDisplayValue;

		// Reset day period to default without changing the hour.
		if (resolvedDisplayValue && placeholder) {
			if (part === "dayPeriod") {
				const isPM = resolvedDisplayValue.getHours() >= 12;
				const shouldBePM = placeholder.getHours() >= 12;

				if (isPM && !shouldBePM) {
					newValue = setHours(
						resolvedDisplayValue,
						resolvedDisplayValue.getHours() - 12,
					);
				} else if (!isPM && shouldBePM) {
					newValue = setHours(
						resolvedDisplayValue,
						resolvedDisplayValue.getHours() + 12,
					);
				}
			} else {
				const fieldValue = getFieldValue(placeholder, part);

				if (fieldValue != null) {
					newValue = applyFieldValue(resolvedDisplayValue, part, fieldValue);
				}
			}
		}

		props.setValue(undefined);

		if (newValue) {
			commit(newValue, valid);
		}
	};

	/** Formats the current date value using the given options. */
	const formatValue = (fieldOptions: DateFieldOptions) => {
		const resolvedDateValue = dateValue();

		if (!value() || !resolvedDateValue) {
			return "";
		}

		const formatOptions = getDateFieldFormatOptions(fieldOptions, formatOpts());
		const formatter = new Intl.DateTimeFormat(locale(), formatOptions);
		return formatter.format(resolvedDateValue);
	};

	const formattedValue = createMemo(() =>
		value() ? formatValue({}) : undefined,
	);

	const resetSegments = () => {
		setSegmentState({ valid: {}, placeholderDate: freshPlaceholderDate() });
	};

	// The derivation above handles every change of value. These two cover a write the value
	// does not follow: a controlled field whose owner ignores onChange (a cleared segment, or
	// all segments filled while the value stays empty), or a form reset to an unchanged value.
	// In the normal flows their conditions are already false by the time they run, so they
	// write nothing.
	createEffect(
		() =>
			value() != null && !isComplete(validSegments())
				? allSegments()
				: undefined,
		(segmentsToMarkValid) => {
			if (segmentsToMarkValid) {
				setValidSegments({ ...segmentsToMarkValid });
			}
		},
	);

	createEffect(
		() => value() == null && isComplete(validSegments()),
		(shouldReset) => {
			if (shouldReset) {
				resetSegments();
			}
		},
	);

	// A new placeholderValue re-seeds the placeholder date of an empty field, so the
	// placeholder segments and the ArrowUp/ArrowDown starting point follow it.
	createEffect(
		() => ({
			placeholderValue: props.placeholderValue(),
			isEmpty: value() == null,
		}),
		(next, prev) => {
			if (
				prev !== undefined &&
				next.isEmpty &&
				next.placeholderValue !== prev.placeholderValue
			) {
				setSegmentState({
					valid: {},
					placeholderDate: createPlaceholderDate(next.placeholderValue),
				});
			}
		},
	);

	return {
		translations: props.translations,
		value,
		setValue: commit,
		granularity: () => props.granularity() ?? "day",
		dateValue,
		dateFormatterResolvedOptions: resolvedOptions,
		segments,
		formattedValue,
		increment,
		decrement,
		incrementPage,
		decrementPage,
		setSegment,
		clearSegment,
		formatValue,
		resetSegments,
	};
}
