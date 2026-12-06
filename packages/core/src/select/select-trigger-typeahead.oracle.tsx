/*
 * This oracle owns typeahead on a closed Select: which option is selected
 * after each key typed while focus is on the trigger and the listbox is
 * closed. It owns the trigger's keydown handling and the `createTypeSelect`
 * call it makes. Typeahead inside the open listbox is owned by
 * selection/typeahead.oracle.tsx.
 *
 * ```ts
 * Banana selected, type "b"        // → Blueberry: the next "b" option after the selected one
 * Apple selected, type "b","a"     // → Banana, then Banana stays: it still starts with "ba"
 * type "n","e","w"," ","y"         // → New York, and the listbox stays closed
 * disallowTypeAhead, type "b"      // → the selection does not change
 * multiple, type "b"               // → the selection does not change
 * ```
 *
 * S1 typing never deselects: in single selection, for every typed key on the
 * closed trigger, an option that typeahead lands on is selected, never toggled
 * off; with no match the selection stays.
 * S2 search from the selected option: the search follows the typeahead laws
 * A1–A3 with the selected option as the anchor: a first letter moves to the
 * next enabled option after it starting with that letter, wrapping; a longer
 * search keeps it while it still matches; a repeated letter cycles.
 * S3 Space opens only outside a search: no letter, and no Space typed during
 * a search, opens the listbox; a Space with no search active opens it
 * (select.mdx keyboard table: Space "opens the select").
 * S4 typeahead off: with disallowTypeAhead, typing never changes the selection.
 * S5 multiple selection: typing on the closed trigger never changes the
 * selection.
 *
 * Rationale (decided by David Di Biase, 2026-12-06, after comparing libraries;
 * see oracle-analysis.md). select.mdx promises "Typeahead to allow selecting
 * options by typing text, even without opening the listbox". S1–S3 are what
 * every library with closed-trigger typeahead does: React Aria, Radix, Zag,
 * Base UI and Chromium's <select> replace the selection rather than toggle it,
 * start from the selected option so a repeated letter cycles, and treat a Space
 * during a search as text. S4: no other library has a prop to turn trigger
 * typeahead off, but Kobalte's disallowTypeAhead says "Whether typeahead is
 * disabled", so it covers the trigger too. S5: React Aria, Zag and Base UI
 * turn trigger typeahead off for a multi-select, where a closed trigger has no
 * focused option to show; Kobalte toggled options in and out.
 *
 * The model is the typeahead step function with the selected option as the
 * anchor, written again here so this oracle stays independent of the other.
 * The driver renders a real Select, focuses the trigger, types with fake
 * timers 50 ms apart (600 ms for a pause) and reads the selection from the
 * hidden native <select> and the listbox state from aria-expanded.
 *
 * Limits: option names come from a small alphabet, never start with the same
 * letter twice, and include disabled options; there are no sections. A Space
 * with no search active is typed only as the last key, since it opens the
 * listbox. The trigger's other keys (Enter, the arrows), and disabled or
 * read-only Selects, are not driven: they are keyboard navigation, not
 * typeahead.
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
import { vi } from "vitest";

import * as Select from "./index.tsx";

const LAW = {
	S1: "S1 typing never deselects",
	S2: "S2 search from the selected option",
	S3: "S3 Space opens only outside a search",
	S4: "S4 typeahead off",
	S5: "S5 multiple selection",
	setup: "setup: initial selection",
} as const;
type LawName = (typeof LAW)[keyof typeof LAW];

// ---------------------------------------------------------------- grammar

type Item = { name: string; disabled: boolean };
type Action = { kind: "key"; key: string } | { kind: "pause" };
type Mode = "single" | "off" | "multiple";
type Plan = {
	items: Item[];
	/** Index of the option selected before typing, if any. */
	selected: number | undefined;
	mode: Mode;
	actions: Action[];
};

const NAMES: string[] = (() => {
	const out: string[] = [];
	const abc = ["a", "b", "c"];
	for (const x of abc) {
		out.push(x);
		for (const y of abc) {
			if (y === x) continue;
			out.push(x + y);
			for (const z of abc) out.push(x + y + z);
		}
	}
	return [...out, "Bca", "b a", "c ab"];
})();
const LETTERS = ["a", "b", "c", "B", "d"] as const;
const WORDS = [...NAMES.filter((n) => n.length > 1), "b c", "Ba"];

