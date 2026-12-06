/*
 * This oracle owns NumberField stepping and clamping: the value a user gets
 * from the arrow, page, Home and End keys, the increment and decrement
 * buttons, and a typed value committed on blur. It is checked on the input's
 * aria-valuenow after every action. The snapping itself is `snapValueToStep`,
 * owned by packages/utils/src/number.oracle.ts.
 *
 * ```tsx
 * <NumberField minValue={0} maxValue={10} step={3} />  End, ArrowUp  // → 10, then 10: never down
 * <NumberField maxValue={0} />  type 5, blur                          // → 0
 * <NumberField step={2.5} defaultValue={5} />  ArrowUp                // → 7.5 exactly
 * ```
 *
 * B1 in range: after every key press, button press or blur, the value is in
 * [minValue, maxValue], including limits of 0 (number-field.mdx: minValue and
 * maxValue are "The smallest/largest value allowed in the number field").
 * B3 direction: from a value in range, ArrowUp, PageUp and the increment
 * button never lower the value; ArrowDown, PageDown and the decrement button never raise it. At the
 * limit it stays (number-field.mdx follows the WAI-ARIA Spinbutton pattern:
 * "Up Arrow: Increases the value"; HTML stepUp() refuses to decrease).
 * B4 step size and ends: from a value on the grid min + k·step with a whole
 * step to spare, ArrowUp and ArrowDown move exactly step; from a value on the
 * grid min + k·largeStep with a whole largeStep to spare, PageUp and PageDown
 * move exactly largeStep (default 10 × step). Home and End set minValue and
 * maxValue (Spinbutton pattern).
 * B5 no throw: no action throws.
 * B6 off-grid steps: from a value in range between grid points (typed, or
 * after End at an off-grid max), ArrowUp and the increment button go to the
 * nearest grid point min + k·step above it, ArrowDown and the decrement button
 * to the nearest one below, and the page keys likewise on the largeStep grid;
 * with no such grid point inside the range, the value stays (HTML stepUp():
 * a value off the step base snaps to it, and never moves the wrong way).
 * B7 keys don't scroll: the arrow, page, Home and End keys have their default
 * prevented, so the page and the caret don't move.
 * B1 also covers the value a form submits: the hidden input holds the same
 * value as the field (empty when the field is empty).
 * B6, B7 and the hidden-input part of B1 were decided by David Di Biase on
 * 2026-12-06.
 *
 * B1 covers a limit with more decimals than the display shows (decided by
 * David Di Biase, 2026-12-06). With maxValue 0.0199 and the default format (3
 * fraction digits), typing 0.02 used to commit 0.02: the clamp gave 0.0199,
 * the display rounded it to "0.02", and the text became the value. The value
 * now stays the clamped number while the text shows the rounding, as in Base
 * UI, which clamps again after rounding and never takes its value from the
 * display. React Aria has the same bug; Zag has it only with formatOptions.
 *
 * Each law is a relation between the value before and after one action, so the
 * check walks the observed values pairwise and needs no prediction of the
 * whole run; the model only names what a plan is about to exercise. Exact
 * values are compared in whole units of 0.0001, which every generated number
 * is a whole count of.
 *
 * Limits: minValue and maxValue are always given. Values stay within ±60, with
 * at most two decimals for limits and steps (four for a max just under a grid
 * point). A typed value is committed with the input's change event, which a
 * browser fires on blur. Page keys are judged for exact size only from the
 * largeStep grid: from elsewhere they first snap to it (as React Aria's do).
 * Wheel and formatting options are not driven.
 *
 * Modifier keys, format={false} and fields without limits are not driven.
 */
import { fireEvent, render } from "@solidjs/testing-library";
import {
	differs,
	type Observation,
	oracleProperty,
	pass,
	violation,
} from "@tanstack/oracles";
import fc from "fast-check";
import { flush } from "solid-js";

import * as NumberField from "./index.tsx";

const LAW = {
	B1: "B1 in range",
	B3: "B3 direction",
	B4: "B4 step size and ends",
	B5: "B5 no throw",
	B6: "B6 off-grid steps",
	B7: "B7 keys don't scroll",
} as const;

// ---------------------------------------------------------------- grammar

