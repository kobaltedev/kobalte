import type { RangeValue } from "@kobalte/utils";
import { compareDates } from "../calendar/date-math.ts";
import type { DateValue } from "../date-field/types.ts";

export interface DateRangeValidity {
	/** The end is before the start. */
	badRange: boolean;

	/** A side is before `minValue`. */
	rangeUnderflow: boolean;

	/** A side is after `maxValue`. */
	rangeOverflow: boolean;

	/** `isDateUnavailable` returned `true` for the start or the end. */
	unavailable: boolean;
}

export const VALID_DATE_RANGE: DateRangeValidity = {
	badRange: false,
	rangeUnderflow: false,
	rangeOverflow: false,
	unavailable: false,
};

export interface DateRangeValidityOptions {
	minValue?: DateValue;
	maxValue?: DateValue;
	isDateUnavailable?: (date: DateValue) => boolean;
}

/** Checks a committed range. An empty range is valid. */
export function getDateRangeValidity(
	range: RangeValue<DateValue> | null | undefined,
	options: DateRangeValidityOptions,
): DateRangeValidity {
	if (!range) return VALID_DATE_RANGE;

	const { start, end } = range;
	const { minValue, maxValue, isDateUnavailable } = options;

	return {
		badRange: compareDates(end, start) < 0,
		rangeUnderflow:
			minValue != null &&
			(compareDates(start, minValue) < 0 || compareDates(end, minValue) < 0),
		rangeOverflow:
			maxValue != null &&
			(compareDates(end, maxValue) > 0 || compareDates(start, maxValue) > 0),
		unavailable: isDateUnavailable
			? isDateUnavailable(start) || isDateUnavailable(end)
			: false,
	};
}

/** Whether any check failed. */
export function isRangeInvalid(validity: object): boolean {
	return Object.values(validity).some(Boolean);
}