type History = {
	first: string;
	rest: Item[];
	/** Which option starts selected: none, or an index into the enabled options. */
	pick: number | undefined;
	chunks: { text: string }[];
	/** End with a pause and a Space, which opens the listbox. */
	openAtEnd: boolean;
};
const historyArb: fc.Arbitrary<History> = fc.record({
	first: fc.constantFrom(...NAMES),
	rest: fc.array(
		fc.record({ name: fc.constantFrom(...NAMES), disabled: fc.boolean() }),
		{ maxLength: 6 },
	),
	pick: fc.option(fc.integer({ min: 0, max: 6 }), { nil: undefined }),
	chunks: fc.array(
		fc.record({
			text: fc.oneof<fc.Arbitrary<string>[]>(
				fc.constantFrom(...LETTERS),
				fc.constantFrom(...WORDS),
				fc
					.record({
						l: fc.constantFrom(...LETTERS),
						n: fc.integer({ min: 2, max: 4 }),
					})
					.map(
						({ l, n }) => l.repeat(n),
						(t) => {
							if (
								typeof t !== "string" ||
								t.length < 2 ||
								!t.split("").every((c) => c === t[0])
							)
								throw new Error("not a run");
							return { l: t[0] as (typeof LETTERS)[number], n: t.length };
						},
					),
			),
		}),
		{ minLength: 1, maxLength: 3 },
	),
	openAtEnd: fc.boolean(),
});

const resolveIn =
	(mode: Mode) =>
	(h: History): Plan => {
		const items = [{ name: h.first, disabled: false }, ...h.rest];
		const enabled = items.flatMap((it, i) => (it.disabled ? [] : [i]));
		return {
			items,
			selected:
				h.pick === undefined ? undefined : enabled[h.pick % enabled.length],
			mode,
			actions: h.chunks
				.flatMap((c) => [
					...[...c.text]
						// With typeahead off, a Space is never inside a search: it opens
						// the listbox by design, so only letters are typed.
						.filter((k) => mode === "single" || k !== " ")
						.map((k): Action => ({ kind: "key", key: k })),
					{ kind: "pause" } as Action,
				])
				.concat(
					mode === "single" && h.openAtEnd
						? [{ kind: "key", key: " " } as Action]
						: [],
				),
		};
	};

// ------------------------------------------------------------------ model

const fold = (s: string) =>
	s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const startsWith = (name: string, search: string) =>
	fold(name).startsWith(fold(search));
const allSame = (s: string) => [...s].every((c) => c === s[0]);

/** The next enabled option after `anchor` (-1: from the top) satisfying `ok`, wrapping, the anchor itself last. */
function nextAfter(
	items: Item[],
	anchor: number,
	ok: (name: string) => boolean,
) {
	const n = items.length;
	for (let i = 1; i <= n; i++) {
		const j = (((anchor + i) % n) + n) % n;
		if (!items[j]!.disabled && ok(items[j]!.name)) return j;
	}
	return undefined;
}

const STATES = {
	moved: "typing moved the selection",
	keptSelected: "a first letter whose only match is the selected option",
	cycled: "a repeated letter cycled",
	kept: "a longer search kept the selected option",
	spaceInSearch: "Space typed inside a search",
	spaceOpens: "Space typed with no search active",
	fromNothing: "typed with nothing selected",
	off: "typed with typeahead off",
	multiple: "typed in multiple selection",
} as const;
const ALL_STATES = Object.values(STATES);

type Step = {
	checkpoint: string;
	selected: number[];
	law: LawName;
	/** Whether the listbox is open after this key. */
	open: boolean;
};
type Expected = { initial: number[]; steps: Step[]; states: string[] };

const checkpointOf = (i: number, key: string) =>
	`key ${i} ${JSON.stringify(key)}`;

