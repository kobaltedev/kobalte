import type { RangeValue } from "@kobalte/utils";
import { type Accessor, createMemo, createSignal, untrack } from "solid-js";
import { createControllableSignal } from "../primitives/index.ts";

export type RangeSide = "start" | "end";

/** The value each side of a range field currently holds, before the range is complete. */
export interface RangeDraft<T> {
	start?: T;
	end?: T;
}

export interface CreateRangeFieldStateProps<T> {
	/** The controlled range. `null` is controlled and empty, `undefined` is uncontrolled. */
	value: Accessor<RangeValue<T> | null | undefined>;

	/** The initial range when uncontrolled. */
	defaultValue: Accessor<RangeValue<T> | null | undefined>;

	/** Called with a complete range, or with `null` when a complete range becomes incomplete. */
	onChange: (value: RangeValue<T> | null) => void;

	/** Whether a side's value is complete enough to be part of an emitted range. */
	isComplete: (value: T | undefined) => value is T;
}

export interface RangeFieldState<T> {
	/** The committed range. */
	range: Accessor<RangeValue<T> | null | undefined>;

	/** The value each side holds, including a side whose partner is still empty. */
	draft: Accessor<RangeDraft<T>>;

	/** Sets one side; emits the range when both sides are complete. */
	setSide: (side: RangeSide, value: T | undefined) => void;

	/** Restores the default range (form reset). */
	reset: () => void;

	/**
	 * Counts the times the draft was re-seeded from a range written from outside, so a side
	 * that keeps partly entered segments outside the draft (a date side) can clear them.
	 */
	seedGeneration: Accessor<number>;
}

function seed<T>(range: RangeValue<T> | null | undefined): RangeDraft<T> {
	return range ? { start: range.start, end: range.end } : {};
}

/**
 * The shared value model of `DateRangeField` and `TimeRangeField`.
 *
 * Each side writes into a draft. The range is only emitted once both sides are complete,
 * and `null` is emitted when a complete range becomes incomplete, so `onChange` never sees
 * half a range. A range that arrives from outside (a parent write, a calendar selection)
 * re-seeds the draft; a range this field just emitted keeps it, so clearing one side does
 * not wipe the other.
 */
export function createRangeFieldState<T>(
	props: CreateRangeFieldStateProps<T>,
): RangeFieldState<T> {
	// The emission the draft has not seen yet: the range this field emitted and the range it
	// replaced. Every emission bumps `emissions`, so the draft re-runs in the flush that
	// follows it and consumes the token there, whether the range changed (accepted) or not
	// (a controlled parent rejected it). A later outside write, even of the same value,
	// finds no token and re-seeds.
	type Emission = {
		value: RangeValue<T> | null;
		before: RangeValue<T> | null;
	};
	let pending: Emission | undefined;
	let seedCount = 0;

	const [emissions, setEmissions] = createSignal(0);

	const [range, setRange] = createControllableSignal<
		RangeValue<T> | null | undefined
	>({
		value: props.value,
		defaultValue: props.defaultValue,
		onChange: (value) => props.onChange(value ?? null),
	});

	const [draft, setDraft] = createSignal<RangeDraft<T>>((prev) => {
		emissions();
		const current = range() ?? null;
		const emission = pending;
		pending = undefined;

		if (
			prev !== undefined &&
			emission !== undefined &&
			(current === emission.value || current === emission.before)
		) {
			return prev;
		}

		seedCount++;
		return seed(current);
	});

	const seedGeneration = createMemo(() => {
		draft();
		return seedCount;
	});

	const emit = (value: RangeValue<T> | null) => {
		pending = {
			value,
			before: pending ? pending.before : (untrack(range) ?? null),
		};
		setEmissions((n) => n + 1);
		setRange(value);
	};

	const setSide = (side: RangeSide, value: T | undefined) => {
		// A pending write is invisible to reads until the flush, so use what the setter returns.
		const next = setDraft((prev) => ({ ...prev, [side]: value }));

		if (props.isComplete(next.start) && props.isComplete(next.end)) {
			emit({ start: next.start, end: next.end });
		} else if (untrack(range) != null) {
			emit(null);
		}
	};

	const reset = () => {
		const defaultValue = untrack(props.defaultValue) ?? null;

		pending = undefined;
		setDraft(seed(defaultValue));

		// A pristine uncontrolled field holds `undefined`; writing `null` over it would call
		// `onChange` for a reset that changed nothing.
		if ((untrack(range) ?? null) !== defaultValue) {
			setRange(defaultValue);
		}
	};

	return { range, draft, setSide, reset, seedGeneration };
}