const UNIT = 10_000;
const STEPS = [0.01, 0.1, 0.25, 0.3, 0.5, 1, 2.5, 3, 7];
const KEYS = [
	"ArrowUp",
	"ArrowDown",
	"PageUp",
	"PageDown",
	"Home",
	"End",
] as const;
type Key = (typeof KEYS)[number];
type Action =
	| { kind: "key"; key: Key }
	| { kind: "button"; dir: "increment" | "decrement" }
	| { kind: "commit"; text: string }
	| { kind: "type"; text: string };
type Plan = {
	min: number;
	max: number;
	step: number;
	largeStep: number | undefined;
	start: number;
	actions: Action[];
};

/** Limits in units; `zero` pins one limit to 0, `under` puts max just under a grid point. */
type Limits =
	| { kind: "free"; min: number; span: number }
	| { kind: "zeroMax"; span: number }
	| { kind: "zeroMin"; span: number }
	| { kind: "under"; min: number; k: number; eps: number };
type History = {
	limits: Limits;
	step: number;
	/** largeStep: a whole multiple of step, any number of cents, or the default. */
	large:
		| { kind: "multiple"; m: number }
		| { kind: "free"; units: number }
		| undefined;
	/** Where the start value sits in the range, as a fraction of 1000. */
	at: number;
	actions: Action[];
};

const cents = (lo: number, hi: number) =>
	fc.integer({ min: lo * 100, max: hi * 100 }).map(
		(c) => c * 100,
		(u) => {
			if (typeof u !== "number" || u % 100 !== 0) throw new Error("not cents");
			return u / 100;
		},
	);
const limitsArb: fc.Arbitrary<Limits> = fc.oneof(
	fc.record({
		kind: fc.constant("free" as const),
		min: cents(-20, 20),
		span: cents(0, 30),
	}),
	fc.record({ kind: fc.constant("zeroMax" as const), span: cents(0, 30) }),
	fc.record({ kind: fc.constant("zeroMin" as const), span: cents(0, 30) }),
	fc.record({
		kind: fc.constant("under" as const),
		min: cents(-20, 20),
		k: fc.integer({ min: 1, max: 12 }),
		/** How far under the grid point max sits, in units of 0.0001. */
		eps: fc.constantFrom(1, 10, 100),
	}),
);
const keyArb = fc.record({
	kind: fc.constant("key" as const),
	key: fc.constantFrom(...KEYS),
});
const buttonArb = fc.record({
	kind: fc.constant("button" as const),
	dir: fc.constantFrom("increment" as const, "decrement" as const),
});
const textArb = fc.integer({ min: -6000, max: 6000 }).map(
	(c) => String(c / 100),
	(t) => {
		if (typeof t !== "string") throw new Error("not text");
		return Math.round(Number(t) * 100);
	},
);
const commitArb = fc.record({
	kind: fc.constant("commit" as const),
	text: fc.oneof(
		{ weight: 6, arbitrary: textArb },
		{ weight: 1, arbitrary: fc.constant("") },
	),
});
/** Typing without leaving the field: the value is not committed yet. */
const typeArb = fc.record({
	kind: fc.constant("type" as const),
	text: textArb,
});
const historyOf = (action: fc.Arbitrary<Action>) =>
	fc.record({
		limits: limitsArb,
		step: fc.constantFrom(...STEPS),
		large: fc.option(
			fc.oneof(
				fc.record({
					kind: fc.constant("multiple" as const),
					m: fc.integer({ min: 2, max: 5 }),
				}),
				fc.record({
					kind: fc.constant("free" as const),
					units: cents(0.05, 8),
				}),
			),
			{ nil: undefined },
		),
		at: fc.integer({ min: 0, max: 1000 }),
		actions: fc.array(action, { minLength: 1, maxLength: 8 }),
	});

const u = (x: number) => Math.round(x * UNIT);

function resolve(h: History): Plan {
	const S = u(h.step);
	let M: number;
	let X: number;
	switch (h.limits.kind) {
		case "free":
			M = h.limits.min;
			X = M + Math.max(h.limits.span, S);
			break;
		case "zeroMax":
			X = 0;
			M = -Math.max(h.limits.span, S);
			break;
		case "zeroMin":
			M = 0;
			X = Math.max(h.limits.span, S);
			break;
		case "under":
			M = h.limits.min;
			X = M + Math.max(h.limits.k * S - h.limits.eps, S);
			break;
	}
	// The start value is a whole count of cents inside the range.
	const start = Math.round((M + ((X - M) * h.at) / 1000) / 100) * 100;
	return {
		min: M / UNIT,
		max: X / UNIT,
		step: h.step,
		largeStep:
			h.large === undefined
				? undefined
				: h.large.kind === "multiple"
					? (S * h.large.m) / UNIT
					: h.large.units / UNIT,
		start: Math.min(Math.max(start, M), X) / UNIT,
		actions: h.actions,
	};
}

