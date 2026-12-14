import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { clamp, roundToStepPrecision, snapValueToStep } from "./number.ts";

// Steps the components use: whole numbers and decimals that binary floats
// cannot represent exactly.
const step = fc.constantFrom(1, 2, 5, 10, 0.1, 0.25, 0.5, 0.01, 0.05);

// Steps that `toString` writes in exponent form, such as 1e-7.
const tinyStep = fc.constantFrom(1e-7, 2.5e-7, 5e-8, 1e-9);

// A range whose bounds sit on the step grid, as slider and number field props do.
const steppedRange = step.chain((step) =>
	fc
		.record({
			start: fc.integer({ min: -1000, max: 1000 }),
			count: fc.integer({ min: 0, max: 1000 }),
		})
		.map(({ start, count }) => {
			const min = roundToStepPrecision(start * step, step);
			const max = roundToStepPrecision(min + count * step, step);
			return { min, max, step };
		}),
);

// A range whose min ignores the step grid, such as min 0.125 with step 0.5.
// Snapping then has to keep min's decimals, which steppedRange never tests.
const offGridMin = fc.constantFrom(0.125, 0.3, 1.37, -0.125, 0.001);
const offGridRange = fc
	.record({
		min: offGridMin,
		step,
		count: fc.integer({ min: 0, max: 1000 }),
	})
	// max is rounded so it is written the way a prop would be: 36.651, not
	// the 36.650999999999996 that the sum gives.
	.map(({ min, step, count }) => ({
		min,
		max: Number((min + count * step).toFixed(6)),
		step,
	}));

const range = fc.oneof(steppedRange, offGridRange);

// -0 is mapped to 0: the functions do not promise a sign for zero, and
// `toBe` tells the two apart.
const value = fc
	.double({ min: -1e5, max: 1e5, noNaN: true })
	.map((value) => (value === 0 ? 0 : value));

// A range and a value, mostly inside the range so that snapping, not
// clamping, decides the result.
const rangeAndValue = range.chain((range) =>
	fc.tuple(
		fc.constant(range),
		fc.oneof(
			{
				weight: 4,
				arbitrary: fc.double({ min: range.min, max: range.max, noNaN: true }),
			},
			{ weight: 1, arbitrary: value },
		),
	),
);

function isOnGrid(value: number, origin: number, step: number) {
	const steps = (value - origin) / step;
	return Math.abs(steps - Math.round(steps)) < 1e-6;
}

describe("clamp", () => {
	it("returns a value inside the bounds", () => {
		fc.assert(
			fc.property(value, value, value, (value, a, b) => {
				const min = Math.min(a, b);
				const max = Math.max(a, b);
				const result = clamp(value, min, max);
				expect(result).toBeGreaterThanOrEqual(min);
				expect(result).toBeLessThanOrEqual(max);
			}),
		);
	});

	it("keeps a value that is already inside the bounds", () => {
		fc.assert(
			fc.property(value, value, value, (a, b, c) => {
				const [min, value, max] = [a, b, c].sort((x, y) => x - y);
				expect(clamp(value, min, max)).toBe(value);
			}),
		);
	});
});

describe("snapValueToStep", () => {
	it("returns a value inside [min, max]", () => {
		fc.assert(
			fc.property(rangeAndValue, ([{ min, max, step }, value]) => {
				const result = snapValueToStep(value, min, max, step);
				expect(result).toBeGreaterThanOrEqual(min);
				expect(result).toBeLessThanOrEqual(max);
			}),
		);
	});

	it("returns a value on the step grid that starts at min", () => {
		fc.assert(
			fc.property(rangeAndValue, ([{ min, max, step }, value]) => {
				const result = snapValueToStep(value, min, max, step);
				expect(isOnGrid(result, min, step)).toBe(true);
			}),
		);
	});

	it("returns the grid value nearest to the clamped input", () => {
		fc.assert(
			fc.property(rangeAndValue, ([{ min, max, step }, value]) => {
				const result = snapValueToStep(value, min, max, step);
				const distance = Math.abs(result - clamp(value, min, max));
				expect(distance).toBeLessThanOrEqual(step / 2 + 1e-9);
			}),
		);
	});

	it("stays at or below a max that is off the grid", () => {
		fc.assert(
			fc.property(
				steppedRange,
				fc.double({ min: 0.01, max: 0.99, noNaN: true }),
				value,
				({ min, max, step }, fraction, value) => {
					const offGridMax = max + fraction * step;
					const result = snapValueToStep(value, min, offGridMax, step);
					expect(result).toBeLessThanOrEqual(offGridMax);
					expect(isOnGrid(result, min, step)).toBe(true);
				},
			),
		);
	});

	it("is idempotent", () => {
		fc.assert(
			fc.property(rangeAndValue, ([{ min, max, step }, value]) => {
				const once = snapValueToStep(value, min, max, step);
				// Compared with ===, so that -0 and 0 count as the same value.
				expect(snapValueToStep(once, min, max, step) === once).toBe(true);
			}),
		);
	});

	it("snaps to the grid that starts at 0 when there is no min", () => {
		fc.assert(
			fc.property(step, value, (step, value) => {
				const result = snapValueToStep(value, undefined, undefined, step);
				expect(isOnGrid(result, 0, step)).toBe(true);
				expect(Math.abs(result - value)).toBeLessThanOrEqual(step / 2 + 1e-9);
			}),
		);
	});
});

describe("snapValueToStep with only a max", () => {
	it("stays at or below max, on the grid that starts at 0", () => {
		fc.assert(
			fc.property(steppedRange, value, ({ max, step }, value) => {
				const result = snapValueToStep(value, undefined, max, step);
				expect(result).toBeLessThanOrEqual(max);
				expect(isOnGrid(result, 0, step)).toBe(true);
			}),
		);
	});
});

describe("roundToStepPrecision", () => {
	it("is idempotent", () => {
		fc.assert(
			fc.property(step, value, (step, value) => {
				const once = roundToStepPrecision(value, step);
				expect(roundToStepPrecision(once, step)).toBe(once);
			}),
		);
	});
});

describe("getPrecision", () => {
	it("counts enough decimals that rounding keeps every grid point", () => {
		fc.assert(
			fc.property(
				fc.oneof(step, tinyStep),
				fc.integer({ min: -1000, max: 1000 }),
				(step, count) => {
					const gridPoint = count * step;
					const rounded = roundToStepPrecision(gridPoint, step);
					expect(Math.abs(rounded - gridPoint)).toBeLessThan(step / 1000);
				},
			),
		);
	});
});