function model(plan: Plan): Expected {
	const states = new Set<string>();
	const initial = plan.selected === undefined ? [] : [plan.selected];
	const steps: Step[] = [];
	if (plan.mode !== "single") {
		states.add(plan.mode === "off" ? STATES.off : STATES.multiple);
		const law = plan.mode === "off" ? LAW.S4 : LAW.S5;
		plan.actions.forEach((a, i) => {
			if (a.kind === "key")
				steps.push({
					checkpoint: checkpointOf(i, a.key),
					selected: initial,
					law,
					open: false,
				});
		});
		return { initial, steps, states: [...states] };
	}
	if (plan.selected === undefined) states.add(STATES.fromNothing);
	let anchor = plan.selected ?? -1;
	let search = "";
	plan.actions.forEach((a, i) => {
		if (a.kind === "pause") {
			search = "";
			return;
		}
		if (a.key === " " && search === "") {
			states.add(STATES.spaceOpens);
			steps.push({
				checkpoint: checkpointOf(i, a.key),
				selected: anchor >= 0 ? [anchor] : [],
				law: LAW.S3,
				open: true,
			});
			return;
		}
		const next = search + a.key;
		if (a.key === " ") states.add(STATES.spaceInSearch);
		let match: number | undefined;
		if (next.length === 1 || allSame(next)) {
			match = nextAfter(plan.items, anchor, (n) => startsWith(n, next[0]!));
			if (next.length === 1 && match !== undefined && match === anchor)
				states.add(STATES.keptSelected);
			if (next.length > 1 && match !== undefined && match !== anchor)
				states.add(STATES.cycled);
		} else if (anchor >= 0 && startsWith(plan.items[anchor]!.name, next)) {
			match = anchor;
			states.add(STATES.kept);
		} else {
			match = nextAfter(plan.items, anchor, (n) => startsWith(n, next));
		}
		if (match !== undefined && match !== anchor) states.add(STATES.moved);
		anchor = match ?? anchor;
		search = next;
		steps.push({
			checkpoint: checkpointOf(i, a.key),
			selected: anchor >= 0 ? [anchor] : [],
			law: LAW.S2,
			open: false,
		});
	});
	return { initial, steps, states: [...states] };
}

// ------------------------------------------------------- driver and check

type Seen = { selected: number[]; open: boolean };

async function driver(
	plan: Plan,
	observe: (checkpoint: string, value: unknown) => void,
) {
	vi.useFakeTimers();
	const options = plan.items.map((it, i) => ({
		key: `o${i}`,
		label: it.name,
		disabled: it.disabled,
	}));
	type Opt = (typeof options)[number];
	let r: ReturnType<typeof render>;
	try {
		r = render(() => (
			<Select.Root<Opt>
				options={options}
				optionValue="key"
				optionTextValue="label"
				optionDisabled="disabled"
				multiple={plan.mode === "multiple"}
				disallowTypeAhead={plan.mode === "off"}
				defaultValue={
					(plan.selected === undefined
						? plan.mode === "multiple"
							? []
							: undefined
						: plan.mode === "multiple"
							? [options[plan.selected]!]
							: options[plan.selected]!) as any
				}
				placeholder="Pick"
				itemComponent={(p) => (
					<Select.Item item={p.item}>{p.item.rawValue.label}</Select.Item>
				)}
			>
				<Select.HiddenSelect />
				<Select.Trigger data-testid="trigger">
					<Select.Value<Opt>>{(s) => s.selectedOption()?.label}</Select.Value>
				</Select.Trigger>
				<Select.Portal>
					<Select.Content>
						<Select.Listbox />
					</Select.Content>
				</Select.Portal>
			</Select.Root>
		));
	} catch (error) {
		observe("error render", String(error));
		vi.useRealTimers();
		return;
	}
	try {
		const trigger = r.getByTestId("trigger");
		const native = r.container.querySelector("select") as HTMLSelectElement;
		const seen = (): Seen => ({
			selected: [...native.options].flatMap((o) =>
				o.selected && o.value !== "" ? [Number(o.value.slice(1))] : [],
			),
			open: trigger.getAttribute("aria-expanded") === "true",
		});
		const elapse = async (ms: number) => {
			vi.advanceTimersByTime(ms);
			flush();
			await Promise.resolve();
		};
		trigger.focus();
		flush();
		await Promise.resolve();
		observe("initial", seen());
		for (const [i, a] of plan.actions.entries()) {
			if (a.kind === "pause") {
				await elapse(600);
				continue;
			}
			try {
				const upper = a.key.length === 1 && a.key !== a.key.toLowerCase();
				fireEvent.keyDown(trigger, { key: a.key, shiftKey: upper });
				flush();
				await Promise.resolve();
			} catch (error) {
				observe(`error ${i}`, String(error));
			}
			observe(checkpointOf(i, a.key), seen());
			await elapse(50);
		}
	} finally {
		r.unmount();
		vi.useRealTimers();
	}
}