// ------------------------------------------------------------------ model

const STATES = {
	zeroLimit: "a limit of 0",
	commitOutside: "typed a value outside the range, then blurred",
	stepFromOutside: "stepped from a typed value outside the range",
	stepFromEmpty: "stepped from an empty field",
	finerLimit: "committed past a limit with more decimals than the display",
	offGridStep: "stepped from a value between grid points",
	offGridStay: "no grid point in range in the step's direction",
	keyPressed: "a step key pressed",
	offGridMax: "max off the step grid",
	upAtMax: "an up action at max",
	downAtMin: "a down action at min",
	upAtOffGridMax: "an up action at an off-grid max",
	interiorStep: "arrow key with a whole step to spare",
	interiorPage: "page key with a whole largeStep to spare",
	button: "increment or decrement button pressed",
	ends: "Home or End pressed",
} as const;
const ALL_STATES = Object.values(STATES);

type Expected = { states: string[] };

/** What the plan sets up before it runs; states that depend on the values reached come from the trace. */
function model(plan: Plan): Expected {
	const states = new Set<string>();
	if (plan.min === 0 || plan.max === 0) states.add(STATES.zeroLimit);
	if ((u(plan.max) - u(plan.min)) % u(plan.step) !== 0)
		states.add(STATES.offGridMax);
	for (const a of plan.actions) {
		if (a.kind === "commit") {
			const v = Number(a.text);
			// Intl.NumberFormat shows at most 3 fraction digits by default.
			const finer = (x: number) => u(x) % 10 !== 0;
			if (
				(v > plan.max && finer(plan.max)) ||
				(v < plan.min && finer(plan.min))
			)
				states.add(STATES.finerLimit);
			if (v < plan.min || v > plan.max) states.add(STATES.commitOutside);
		}
		if (a.kind === "button") states.add(STATES.button);
		if (a.kind === "key") states.add(STATES.keyPressed);
		if (a.kind === "key" && (a.key === "Home" || a.key === "End"))
			states.add(STATES.ends);
	}
	return { states: [...states] };
}

// ------------------------------------------------------- driver and check

const describeAction = (a: Action) =>
	a.kind === "key"
		? a.key
		: a.kind === "button"
			? a.dir
			: a.kind === "type"
				? `type ${a.text}`
				: `type ${a.text}, blur`;
const checkpointOf = (i: number, a: Action) => `${i} ${describeAction(a)}`;

/** Renders a real NumberField, runs the plan and records aria-valuenow after every action. */
async function driver(
	plan: Plan,
	observe: (checkpoint: string, value: unknown) => void,
) {
	let r: ReturnType<typeof render>;
	try {
		r = render(() => (
			<NumberField.Root
				minValue={plan.min}
				maxValue={plan.max}
				step={plan.step}
				largeStep={plan.largeStep}
				defaultValue={plan.start}
			>
				<NumberField.Label>Amount</NumberField.Label>
				<NumberField.Input />
				<NumberField.IncrementTrigger data-testid="increment" />
				<NumberField.DecrementTrigger data-testid="decrement" />
				<NumberField.HiddenInput data-testid="hidden" />
			</NumberField.Root>
		));
	} catch (error) {
		observe("error render", String(error));
		return;
	}
	try {
		const input = r.getByRole("spinbutton") as HTMLInputElement;
		const hidden = r.getByTestId("hidden") as HTMLInputElement;
		const value = () => {
			const now = input.getAttribute("aria-valuenow");
			return now === null ? null : Number(now);
		};
		let prevented: boolean | undefined;
		flush();
		observe("initial", value());
		for (const [i, a] of plan.actions.entries()) {
			try {
				prevented = undefined;
				if (a.kind === "key") {
					// fireEvent returns false when the default was prevented.
					prevented = !fireEvent.keyDown(input, { key: a.key });
					fireEvent.keyUp(input, { key: a.key });
				} else if (a.kind === "button") {
					fireEvent.click(r.getByTestId(a.dir));
				} else {
					input.focus();
					input.value = a.text;
					fireEvent.input(input, {
						inputType: "insertFromPaste",
						data: a.text,
					});
					flush();
					if (a.kind === "commit") {
						fireEvent.change(input);
						input.blur();
					}
				}
				flush();
			} catch (error) {
				observe(`error ${i}`, String(error));
			}
			observe(checkpointOf(i, a), value());
			// What a form would submit, and whether the key scrolled the page.
			observe(`${checkpointOf(i, a)} hidden`, hidden.value);
			if (prevented !== undefined)
				observe(`${checkpointOf(i, a)} prevented`, prevented);
		}
	} finally {
		r.unmount();
	}
}

