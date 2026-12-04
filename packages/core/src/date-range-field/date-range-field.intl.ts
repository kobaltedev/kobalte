import { DATE_FIELD_INTL_MESSAGES } from "../date-field/date-field.intl.ts";

export const DATE_RANGE_FIELD_INTL_MESSAGES = {
	...DATE_FIELD_INTL_MESSAGES,
	startDate: "Start date",
	endDate: "End date",
	selectedRangeDescription: (start: string, end: string) =>
		`Selected Range: ${start} to ${end}`,
};

export type DateRangeFieldIntlTranslations =
	typeof DATE_RANGE_FIELD_INTL_MESSAGES;