const valueAt = (trace: ReadonlyArray<Observation>, c: string) =>
	trace.find((o) => o.checkpoint === c)?.value as Seen | undefined;

function check(
	plan: Plan,
	trace: ReadonlyArray<Observation>,
	expected: Expected,
) {
	const error = trace.find((o) => o.checkpoint.startsWith("error"));
	if (error)
		return violation(
			error.checkpoint,
			`threw: ${String(error.value)}`,
			LAW.setup,
		);
	const d0 = differs(
		"initial",
		LAW.setup,
		valueAt(trace, "initial")?.selected,
		expected.initial,
	);
	if (d0) return d0;
	for (const step of expected.steps) {
		const seen = valueAt(trace, step.checkpoint);
		if (seen?.open !== step.open)
			return violation(
				step.checkpoint,
				step.open
					? "Space did not open the listbox"
					: "typing opened the listbox",
				LAW.S3,
				{
					actual: seen?.open ? "open" : "closed",
					expected: step.open ? "open" : "closed",
				},
			);
		// A selection lost where the model still has one is S1's failure.
		const law =
			plan.mode === "single" &&
			seen?.selected.length === 0 &&
			step.selected.length > 0
				? LAW.S1
				: step.law;
		const d = differs(step.checkpoint, law, seen?.selected, step.selected);
		if (d) return d;
	}
	return pass;
}

const corruptFirst =
	(change: (s: Seen) => Seen) => (trace: ReadonlyArray<Observation>) => {
		const i = trace.findIndex((o) => o.checkpoint.startsWith("key"));
		if (i < 0) return undefined;
		return trace.map((o, j) =>
			j === i ? { ...o, value: change(o.value as Seen) } : o,
		);
	};

const statesFor = (own: string[]) => ({
	states: own,
	measured: ALL_STATES.filter((s) => !own.includes(s)),
});
const budget = { runs: 40, fixedSeeds: [20261206] };
const shared = {
	model,
	reached: (_p: Plan, _t: ReadonlyArray<Observation>, e: Expected) => e.states,
	driver,
	check,
};
const FRUIT = (g: History, patch: Partial<History>): History => ({
	...g,
	first: "ab",
	rest: [
		{ name: "ba", disabled: false },
		{ name: "bc", disabled: false },
		{ name: "ca", disabled: false },
	],
	...patch,
});

// ------------------------------------------------------------- properties