type Pair = {
	checkpoint: string;
	action: Action;
	before: number | null;
	after: number | null;
};
/** Each action with the value observed before and after it. */
function pairs(plan: Plan, trace: ReadonlyArray<Observation>): Pair[] {
	const at = (c: string) =>
		trace.find((o) => o.checkpoint === c)?.value as number | null | undefined;
	let before = at("initial") ?? null;
	return plan.actions.map((action, i) => {
		const checkpoint = checkpointOf(i, action);
		const after = at(checkpoint) ?? null;
		const pair = { checkpoint, action, before, after };
		before = after;
		return pair;
	});
}

const isUp = (a: Action) =>
	(a.kind === "key" && (a.key === "ArrowUp" || a.key === "PageUp")) ||
	(a.kind === "button" && a.dir === "increment");
const isDown = (a: Action) =>
	(a.kind === "key" && (a.key === "ArrowDown" || a.key === "PageDown")) ||
	(a.kind === "button" && a.dir === "decrement");
const largeStepOf = (plan: Plan) => plan.largeStep ?? plan.step * 10;

/**
 * The value an action owes, in units: B4 from a value on the grid with a whole
 * step to spare, and Home/End; B6 from any other value in range (the nearest
 * grid point in the action's direction, or no move when there is none).
 */
function owed(
	plan: Plan,
	p: Pair,
): { units: number; law: typeof LAW.B4 | typeof LAW.B6 } | undefined {
	if (p.before === null) return undefined;
	if (p.action.kind === "key" && p.action.key === "Home")
		return { units: u(plan.min), law: LAW.B4 };
	if (p.action.kind === "key" && p.action.key === "End")
		return { units: u(plan.max), law: LAW.B4 };
	const page =
		p.action.kind === "key" &&
		(p.action.key === "PageUp" || p.action.key === "PageDown");
	const arrow =
		(p.action.kind === "key" &&
			(p.action.key === "ArrowUp" || p.action.key === "ArrowDown")) ||
		p.action.kind === "button";
	if (!page && !arrow) return undefined;
	const size = u(page ? largeStepOf(plan) : plan.step);
	const B = u(p.before);
	const M = u(plan.min);
	const X = u(plan.max);
	// From a typed value outside the range, B1 decides.
	if (B < M || B > X) return undefined;
	const up = isUp(p.action);
	const onGrid = (B - M) % size === 0;
	const target = up
		? M + (Math.floor((B - M) / size) + 1) * size
		: M + (Math.ceil((B - M) / size) - 1) * size;
	const inRange = target >= M && target <= X;
	if (onGrid && inRange) return { units: target, law: LAW.B4 };
	// At a limit B3 decides; elsewhere B6: the nearest grid point, or stay.
	if (B === (up ? X : M)) return undefined;
	return { units: inRange ? target : B, law: LAW.B6 };
}

function firstError(trace: ReadonlyArray<Observation>) {
	const error = trace.find((o) => o.checkpoint.startsWith("error"));
	return error
		? violation(error.checkpoint, `threw: ${String(error.value)}`, LAW.B5)
		: undefined;
}

/**
 * A commit that may leave the field empty: clearing it, or text the field
 * refuses as input (a minus sign when minValue ≥ 0 — NumberParser's
 * isValidPartialNumber), which leaves whatever was there before.
 */
function mayLeaveEmpty(plan: Plan, a: Action) {
	return (
		a.kind === "commit" &&
		(a.text === "" || (a.text.startsWith("-") && plan.min >= 0))
	);
}

