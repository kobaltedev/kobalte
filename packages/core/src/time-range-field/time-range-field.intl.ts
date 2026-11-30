import { TIME_FIELD_INTL_MESSAGES } from "../time-field/time-field.intl.ts";

export const TIME_RANGE_FIELD_INTL_MESSAGES = {
	...TIME_FIELD_INTL_MESSAGES,
	startTime: "Start time",
	endTime: "End time",
	selectedRangeDescription: (start: string, end: string) =>
		`Selected Range: ${start} to ${end}`,
};

export type TimeRangeFieldIntlTranslations =
	typeof TIME_RANGE_FIELD_INTL_MESSAGES;