oracleProperty({
	id: "select-trigger.single",
	law: {
		statement:
			"In single selection, for every sequence of letters and in-search Spaces typed on the closed trigger, the selected option follows the typeahead laws A1–A3 with the selected option as the anchor (S2); an option typeahead lands on is selected, never toggled off (S1); and the listbox stays closed, until a Space typed with no search active opens it (S3).",
		authority:
			'select.mdx:48 "Typeahead to allow selecting options by typing text, even without opening the listbox". Decision by David Di Biase (GitHub davedbase), 2026-12-06: match React Aria, Radix, Zag, Base UI and Chromium <select>, which replace the selection, search from the selected option, and treat a Space during a search as text.',
		limits:
			"No sections. A Space with no search active is typed only as the last key. Option names never start with the same letter twice.",
	},
	histories: {
		arbitrary: historyArb,
		...budget,
		...statesFor([
			STATES.moved,
			STATES.keptSelected,
			STATES.cycled,
			STATES.kept,
			STATES.spaceInSearch,
			STATES.spaceOpens,
			STATES.fromNothing,
		]),
		constructed: [
			{
				name: "first letter whose only match is selected",
				enters: [STATES.keptSelected],
				build: (g: History) => FRUIT(g, { pick: 3, chunks: [{ text: "c" }] }),
			},
			{
				name: "repeated letter cycles from the selection",
				enters: [STATES.cycled, STATES.moved],
				build: (g: History) => FRUIT(g, { pick: 1, chunks: [{ text: "bb" }] }),
			},
			{
				name: "longer search keeps the selection",
				enters: [STATES.kept],
				build: (g: History) => FRUIT(g, { pick: 0, chunks: [{ text: "ba" }] }),
			},
			{
				name: "Space inside a search",
				enters: [STATES.spaceInSearch, STATES.fromNothing],
				build: (g: History) => ({
					...g,
					first: "ab",
					rest: [
						{ name: "ba", disabled: false },
						{ name: "b a", disabled: false },
					],
					pick: undefined,
					chunks: [{ text: "b a" }],
					openAtEnd: false,
				}),
			},
			{
				name: "Space with no search opens the listbox",
				enters: [STATES.spaceOpens],
				build: (g: History) =>
					FRUIT(g, { pick: 0, chunks: [{ text: "b" }], openAtEnd: true }),
			},
		],
	},
	resolve: resolveIn("single"),
	owns: [
		"src/select/select-trigger.tsx#onKeyDown",
		"src/select/select-trigger.tsx#onTypeSelect",
		"src/select/select-trigger.tsx#searchFromKey",
	],
	...shared,
	calibrations: [
		{
			name: "typing deselects",
			law: LAW.S1,
			history: { constructed: "first letter whose only match is selected" },
			corrupt: corruptFirst((s) => ({ ...s, selected: [] })),
		},
		{
			name: "listbox opens",
			law: LAW.S3,
			history: { constructed: "Space inside a search" },
			corrupt: corruptFirst((s) => ({ ...s, open: true })),
		},
	],
});

oracleProperty({
	id: "select-trigger.off",
	law: {
		statement:
			"With disallowTypeAhead, for every sequence of letters typed on the closed trigger, the selection does not change.",
		authority:
			'select-base.tsx JSDoc of disallowTypeAhead: "Whether typeahead is disabled." Decision by David Di Biase (GitHub davedbase), 2026-12-06: the prop covers the closed trigger too.',
		limits: "No sections. Only letters are typed.",
	},
	histories: {
		arbitrary: historyArb,
		...budget,
		...statesFor([STATES.off]),
		constructed: [
			{
				name: "a letter that would match",
				enters: [STATES.off],
				build: (g: History) => FRUIT(g, { pick: 0, chunks: [{ text: "b" }] }),
			},
		],
	},
	resolve: resolveIn("off"),
	owns: [
		"src/select/select-trigger.tsx#onKeyDown",
		"src/select/select-trigger.tsx#onTypeSelect",
		"src/select/select-trigger.tsx#searchFromKey",
	],
	...shared,
	calibrations: [
		{
			name: "selection changes with typeahead off",
			law: LAW.S4,
			history: { constructed: "a letter that would match" },
			corrupt: corruptFirst((s) => ({ ...s, selected: [1] })),
		},
	],
});

oracleProperty({
	id: "select-trigger.multiple",
	law: {
		statement:
			"In multiple selection, for every sequence of letters typed on the closed trigger, the selection does not change.",
		authority:
			"Decision by David Di Biase (GitHub davedbase), 2026-12-06: as in React Aria (useSelect), Zag and Base UI, a closed multi-select has no trigger typeahead; there is no focused option to show and toggling options in and out by typing surprises.",
		limits: "No sections. Only letters are typed.",
	},
	histories: {
		arbitrary: historyArb,
		...budget,
		...statesFor([STATES.multiple]),
		constructed: [
			{
				name: "a repeated letter",
				enters: [STATES.multiple],
				build: (g: History) => FRUIT(g, { pick: 0, chunks: [{ text: "bbb" }] }),
			},
		],
	},
	resolve: resolveIn("multiple"),
	owns: [
		"src/select/select-trigger.tsx#onKeyDown",
		"src/select/select-trigger.tsx#onTypeSelect",
		"src/select/select-trigger.tsx#searchFromKey",
	],
	...shared,
	calibrations: [
		{
			name: "typing toggles an option",
			law: LAW.S5,
			history: { constructed: "a repeated letter" },
			corrupt: corruptFirst((s) => ({ ...s, selected: [...s.selected, 1] })),
		},
	],
});