function checkInRange(plan: Plan, trace: ReadonlyArray<Observation>) {
	const error = firstError(trace);
	if (error) return error;
	for (const p of pairs(plan, trace)) {
		// Typing is not committed until blur, so it may leave the range.
		if (p.action.kind === "type") continue;
		// Only clearing the field, or committing text it refuses, may leave it
		// empty; every other action leaves a value.
		if (p.after === null && mayLeaveEmpty(plan, p.action)) continue;
		if (p.after === null || p.after < plan.min || p.after > plan.max)
			return violation(p.checkpoint, "the value left the range", LAW.B1, {
				actual: p.after,
				expected: `a value in [${plan.min}, ${plan.max}]`,
			});
	}
	// The value a form submits is the same value.
	for (const p of pairs(plan, trace)) {
		if (p.action.kind === "type") continue;
		const c = `${p.checkpoint} hidden`;
		const submitted = trace.find((o) => o.checkpoint === c)?.value as
			| string
			| undefined;
		const d = differs(
			c,
			LAW.B1,
			submitted === "" ? null : Number(submitted),
			p.after,
		);
		if (d) return d;
	}
	return pass;
}

function checkDirection(plan: Plan, trace: ReadonlyArray<Observation>) {
	const error = firstError(trace);
	if (error) return error;
	for (const p of pairs(plan, trace)) {
		if (p.before === null || p.after === null) continue;
		// From a typed value outside the range, B1 decides (see the law).
		if (p.before < plan.min || p.before > plan.max) continue;
		const up = isUp(p.action);
		const down = isDown(p.action);
		if (!up && !down) continue;
		const atLimit = up ? p.before === plan.max : p.before === plan.min;
		if (atLimit) {
			const d = differs(p.checkpoint, LAW.B3, p.after, p.before);
			if (d) return d;
		} else if (up ? p.after < p.before : p.after > p.before) {
			return violation(
				p.checkpoint,
				up
					? "an up action lowered the value"
					: "a down action raised the value",
				LAW.B3,
				{ actual: p.after, expected: `${up ? "≥" : "≤"} ${p.before}` },
			);
		}
	}
	return pass;
}

function checkStepSize(plan: Plan, trace: ReadonlyArray<Observation>) {
	const error = firstError(trace);
	if (error) return error;
	for (const p of pairs(plan, trace)) {
		const o = owed(plan, p);
		if (o === undefined) continue;
		const d = differs(p.checkpoint, o.law, p.after, o.units / UNIT);
		if (d) return d;
	}
	return pass;
}

/** B7: the arrow, page, Home and End keys have their default prevented, so the page does not scroll. */
function checkKeysPrevented(plan: Plan, trace: ReadonlyArray<Observation>) {
	const error = firstError(trace);
	if (error) return error;
	for (const [i, a] of plan.actions.entries()) {
		if (a.kind !== "key") continue;
		const c = `${checkpointOf(i, a)} prevented`;
		const d = differs(
			c,
			LAW.B7,
			trace.find((o) => o.checkpoint === c)?.value,
			true,
		);
		if (d) return d;
	}
	return pass;
}

/** States that depend on the values the run reached. */
function reached(
	plan: Plan,
	trace: ReadonlyArray<Observation>,
	expected: Expected,
) {
	const states = new Set(expected.states);
	const offGrid = expected.states.includes(STATES.offGridMax);
	for (const p of pairs(plan, trace)) {
		if (isUp(p.action) && p.before === plan.max) {
			states.add(STATES.upAtMax);
			if (offGrid) states.add(STATES.upAtOffGridMax);
		}
		if (isDown(p.action) && p.before === plan.min) states.add(STATES.downAtMin);
		if (
			(isUp(p.action) || isDown(p.action)) &&
			p.before !== null &&
			(p.before < plan.min || p.before > plan.max)
		)
			states.add(STATES.stepFromOutside);
		if ((isUp(p.action) || isDown(p.action)) && p.before === null)
			states.add(STATES.stepFromEmpty);
		const o = owed(plan, p);
		if (o?.law === LAW.B4 && p.action.kind === "key") {
			if (p.action.key.startsWith("Page")) states.add(STATES.interiorPage);
			else if (p.action.key.startsWith("Arrow"))
				states.add(STATES.interiorStep);
		}
		if (o?.law === LAW.B6) {
			states.add(STATES.offGridStep);
			if (o.units === u(p.before!)) states.add(STATES.offGridStay);
		}
	}
	return [...states];
}

