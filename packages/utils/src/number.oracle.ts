/*
 * This oracle owns `snapValueToStep`: the value NumberField, Slider and
 * ColorArea commit after a step, a drag or a typed value. It is checked on the
 * returned number.
 *
 * ```ts
 * snapValueToStep(v, min, max, step)     // → the grid point min + k·step in [min, max] nearest v
 * snapValueToStep(7.4, 0, 10, 2.5)       // → 7.5
 * snapValueToStep(100, 0, 12.49, 2.5)    // → 10: the largest grid point ≤ max
 * snapValueToStep(0.3, 0, 1, 0.1)        // → 0.3 exactly, never 0.30000000000000004
 * ```
 *
 * The grid is every `min + k·step` for whole k ≥ 0 that is ≤ max. A value
 * outside the range snaps to the end grid point on its side, so a value above
 * an off-grid max lands on the last grid point under it, as in the HTML rule
 * for a number input's value past its max.
 *
 * B1 in range: for every value and every min ≤ max with at least one step
 * between them, the result is in [min, max] (number.ts JSDoc: "forces it to
 * the closest min/max if it's outside"; number-field.mdx and slider.mdx:
 * "The largest value allowed" / "The maximum slider value").
 * B2 nearest step: for every value, the result is the grid point nearest to
 * it, written as that exact decimal, so snapping a snapped value returns it
 * unchanged (JSDoc: "forces it to the closest valid step"). A value exactly
 * halfway between two grid points goes to the one nearer positive infinity
 * (HTML: for type=number user agents "are encouraged to pick the one nearest
 * positive infinity", for type=range they "must"; decision by David Di Biase,
 * 2026-12-06).
 * B5 no throw: for every finite value, min ≤ max and step > 0, the call
 * returns without throwing.
 *
 * The model works in whole units of 0.0001: every generated number is a whole
 * count of those units divided by 10 000, which is the double a user gets from
 * writing that decimal. Nearest and in-range are integer arithmetic on the
 * counts, so the model shares no floating-point step with the code.
 *
 * Limits: values and limits have at most four decimals and
 * steps at most two, and stay within ±60, except fine plans: counts of
 * 0.00000001 within ±0.004, with steps such as 1e-7 written in exponent
 * notation. B5 alone draws arbitrary doubles.
 *
 * An undefined min or max is how NumberField calls the helper without limits.
 * B1 and B2 cover those calls too: a missing limit bounds nothing on its side,
 * and without a min the grid is every whole multiple of step, starting at 0
 * (number-field-root.tsx: a missing limit is NaN, "which will use 0 instead").
 */
import {
	differs,
	type Observation,
	oracleProperty,
	pass,
	violation,
} from "@tanstack/oracles";
import fc from "fast-check";

import { snapValueToStep } from "./number.ts";

const LAW = {
	B1: "B1 in range",
	B2: "B2 nearest step",
	B5: "B5 no throw",
} as const;

// ---------------------------------------------------------------- grammar

/** Every number is a whole count of units: 0.0001, or 0.00000001 in a fine plan. */
const UNIT = 10_000;
const FINE_UNIT = 100_000_000;
const STEPS = [0.01, 0.1, 0.2, 0.25, 0.3, 0.5, 1, 2.5, 3, 5, 7, 10];
/** Steps whose `String()` is in exponent notation, or close to it. */
const FINE_STEPS = [1e-7, 5e-7, 1e-6, 2.5e-6, 0.00001];

/** An undefined limit is how NumberField calls the helper without minValue or maxValue. */
type Plan = {
	value: number;
	min: number | undefined;
	max: number | undefined;
	step: number;
	unit: number;
};
/**
 * `under` puts max `eps` units below the k-th grid point: the overshoot class.
 * `noMin`, `noMax` and `none` leave limits undefined.
 */
type Shape =
	| { kind: "span"; span: number }
	| { kind: "under"; k: number; eps: number }
	| { kind: "noMin"; span: number }
	| { kind: "noMax" }
	| { kind: "none" };
type History = {
	value: number;
	min: number;
	step: number;
	shape: Shape;
	/** Read every count in units of 0.00000001 and take the step from FINE_STEPS. */
	fine: boolean;
	fineStep: number;
};

