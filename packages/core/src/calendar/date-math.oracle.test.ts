import {
	CalendarDate,
	endOfMonth as referenceEndOfMonth,
	endOfWeek as referenceEndOfWeek,
	getDayOfWeek as referenceGetDayOfWeek,
	getWeeksInMonth as referenceGetWeeksInMonth,
	isSameDay as referenceIsSameDay,
	isSameMonth as referenceIsSameMonth,
	startOfMonth as referenceStartOfMonth,
	startOfWeek as referenceStartOfWeek,
} from "@internationalized/date";
import fc from "fast-check";
import { describe, expect, it } from "vitest";

import {
	addDays,
	addDuration,
	addMonths,
	addWeeks,
	addYears,
	compareDates,
	endOfMonth,
	endOfWeek,
	getDayOfWeek,
	getDaysInMonth,
	getWeeksInMonth,
	isSameDay,
	isSameMonth,
	setMonth,
	setYear,
	startOfMonth,
	startOfWeek,
	subtractDuration,
} from "./date-math.ts";

// `date-math.ts` replaced `@internationalized/date`, so the library is the
// reference: for Gregorian dates both must give the same day.

function toReference(date: Date) {
	return new CalendarDate(
		date.getFullYear(),
		date.getMonth() + 1,
		date.getDate(),
	);
}

function fromReference(date: CalendarDate) {
	const result = new Date(0);
	result.setFullYear(date.year, date.month - 1, date.day);
	result.setHours(0, 0, 0, 0);
	return result;
}

// Days at the end of a month, and Feb 29 most of all, are where month and
// year math clamps, so they get extra weight. Years stay away from 1 and
// 9999, where the reference clamps results to its own range.
const anyDate = fc
	.record({
		year: fc.oneof(
			fc.integer({ min: 1900, max: 2100 }),
			fc.integer({ min: 100, max: 9900 }),
		),
		month: fc.integer({ min: 1, max: 12 }),
		day: fc.oneof(
			fc.integer({ min: 1, max: 31 }),
			fc.constantFrom(28, 29, 30, 31),
		),
	})
	.map(({ year, month, day }) => {
		const first = new CalendarDate(year, month, 1);
		const last = first.calendar.getDaysInMonth(first);
		return fromReference(first.set({ day: Math.min(day, last) }));
	});

const leapDay = fc
	.integer({ min: 475, max: 2475 })
	.map((n) => fromReference(new CalendarDate(n * 4, 2, 29)))
	.filter((date) => date.getMonth() === 1);

const date = fc.oneof({ weight: 3, arbitrary: anyDate }, leapDay);

const amount = fc.integer({ min: -400, max: 400 });

// Durations with both years and months get extra weight: applying them in
// two steps clamps the day twice.
const duration = fc.oneof(
	fc.record(
		{
			years: fc.integer({ min: -20, max: 20 }),
			months: fc.integer({ min: -30, max: 30 }),
			weeks: fc.integer({ min: -60, max: 60 }),
			days: fc.integer({ min: -400, max: 400 }),
		},
		{ requiredKeys: [] },
	),
	fc.record({
		years: fc.integer({ min: -20, max: 20 }).filter((n) => n !== 0),
		months: fc.integer({ min: -11, max: 11 }).filter((n) => n !== 0),
	}),
);

const locale = fc.constantFrom(
	"en-US",
	"en-GB",
	"fr-FR",
	"de-DE",
	"ar-EG",
	"fa-IR",
	"he-IL",
	"ja-JP",
	"pt-BR",
	"pt-PT",
	"ru-RU",
	"zh-CN",
);

function expectSameDay(actual: Date, expected: CalendarDate) {
	expect(toReference(actual).toString()).toBe(expected.toString());
}

describe("date-math against @internationalized/date", () => {
	it("addDays", () => {
		fc.assert(
			fc.property(date, amount, (date, days) => {
				expectSameDay(addDays(date, days), toReference(date).add({ days }));
			}),
		);
	});

	it("addWeeks", () => {
		fc.assert(
			fc.property(date, amount, (date, weeks) => {
				expectSameDay(addWeeks(date, weeks), toReference(date).add({ weeks }));
			}),
		);
	});

	it("addMonths", () => {
		fc.assert(
			fc.property(date, amount, (date, months) => {
				expectSameDay(
					addMonths(date, months),
					toReference(date).add({ months }),
				);
			}),
		);
	});

	it("addYears", () => {
		fc.assert(
			fc.property(date, fc.integer({ min: -50, max: 50 }), (date, years) => {
				expectSameDay(addYears(date, years), toReference(date).add({ years }));
			}),
		);
	});

	it("addDuration", () => {
		fc.assert(
			fc.property(date, duration, (date, duration) => {
				expectSameDay(
					addDuration(date, duration),
					toReference(date).add(duration),
				);
			}),
		);
	});

	it("subtractDuration", () => {
		fc.assert(
			fc.property(date, duration, (date, duration) => {
				expectSameDay(
					subtractDuration(date, duration),
					toReference(date).subtract(duration),
				);
			}),
		);
	});

	it("setMonth within the year", () => {
		fc.assert(
			fc.property(date, fc.integer({ min: 0, max: 11 }), (date, month) => {
				expectSameDay(
					setMonth(date, month),
					toReference(date).set({ month: month + 1 }),
				);
			}),
		);
	});

	it("setYear", () => {
		fc.assert(
			fc.property(date, fc.integer({ min: 100, max: 9900 }), (date, year) => {
				expectSameDay(setYear(date, year), toReference(date).set({ year }));
			}),
		);
	});

	it("getDaysInMonth, startOfMonth and endOfMonth", () => {
		fc.assert(
			fc.property(date, (date) => {
				const reference = toReference(date);
				expect(getDaysInMonth(date)).toBe(
					reference.calendar.getDaysInMonth(reference),
				);
				expectSameDay(startOfMonth(date), referenceStartOfMonth(reference));
				expectSameDay(endOfMonth(date), referenceEndOfMonth(reference));
			}),
		);
	});

	it("compareDates, isSameDay and isSameMonth", () => {
		fc.assert(
			fc.property(date, date, (a, b) => {
				const ra = toReference(a);
				const rb = toReference(b);
				expect(Math.sign(compareDates(a, b))).toBe(Math.sign(ra.compare(rb)));
				expect(isSameDay(a, b)).toBe(referenceIsSameDay(ra, rb));
				expect(isSameMonth(a, b)).toBe(referenceIsSameMonth(ra, rb));
			}),
		);
	});

	it("week math per locale", () => {
		fc.assert(
			fc.property(date, locale, (date, locale) => {
				const reference = toReference(date);
				expect(getDayOfWeek(date, locale)).toBe(
					referenceGetDayOfWeek(reference, locale),
				);
				expectSameDay(
					startOfWeek(date, locale),
					referenceStartOfWeek(reference, locale),
				);
				expectSameDay(
					endOfWeek(date, locale),
					referenceEndOfWeek(reference, locale),
				);
				expect(getWeeksInMonth(date, locale)).toBe(
					referenceGetWeeksInMonth(reference, locale),
				);
			}),
		);
	});
});