/** A wrong answer for calibration: replace the value after the first action matching `pick`. */
const corruptFirst =
	(
		pick: (p: Pair, plan: Plan) => boolean,
		wrong: (p: Pair, plan: Plan) => number,
	) =>
	(trace: ReadonlyArray<Observation>, plan: Plan) => {
		const p = pairs(plan, trace).find((q) => pick(q, plan));
		if (!p) return undefined;
		return trace.map((o) =>
			o.checkpoint === p.checkpoint ? { ...o, value: wrong(p, plan) } : o,
		);
	};

const statesFor = (own: string[]) => ({
	states: own,
	measured: ALL_STATES.filter((s) => !own.includes(s)),
});
const budget = { runs: 60, fixedSeeds: [20261206] };
const shared = { resolve, model, reached, driver };
const at = (h: History, patch: Partial<History>): History => ({
	...h,
	...patch,
});
const key = (k: Key): Action => ({ kind: "key", key: k });

// ------------------------------------------------------------- properties

oracleProperty({
	id: "number-field.in-range",
	law: {
		statement:
			"For every NumberField with minValue ≤ maxValue, after every key press, button press or blur, aria-valuenow is in [minValue, maxValue], including limits of 0, and the hidden input a form submits holds that same value.",
		authority:
			'number-field.mdx: minValue/maxValue are "The smallest/largest value allowed in the number field". Approved by David Di Biase (GitHub davedbase), 2026-12-05; the hidden input added 2026-12-06.',
		limits:
			"minValue and maxValue are always given. A typed value is committed with the change event a browser fires on blur; until then it is not judged. Only clearing the field, or text it refuses (a minus sign when minValue ≥ 0), may leave it empty. Values stay within ±60.",
	},
	histories: {
		arbitrary: historyOf(
			fc.oneof(
				{ weight: 2, arbitrary: commitArb },
				{ weight: 1, arbitrary: typeArb },
				{ weight: 2, arbitrary: keyArb },
				{ weight: 1, arbitrary: buttonArb },
			),
		),
		...budget,
		...statesFor([
			STATES.zeroLimit,
			STATES.commitOutside,
			STATES.stepFromOutside,
			STATES.stepFromEmpty,
			STATES.finerLimit,
		]),
		constructed: [
			{
				name: "type above a max of 0",
				enters: [STATES.zeroLimit, STATES.commitOutside],
				build: (g: History) =>
					at(g, {
						limits: { kind: "zeroMax", span: 100_000 },
						step: 1,
						actions: [{ kind: "commit", text: "5" }],
					}),
			},
			{
				name: "type above max, then ArrowUp",
				enters: [STATES.stepFromOutside],
				build: (g: History) =>
					at(g, {
						limits: { kind: "free", min: 0, span: 100_000 },
						step: 1,
						actions: [{ kind: "type", text: "50" }, key("ArrowUp")],
					}),
			},
			{
				name: "type past a max with four decimals",
				enters: [STATES.finerLimit, STATES.commitOutside],
				build: (g: History) =>
					at(g, {
						limits: { kind: "under", min: 0, k: 2, eps: 1 },
						step: 0.01,
						actions: [{ kind: "commit", text: "0.02" }],
					}),
			},
			{
				name: "clear, then ArrowUp",
				enters: [STATES.stepFromEmpty],
				build: (g: History) =>
					at(g, {
						limits: { kind: "free", min: 50_000, span: 100_000 },
						step: 1,
						actions: [{ kind: "commit", text: "" }, key("ArrowUp")],
					}),
			},
		],
	},
	owns: [
		"src/number-field/number-field-root.tsx#varyValue",
		"src/number-field/number-field-root.tsx#format",
		"src/number-field/number-field-root.tsx#handleDecimalOperation",
		"src/number-field/number-field-input.tsx#onKeyDown",
	],
	...shared,
	check: checkInRange,
	calibrations: [
		{
			name: "value above max",
			law: LAW.B1,
			history: { constructed: "type above a max of 0" },
			corrupt: corruptFirst(
				() => true,
				(_p, plan) => plan.max + 1,
			),
		},
	],
});