const historyArb: fc.Arbitrary<History> = fc.record({
	value: fc.integer({ min: -40 * UNIT, max: 40 * UNIT }),
	min: fc.integer({ min: -20 * UNIT, max: 20 * UNIT }),
	step: fc.constantFrom(...STEPS),
	shape: fc.oneof(
		{
			weight: 3,
			arbitrary: fc.record({
				kind: fc.constant("span" as const),
				span: fc.integer({ min: 0, max: 30 * UNIT }),
			}),
		},
		{
			weight: 3,
			arbitrary: fc.record({
				kind: fc.constant("under" as const),
				k: fc.integer({ min: 1, max: 40 }),
				eps: fc.constantFrom(1, 10, 100),
			}),
		},
		{
			weight: 1,
			arbitrary: fc.record({
				kind: fc.constant("noMin" as const),
				span: fc.integer({ min: 0, max: 30 * UNIT }),
			}),
		},
		{
			weight: 1,
			arbitrary: fc.record({ kind: fc.constant("noMax" as const) }),
		},
		{ weight: 1, arbitrary: fc.record({ kind: fc.constant("none" as const) }) },
	),
	fine: fc.boolean(),
	fineStep: fc.constantFrom(...FINE_STEPS),
});

function resolve(h: History): Plan {
	const unit = h.fine ? FINE_UNIT : UNIT;
	const step = h.fine ? h.fineStep : h.step;
	const S = Math.round(step * unit);
	const M = h.min;
	let X: number | undefined;
	switch (h.shape.kind) {
		case "span":
		case "noMin":
			X = M + Math.max(h.shape.span, S);
			break;
		case "under":
			X = M + Math.max(h.shape.k * S - h.shape.eps, S);
			break;
		default:
			X = undefined;
	}
	const hasMin = h.shape.kind !== "noMin" && h.shape.kind !== "none";
	return {
		value: h.value / unit,
		min: hasMin ? M / unit : undefined,
		max: X === undefined ? undefined : X / unit,
		step,
		unit,
	};
}

// ------------------------------------------------------------------ model

const STATES = {
	between: "value between two grid points",
	below: "value below min",
	above: "value above max",
	offGridMax: "max off the grid",
	under: "max just under a grid point",
	tie: "value exactly halfway between two grid points",
	noMin: "no min: the grid starts at 0",
	noMax: "no max",
	exponent: "step or limit written in exponent notation",
} as const;
const ALL_STATES = Object.values(STATES);

type Expected = {
	/** The nearest grid point; at an exact midpoint, the one nearer +∞. */
	nearest: number;
	states: string[];
};

function model(plan: Plan): Expected {
	const { unit } = plan;
	const count = (x: number) => Math.round(x * unit);
	const states = new Set<string>();
	const V = count(plan.value);
	const S = count(plan.step);
	// Without a min the grid is every whole multiple of step (number-field-root.tsx:
	// a missing limit is NaN, "which will use 0 instead").
	const B = plan.min === undefined ? 0 : count(plan.min);
	const kLo = plan.min === undefined ? Number.NEGATIVE_INFINITY : 0;
	const kHi =
		plan.max === undefined
			? Number.POSITIVE_INFINITY
			: Math.floor((count(plan.max) - B) / S);
	if (plan.min === undefined) states.add(STATES.noMin);
	if (plan.max === undefined) states.add(STATES.noMax);
	if (
		[plan.step, plan.min, plan.max].some(
			(x) => x !== undefined && String(x).includes("e"),
		)
	)
		states.add(STATES.exponent);
	if (plan.max !== undefined) {
		const X = count(plan.max);
		if ((X - B) % S !== 0) states.add(STATES.offGridMax);
		const toNextGridPoint = (kHi + 1) * S - (X - B);
		if (toNextGridPoint > 0 && toNextGridPoint < S && toNextGridPoint <= 100)
			states.add(STATES.under);
		if (V > X) states.add(STATES.above);
	}
	if (plan.min !== undefined && V < B) states.add(STATES.below);

	const r = V - B;
	const k0 = Math.floor(r / S);
	const rem = r - k0 * S;
	const inRange = (k: number) => k >= kLo && k <= kHi;
	if (rem !== 0 && inRange(k0) && inRange(k0 + 1)) states.add(STATES.between);
	if (2 * rem === S && inRange(k0) && inRange(k0 + 1)) states.add(STATES.tie);
	// Nearest, and at an exact midpoint the grid point nearer +∞ (k0 + 1).
	const k = Math.min(Math.max(2 * rem >= S ? k0 + 1 : k0, kLo), kHi);
	return {
		nearest: (B + k * S) / unit,
		states: [...states],
	};
}

// ------------------------------------------------------- driver and check

