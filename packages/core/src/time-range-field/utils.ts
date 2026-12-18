import type { RangeValue } from "@kobalte/utils";
import type { Time } from "../time-field/types.ts";
import { toSeconds } from "../time-field/utils.ts";

export interface TimeRangeValidity {
	/** The end is before the start. Ranges that cross midnight count as this. */
	badRange: boolean;

	/** A side is before `min`. */
	rangeUnderflow: boolean;

	/** A side is after `max`. */
	rangeOverflow: boolean;
}

export const VALID_TIME_RANGE: TimeRangeValidity = {
	badRange: false,
	rangeUnderflow: false,
	rangeOverflow: false,
};

export interface TimeRangeValidityOptions {
	min?: Time;
	max?: Time;
}

/** Checks a committed range. An empty range is valid. */
export function getTimeRangeValidity(
	range: RangeValue<Time> | null | undefined,
	options: TimeRangeValidityOptions,
): TimeRangeValidity {
	if (!range) return VALID_TIME_RANGE;

	const start = toSeconds(range.start);
	const end = toSeconds(range.end);
	const min = options.min ? toSeconds(options.min) : undefined;
	const max = options.max ? toSeconds(options.max) : undefined;

	return {
		badRange: end < start,
		rangeUnderflow: min != null && (start < min || end < min),
		rangeOverflow: max != null && (end > max || start > max),
	};
}