oracleProperty({
	id: "number-field.direction",
	law: {
		statement:
			"For every NumberField value in [minValue, maxValue], ArrowUp, PageUp and the increment button never lower it, and ArrowDown, PageDown and the decrement button never raise it; at the limit the value stays. (From a typed value outside the range, B1 wins: the step brings it inside.)",
		authority:
			'number-field.mdx:40 "Follows the WAI ARIA Spinbutton design pattern" ("Up Arrow: Increases the value"); HTML stepUp(): "if … value is less than valueBeforeStepping, then return". Approved by David Di Biase (GitHub davedbase), 2026-12-05; narrowed to values in range on 2026-12-06, when B1 and B3 conflicted on a typed value outside the range and B1 was chosen to win (as in React Aria and Zag).',
		limits:
			"minValue and maxValue are always given and the start value is inside them. Values stay within ±60. Where an up action lands from a value between grid points is not judged (open question: the nearest grid point above, as HTML stepUp() does).",
	},
	histories: {
		arbitrary: historyOf(
			fc.oneof(
				{ weight: 3, arbitrary: keyArb },
				{ weight: 1, arbitrary: buttonArb },
				{ weight: 1, arbitrary: commitArb },
				{ weight: 1, arbitrary: typeArb },
			),
		),
		...budget,
		...statesFor([
			STATES.upAtMax,
			STATES.downAtMin,
			STATES.upAtOffGridMax,
			STATES.offGridMax,
			STATES.button,
		]),
		constructed: [
			{
				name: "End, then ArrowUp at an off-grid max",
				enters: [STATES.upAtMax, STATES.upAtOffGridMax, STATES.offGridMax],
				build: (g: History) =>
					at(g, {
						limits: { kind: "free", min: 0, span: 100_000 },
						step: 3,
						actions: [key("End"), key("ArrowUp")],
					}),
			},
			{
				name: "Home, then the decrement button",
				enters: [STATES.downAtMin, STATES.button],
				build: (g: History) =>
					at(g, {
						actions: [key("Home"), { kind: "button", dir: "decrement" }],
					}),
			},
		],
	},
	owns: [
		"src/number-field/number-field-root.tsx#varyValue",
		"src/number-field/number-field-root.tsx#format",
		"src/number-field/number-field-root.tsx#handleDecimalOperation",
		"src/number-field/number-field-input.tsx#onKeyDown",
	],
	...shared,
	check: checkDirection,
	calibrations: [
		{
			name: "ArrowUp lowers",
			law: LAW.B3,
			history: { constructed: "End, then ArrowUp at an off-grid max" },
			corrupt: corruptFirst(
				(p) => isUp(p.action),
				(p, plan) => (p.before ?? 0) - plan.step,
			),
		},
	],
});

