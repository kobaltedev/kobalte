import fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { Time } from "./types.ts";
import { parseTime, serializeTime, toSeconds } from "./utils.ts";

const time = fc.record({
	hour: fc.integer({ min: 0, max: 23 }),
	minute: fc.integer({ min: 0, max: 59 }),
	second: fc.integer({ min: 0, max: 59 }),
}) as fc.Arbitrary<Required<Time>>;

const withSeconds = { hour: true, minute: true, second: true };
const withoutSeconds = { hour: true, minute: true, second: false };

describe("parseTime", () => {
	it("reads back what serializeTime writes with seconds", () => {
		fc.assert(
			fc.property(time, (time) => {
				expect(parseTime(serializeTime(time, withSeconds))).toEqual(time);
			}),
		);
	});

	it("reads back what serializeTime writes without seconds, with second 0", () => {
		fc.assert(
			fc.property(time, (time) => {
				expect(parseTime(serializeTime(time, withoutSeconds))).toEqual({
					...time,
					second: 0,
				});
			}),
		);
	});

	it("rejects a unit past its limit", () => {
		// The first value past the limit is where an off-by-one would show.
		const pastLimit = (limit: number) =>
			fc.oneof(fc.constant(limit), fc.integer({ min: limit, max: 99 }));

		const outOfRange = fc.oneof(
			fc.record({
				hour: pastLimit(24),
				minute: fc.integer({ min: 0, max: 59 }),
				second: fc.integer({ min: 0, max: 59 }),
			}),
			fc.record({
				hour: fc.integer({ min: 0, max: 23 }),
				minute: pastLimit(60),
				second: fc.integer({ min: 0, max: 59 }),
			}),
			fc.record({
				hour: fc.integer({ min: 0, max: 23 }),
				minute: fc.integer({ min: 0, max: 59 }),
				second: pastLimit(60),
			}),
		);

		fc.assert(
			fc.property(outOfRange, (time) => {
				expect(parseTime(serializeTime(time, withSeconds))).toBeUndefined();
			}),
		);
	});

	it("returns undefined or a time in range for any string", () => {
		// Random strings almost never match the pattern, so most inputs are
		// built from 1 to 3 digit groups joined by colons, with optional spaces.
		const digits = fc.stringMatching(/^\d{1,3}$/);
		const timeShaped = fc
			.tuple(
				fc.constantFrom("", " "),
				fc.array(digits, { minLength: 1, maxLength: 4 }),
				fc.constantFrom("", " "),
			)
			.map(([before, parts, after]) => before + parts.join(":") + after);

		fc.assert(
			fc.property(fc.oneof(timeShaped, fc.string()), (value) => {
				const result = parseTime(value);
				if (result === undefined) return;
				expect(toSeconds(result)).toBeGreaterThanOrEqual(0);
				expect(toSeconds(result)).toBeLessThan(24 * 3600);
			}),
		);
	});
});