async function driver(
	plan: Plan,
	observe: (checkpoint: string, value: unknown) => void,
) {
	try {
		observe(
			"result",
			snapValueToStep(plan.value, plan.min, plan.max, plan.step),
		);
	} catch (error) {
		observe("error", String(error));
	}
}

const result = (trace: ReadonlyArray<Observation>) =>
	trace.find((o) => o.checkpoint === "result")?.value as number | undefined;
const thrown = (trace: ReadonlyArray<Observation>) =>
	trace.find((o) => o.checkpoint === "error");

const withResult =
	(change: (got: number, plan: Plan) => number) =>
	(trace: ReadonlyArray<Observation>, plan: Plan) =>
		trace.map((o) =>
			o.checkpoint === "result"
				? { ...o, value: change(o.value as number, plan) }
				: o,
		);

const reached = (_p: Plan, _t: ReadonlyArray<Observation>, e: Expected) =>
	e.states;
const statesFor = (own: string[]) => ({
	states: own,
	measured: ALL_STATES.filter((s) => !own.includes(s)),
});
const budget = { runs: 300, fixedSeeds: [20261206] };

const constructed = (
	name: string,
	enters: string[],
	h: Omit<History, "fine" | "fineStep"> & Partial<History>,
) => ({
	name,
	enters,
	build: (g: History): History => ({ ...g, fine: false, ...h }),
});

// ------------------------------------------------------------- properties

oracleProperty({
	id: "snap.in-range",
	law: {
		statement:
			"For every value and every min ≤ max with at least one step between them, snapValueToStep(value, min, max, step) returns a number in [min, max].",
		authority:
			'number.ts JSDoc: "forces it to the closest min/max if it\'s outside"; number-field.mdx "The largest value allowed in the number field"; slider.mdx "The maximum slider value".',
		limits:
			"Values and limits have at most four decimals and stay within ±60; steps come from a fixed list with at most two decimals.",
	},
	histories: {
		arbitrary: historyArb,
		...budget,
		...statesFor([STATES.above, STATES.below, STATES.under]),
		constructed: [
			constructed(
				"value above a max just under a grid point",
				[STATES.above, STATES.under],
				{
					value: 40 * UNIT,
					min: 0,
					step: 2.5,
					shape: { kind: "under", k: 5, eps: 100 },
				},
			),
			constructed("value below min", [STATES.below], {
				value: -30 * UNIT,
				min: 0,
				step: 1,
				shape: { kind: "span", span: 10 * UNIT },
			}),
		],
	},
	resolve,
	owns: ["src/number.ts#snapValueToStep"],
	model,
	reached,
	driver,
	check: (plan: Plan, trace) => {
		const error = thrown(trace);
		if (error)
			return violation("error", `threw: ${String(error.value)}`, LAW.B5);
		const got = result(trace);
		const lo = plan.min ?? Number.NEGATIVE_INFINITY;
		const hi = plan.max ?? Number.POSITIVE_INFINITY;
		if (got === undefined || !(got >= lo && got <= hi))
			return violation("result", "the result is outside [min, max]", LAW.B1, {
				actual: got,
				expected: `a number in [${lo}, ${hi}]`,
			});
		return pass;
	},
	calibrations: [
		{
			name: "one step past max",
			law: LAW.B1,
			history: { constructed: "value above a max just under a grid point" },
			corrupt: withResult((_got, plan) => (plan.max ?? 0) + plan.step),
		},
	],
});