oracleProperty({
	id: "number-field.step-size",
	law: {
		statement:
			"For every value on the grid minValue + k·step with a whole step to spare, ArrowUp/ArrowDown and the buttons move exactly step; for every value on the grid minValue + k·largeStep with a whole largeStep to spare, PageUp/PageDown move exactly largeStep (default 10 × step); Home and End set minValue and maxValue (B4). From any other value in range, a step goes to the nearest grid point in its direction, or stays when there is none inside the range (B6).",
		authority:
			'WAI-ARIA Spinbutton pattern, followed per number-field.mdx:40; number-field.mdx: step "The amount that the input value changes when incrementing or decrementing", largeStep defaults to 10 × step. Approved by David Di Biase (GitHub davedbase), 2026-12-05. End goes to the exact maxValue even when it is off the step grid, as the WAI-ARIA Spinbutton pattern says ("End: If the spinbutton has a maximum value, sets the value to its maximum"); React Aria goes to the last grid point instead (decision by David Di Biase, 2026-12-06). B6: HTML stepUp()/stepDown() snap a value off the step base onto it; decision by David Di Biase, 2026-12-06.',
		limits:
			"From a typed value outside the range, B1 decides; at a limit, B3 decides. minValue and maxValue are always given. Values stay within ±60.",
	},
	histories: {
		arbitrary: historyOf(
			fc.oneof(
				{ weight: 4, arbitrary: keyArb },
				{ weight: 1, arbitrary: buttonArb },
				{ weight: 1, arbitrary: commitArb },
				{ weight: 1, arbitrary: typeArb },
			),
		),
		...budget,
		...statesFor([
			STATES.interiorStep,
			STATES.interiorPage,
			STATES.ends,
			STATES.offGridStep,
			STATES.offGridStay,
		]),
		constructed: [
			{
				name: "steps of 2.5 from min",
				enters: [STATES.interiorStep, STATES.ends],
				build: (g: History) =>
					at(g, {
						limits: { kind: "free", min: 0, span: 300_000 },
						step: 2.5,
						large: undefined,
						actions: [
							key("Home"),
							key("ArrowUp"),
							key("ArrowUp"),
							key("ArrowDown"),
						],
					}),
			},
			{
				name: "a page from min",
				enters: [STATES.interiorPage, STATES.ends],
				build: (g: History) =>
					at(g, {
						limits: { kind: "free", min: 0, span: 300_000 },
						step: 0.1,
						large: { kind: "multiple", m: 3 },
						actions: [key("Home"), key("PageUp"), key("PageUp")],
					}),
			},
			{
				name: "ArrowUp from a typed value between grid points",
				enters: [STATES.offGridStep],
				build: (g: History) =>
					at(g, {
						limits: { kind: "free", min: 0, span: 100_000 },
						step: 1,
						actions: [
							{ kind: "type", text: "3.5" },
							key("ArrowUp"),
							key("ArrowDown"),
						],
					}),
			},
			{
				name: "ArrowDown from an off-grid max",
				enters: [STATES.offGridStep, STATES.offGridStay],
				build: (g: History) =>
					at(g, {
						limits: { kind: "free", min: 0, span: 100_000 },
						step: 3,
						actions: [
							{ kind: "type", text: "9.5" },
							key("ArrowUp"),
							key("End"),
							key("ArrowDown"),
						],
					}),
			},
		],
	},
	owns: [
		"src/number-field/number-field-root.tsx#varyValue",
		"src/number-field/number-field-root.tsx#format",
		"src/number-field/number-field-root.tsx#handleDecimalOperation",
		"src/number-field/number-field-input.tsx#onKeyDown",
	],
	...shared,
	check: checkStepSize,
	calibrations: [
		{
			name: "a step of the wrong size",
			law: LAW.B4,
			history: { constructed: "steps of 2.5 from min" },
			corrupt: corruptFirst(
				(p) => p.action.kind === "key" && p.action.key === "ArrowUp",
				(p, plan) => (p.before ?? 0) + plan.step / 2,
			),
		},
		{
			name: "a step past the nearest grid point",
			law: LAW.B6,
			history: {
				constructed: "ArrowUp from a typed value between grid points",
			},
			corrupt: corruptFirst(
				(p) => p.action.kind === "key" && p.action.key === "ArrowUp",
				() => 5,
			),
		},
	],
});

oracleProperty({
	id: "number-field.keys-dont-scroll",
	law: {
		statement:
			"For every ArrowUp, ArrowDown, PageUp, PageDown, Home and End key pressed in the input, its default is prevented, so the page and the caret do not move.",
		authority:
			"Decision by David Di Biase (GitHub davedbase), 2026-12-06. These keys belong to the spinbutton while it has focus (WAI-ARIA Spinbutton pattern, number-field.mdx:40).",
		limits: "Only unmodified keys are pressed.",
	},
	histories: {
		arbitrary: historyOf(keyArb),
		...budget,
		...statesFor([STATES.keyPressed]),
		constructed: [
			{
				name: "every step key once",
				enters: [STATES.keyPressed],
				build: (g: History) => at(g, { actions: KEYS.map((k) => key(k)) }),
			},
		],
	},
	owns: [
		"src/number-field/number-field-root.tsx#varyValue",
		"src/number-field/number-field-root.tsx#format",
		"src/number-field/number-field-root.tsx#handleDecimalOperation",
		"src/number-field/number-field-input.tsx#onKeyDown",
	],
	...shared,
	check: checkKeysPrevented,
	calibrations: [
		{
			name: "a key that scrolls",
			law: LAW.B7,
			history: { constructed: "every step key once" },
			corrupt: (trace) =>
				trace.map((o) =>
					o.checkpoint.endsWith("prevented") ? { ...o, value: false } : o,
				),
		},
	],
});