oracleProperty({
	id: "snap.nearest-step",
	law: {
		statement:
			"For every value, snapValueToStep returns the grid point min + k·step in [min, max] nearest to it, as the exact decimal (the double nearest that decimal); a value exactly halfway between two grid points goes to the one nearer positive infinity.",
		authority:
			'number.ts JSDoc: "Also forces it to the closest valid step". Approved by David Di Biase (GitHub davedbase), 2026-12-05. The grid is based at min even when min has more decimals than step; confirmed 2026-12-06 after the oracle found such a min rounded away.',
		limits:
			"A result of -0 counts as 0. Values and limits have at most four decimals and stay within ±60.",
	},
	histories: {
		arbitrary: historyArb,
		...budget,
		...statesFor([
			STATES.between,
			STATES.offGridMax,
			STATES.above,
			STATES.below,
			STATES.tie,
		]),
		constructed: [
			constructed("value between grid points", [STATES.between], {
				value: 74_000,
				min: 0,
				step: 2.5,
				shape: { kind: "span", span: 10 * UNIT },
			}),
			constructed("negative midpoint without a min", [STATES.tie], {
				value: -25_000,
				min: 0,
				step: 1,
				shape: { kind: "noMin", span: 10 * UNIT },
			}),
			constructed("tenth steps", [STATES.between], {
				value: 3_100,
				min: 0,
				step: 0.1,
				shape: { kind: "span", span: 1 * UNIT },
			}),
			constructed(
				"value above an off-grid max",
				[STATES.above, STATES.offGridMax],
				{
					value: 20 * UNIT,
					min: 0,
					step: 3,
					shape: { kind: "span", span: 10 * UNIT },
				},
			),
			constructed("value below min on a tenth grid", [STATES.below], {
				value: -30 * UNIT,
				min: 3_000,
				step: 0.1,
				shape: { kind: "span", span: 10 * UNIT },
			}),
		],
	},
	resolve,
	owns: ["src/number.ts#snapValueToStep"],
	model,
	reached,
	driver,
	check: (_plan: Plan, trace, expected: Expected) => {
		const error = thrown(trace);
		if (error)
			return violation("error", `threw: ${String(error.value)}`, LAW.B5);
		const got = result(trace);
		return (
			differs(
				"result",
				LAW.B2,
				got === undefined ? got : got + 0,
				expected.nearest,
			) ?? pass
		);
	},
	calibrations: [
		{
			name: "half a step off",
			law: LAW.B2,
			history: { constructed: "value between grid points" },
			corrupt: withResult((got, plan) => got + plan.step / 2),
		},
		{
			name: "floating-point noise",
			law: LAW.B2,
			history: { constructed: "tenth steps" },
			corrupt: withResult((got) => got + 2 ** -50),
		},
	],
});

type WideHistory = { value: number; low: number; span: number; step: number };
const finite = (max: number) =>
	fc.double({ min: -max, max, noNaN: true, noDefaultInfinity: true });
const WIDE_STATES = {
	exponent: "step written in exponent notation",
	narrow: "range narrower than one step",
	huge: "magnitude above 1e9",
} as const;
oracleProperty({
	id: "snap.no-throw",
	law: {
		statement:
			"For every finite value, min ≤ max and step > 0, snapValueToStep returns without throwing.",
		authority:
			"Approved by David Di Biase (GitHub davedbase), 2026-12-05: the helper is called from render and event handlers, where a throw halts the component.",
		limits: "Magnitudes stay within ±1e12 and steps within [1e-10, 1e6].",
	},
	histories: {
		arbitrary: fc.record({
			value: finite(1e12),
			low: finite(1e12),
			span: fc.double({ min: 0, max: 1e6, noNaN: true }),
			step: fc.oneof(
				fc.constantFrom(1e-7, 1e-10, 0.1, 3, 2.5),
				fc.double({ min: 1e-10, max: 1e6, noNaN: true }),
			),
		}),
		...budget,
		states: [WIDE_STATES.exponent, WIDE_STATES.narrow],
		measured: [WIDE_STATES.huge],
		constructed: [
			{
				name: "tiny step in exponent notation",
				enters: [WIDE_STATES.exponent, WIDE_STATES.narrow],
				build: (g: WideHistory): WideHistory => ({
					...g,
					value: 1,
					low: 0,
					span: 1e-11,
					step: 1e-7,
				}),
			},
		],
	},
	resolve: (h: WideHistory): Plan => ({
		value: h.value,
		min: h.low,
		max: h.low + h.span,
		step: h.step,
		unit: 1,
	}),
	owns: ["src/number.ts#snapValueToStep"],
	model: (plan: Plan) => {
		const states: string[] = [];
		if (String(plan.step).includes("e")) states.push(WIDE_STATES.exponent);
		if (plan.max! - plan.min! < plan.step) states.push(WIDE_STATES.narrow);
		if (Math.abs(plan.value) > 1e9 || Math.abs(plan.min!) > 1e9)
			states.push(WIDE_STATES.huge);
		return { states };
	},
	reached: (
		_p: Plan,
		_t: ReadonlyArray<Observation>,
		e: { states: string[] },
	) => e.states,
	driver,
	check: (_plan: Plan, trace) => {
		const error = thrown(trace);
		return error
			? violation("error", `threw: ${String(error.value)}`, LAW.B5)
			: pass;
	},
	calibrations: [
		{
			name: "a throw",
			law: LAW.B5,
			history: { constructed: "tiny step in exponent notation" },
			corrupt: (trace) => [
				...trace,
				{ ...trace[0]!, checkpoint: "error", value: "Error: boom" },
			],
		},
	],
});
