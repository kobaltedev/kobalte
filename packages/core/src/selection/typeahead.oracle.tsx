/*
 * This oracle owns typeahead in lists: which option holds focus after each key
 * a user types into a focused Listbox (and so in Select, Combobox and the
 * menus, which share the same delegate and type-select). It owns
 * `ListKeyboardDelegate.getKeyForSearch` and `createTypeSelect`.
 *
 * ```ts
 * type "b"            // → focus moves to the next enabled option after the focused one starting with "b", wrapping
 * type "b","c" fast   // → focus stays on the focused option while it still starts with "bc"
 * type "b","b","b"    // → focus visits each option starting with "b" in turn, wrapping
 * Space, then "c"     // → "c" behaves as a fresh first letter when no search was active
 * any typing          // → focus is always on an enabled option, and no key throws
 * "b", Space, "a"     // → the Space is text: the selection does not change
 * typeahead off       // → no key moves focus
 * "b", Shift, "c"     // → Shift is not text: the search is still "bc"
 * ```
 *
 * Over `[ab, bc, bca, bcb]` with focus on `ab`, typing `b` lands on `bc`.
 * Typing `c` next makes the search `bc`, which `bc` still starts with, so focus
 * stays. Searching only the options after the focused one would jump to `bca`,
 * and typing an option's whole name would leave you somewhere else.
 *
 * Three parts decide each move. The search is every key typed since the last
 * pause of 500 ms or more; a Space typed while the search is empty is a
 * selection key and does not start one. The anchor is the focused option. The
 * match is case- and accent-insensitive prefix equality between an option's
 * text and the search.
 *
 * A1 first letter: for every list, anchor and letter typed with no search
 * active, focus moves to the next enabled option after the anchor that starts
 * with the letter, wrapping; with no match, focus stays. The WAI-ARIA Listbox
 * pattern the Select docs cite: "Type a character: focus moves to the next item
 * with a name that starts with the typed character"; select.mdx promises
 * "Typeahead to allow selecting options by typing text".
 * A2 longer search keeps a match: for every search of two or more keys that are
 * not all the same letter, focus stays on the anchor while it starts with the
 * search; otherwise it moves to the next enabled option after the anchor that
 * does, wrapping; with no match, focus stays.
 * A3 repeated letter cycles: for every run of one letter, each press moves
 * focus to the next enabled option after the anchor starting with that letter,
 * wrapping, even when an option's name starts with the repeated letters ("bb"
 * cycles past "bbq"). Decision by David Di Biase, 2026-12-06: React Aria,
 * Radix, Zag and Chromium always cycle on a repeated letter (React Aria:
 * "matching native browser behavior").
 * A4 Space outside a search: for every Space typed with no search active, the
 * search stays empty, so the next letter follows A1 (create-type-select.ts:
 * with no search, Space cycles "the selection/deselection of the focused item").
 * A5 focus is an option: for every typing sequence, focus is on an enabled
 * option, never a disabled one or a section header, and no key throws.
 * A6 Space inside a search keeps the selection: for every Space typed while a
 * search is active, in single and multiple selection, the selected options do
 * not change (create-type-select.ts: during a search Space "is part of the
 * text"). Decision by David Di Biase, 2026-12-06.
 * A7 typeahead off: with disallowTypeAhead, no key moves focus
 * (listbox-root.tsx JSDoc: "Whether typeahead is disabled").
 * A8 non-text keys: a Ctrl or Meta chord, or a named key such as Shift or F2,
 * neither moves focus nor changes the search. Decision by David Di Biase,
 * 2026-12-06.
 * A10 Space in a search doesn't scroll: a Space typed during a search has its
 * default prevented, so the page does not scroll (the original comment: "Do
 * not propagate the Space bar event if it's meant to be part of the search";
 * React Aria prevents it too). Decision by David Di Biase, 2026-12-06.
 * A9 mixed-case run is a search: a run of one letter typed in mixed case
 * ("b", "B") is a search for that text ("bb"), not a repeated letter, so it
 * does not cycle. Decision by David Di Biase, 2026-12-06, keeping today's
 * behavior: React Aria, Radix, Zag, Base UI and Chromium's <select> all detect
 * a repeat by comparing raw characters.
 *
 * The model is a step function over (anchor, search) that reads only the plan.
 * It folds case and accents with Unicode decomposition, not with Intl.Collator,
 * so it stays independent of the delegate's collator. Each law has its own
 * history grammar so that a failure names the law it breaks; A5 runs every kind
 * of key and pause together and checks only its constraint. The driver renders
 * a real Listbox, focuses it, types with fake timers, and records the index of
 * the focused option after every key. Option names come from a small alphabet
 * (a, b, c, á, B and inner spaces) so prefixes collide often; options can be
 * disabled and grouped into sections.
 *
 * Limits: the first option is always enabled, because which option takes focus
 * when the list receives it is outside this oracle. Timing is modelled as
 * keys 50 ms or 450 ms apart, or a pause of 600 ms; the 500 ms boundary itself
 * is not varied. Select's closed trigger and Combobox share the owned code but
 * are not driven here. A keyboard delegate without `getKeyForSearch`, or one
 * built without a collator, turns typeahead off silently; that is outside this
 * oracle (decision, 2026-12-06). Select's closed trigger is owned by
 * select/select-trigger-typeahead.oracle.tsx.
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
import * as Listbox from "../listbox/index.tsx";

const LAW = {
	A1: "A1 first letter",
	A2: "A2 longer search keeps a match",
	A3: "A3 repeated letter cycles",
	A4: "A4 Space outside a search",
	A5: "A5 focus is an option",
	A6: "A6 Space inside a search keeps the selection",
	A7: "A7 typeahead off",
	A8: "A8 non-text keys",
	A9: "A9 mixed-case run is a search",
	A10: "A10 Space in a search doesn't scroll",
	setup: "setup: initial focus",
} as const;
type LawName = (typeof LAW)[keyof typeof LAW];

// ---------------------------------------------------------------- grammar

type Item = { name: string; disabled: boolean };
/**
 * A key press (with Ctrl or Meta held when `mod` is set), then `gap` ms (50 by
 * default) before the next action; a pause waits 600 ms.
 */
type Action =
	| { kind: "key"; key: string; gap?: number; mod?: "ctrl" | "meta" }
	| { kind: "pause" };
type Plan = {
	items: Item[];
	sections: boolean;
	multiple: boolean;
	disallow: boolean;
	actions: Action[];
};
type Base = {
	first: string;
	rest: Item[];
	sections: boolean;
	multiple: boolean;
};

// Every name over {a, b, c} of length 1-3 whose first two letters differ, plus
// variants with an upper-case letter, an accent and an inner space. Dense
// prefix collisions are what reach A2 and A3.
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
	// Names that start with a doubled letter: a repeated letter still cycles.
	return [
		...out,
		"Bca",
		"Bab",
		"ác",
		"á c",
		"b a",
		"c ab",
		"bba",
		"Bbc",
		"aab",
	];
})();
const LETTERS = ["a", "b", "c", "B", "á", "d"] as const;
const WORDS = [...NAMES.filter((n) => n.length > 1), "abd", "b c", "Ba", "ác"];
const SPACED_WORDS = WORDS.filter((w) => w.slice(1).includes(" "));
/** Keys whose `key` names no character. Tab and Escape are left out: they move focus out or clear selection by design. */
const NAMED_KEYS = ["Shift", "F2", "Alt", "CapsLock"] as const;

const nameArb = fc.constantFrom(...NAMES);
const letterArb = fc.constantFrom(...LETTERS);
const baseFields = {
	first: nameArb,
	rest: fc.array(fc.record({ name: nameArb, disabled: fc.boolean() }), {
		maxLength: 6,
	}),
	sections: fc.boolean(),
	multiple: fc.boolean(),
};
const itemsOf = (b: Base): Item[] => [
	{ name: b.first, disabled: false },
	...b.rest,
];
const key = (k: string, gap?: number): Action =>
	gap === undefined ? { kind: "key", key: k } : { kind: "key", key: k, gap };
const PAUSE: Action = { kind: "pause" };
const planOf = (b: Base, actions: Action[], disallow = false): Plan => ({
	items: itemsOf(b),
	sections: b.sections,
	multiple: b.multiple,
	disallow,
	actions,
});
const isNonText = (a: { key: string; mod?: string }) =>
	a.mod !== undefined || a.key.length > 1;

// ------------------------------------------------------------------ model

const fold = (s: string) =>
	s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const startsWith = (name: string, search: string) =>
	fold(name).startsWith(fold(search));
const allSame = (s: string) => [...s].every((c) => c === s[0]);

/** The next enabled option after `anchor` whose name satisfies `ok`, wrapping (the anchor itself last). */
function nextAfter(
	items: Item[],
	anchor: number,
	ok: (name: string) => boolean,
) {
	for (let i = 1; i <= items.length; i++) {
		const j = (anchor + i) % items.length;
		if (!items[j]!.disabled && ok(items[j]!.name)) return j;
	}
	return undefined;
}

/** The focus expected after a key; `keepsSelectionSince` names the observation whose selection must still hold (A6). */
type Step = {
	checkpoint: string;
	focus: number;
	law: LawName;
	keepsSelectionSince?: string;
};
type Expected = { initial: number; steps: Step[]; states: string[] };

const STATES = {
	wrapped: "first letter wrapped",
	skipped: "first letter skipped a disabled match",
	noMatch: "no option matched",
	kept: "kept a still-matching anchor over a later match",
	moved: "longer search moved past an anchor that stopped matching",
	cycled: "repeated letter cycled",
	cycleWrapped: "repeated letter wrapped",
	afterSpace: "letter typed right after an idle Space",
	spaceInSearch: "Space typed inside an active search",
	outlived: "search outlived one 500 ms timeout",
	grouped: "options grouped in sections",
	spaceInSearchMultiple: "Space typed inside a search in multiple selection",
	typeaheadOff: "letter typed with typeahead off",
	nonTextInSearch: "non-text key typed inside an active search",
	chord: "Ctrl or Meta chord typed",
	mixedCaseRun: "a run of one letter typed in mixed case",
	cycledPastDoubled:
		"a repeated letter cycled past a name starting with it twice",
} as const;
const ALL_STATES = Object.values(STATES);

function model(plan: Plan): Expected {
	const { items } = plan;
	const states = new Set<string>();
	if (plan.sections && items.length > 1) states.add(STATES.grouped);
	let anchor = 0; // the first option is enabled and takes focus (see Limits)
	let search = "";
	let afterIdleSpace = false;
	let sinceFirstKey = 0; // ms since the first key of the current search
	let lastGap = 0;
	let afterNonText = false;
	let previous = "initial focus";
	const steps: Step[] = [];

	plan.actions.forEach((a, i) => {
		if (a.kind === "pause") {
			search = "";
			afterIdleSpace = false;
			afterNonText = false;
			return;
		}
		const checkpoint = checkpointOf(i, a);
		const before = previous;
		previous = checkpoint;
		// A7: with typeahead off, no key moves focus.
		if (plan.disallow) {
			if (!isNonText(a) && a.key !== " ") states.add(STATES.typeaheadOff);
			steps.push({ checkpoint, focus: anchor, law: LAW.A7 });
			return;
		}
		// A8: a key that is not text neither moves focus nor touches the search.
		if (isNonText(a)) {
			if (a.mod) states.add(STATES.chord);
			if (search !== "") {
				afterNonText = true;
				states.add(STATES.nonTextInSearch);
			}
			lastGap += a.gap ?? 50;
			steps.push({ checkpoint, focus: anchor, law: LAW.A8 });
			return;
		}
		sinceFirstKey = search === "" ? 0 : sinceFirstKey + lastGap;
		lastGap = a.gap ?? 50;
		// A4: a Space with no search active selects; the search stays empty.
		if (a.key === " " && search === "") {
			afterIdleSpace = true;
			steps.push({ checkpoint, focus: anchor, law: LAW.A4 });
			return;
		}
		const next = search + a.key;
		// A6: a Space inside a search is text, so the selection stays.
		const keepsSelectionSince = a.key === " " ? before : undefined;
		if (a.key === " ") {
			states.add(STATES.spaceInSearch);
			if (plan.multiple) states.add(STATES.spaceInSearchMultiple);
		}
		if (sinceFirstKey >= 500) states.add(STATES.outlived);
		let law: LawName;
		let focus: number | undefined;
		if (next.length === 1 || allSame(next)) {
			// A1 / A3: the next option after the anchor starting with the letter.
			law = next.length === 1 ? LAW.A1 : LAW.A3;
			const letter = next[0]!;
			focus = nextAfter(items, anchor, (n) => startsWith(n, letter));
			if (focus !== undefined && focus < anchor)
				states.add(law === LAW.A1 ? STATES.wrapped : STATES.cycleWrapped);
			if (law === LAW.A3 && focus !== undefined && focus !== anchor)
				states.add(STATES.cycled);
			if (
				law === LAW.A3 &&
				items.some((it) => !it.disabled && startsWith(it.name, next))
			)
				states.add(STATES.cycledPastDoubled);
			if (law === LAW.A1 && focus !== undefined) {
				for (
					let k = (anchor + 1) % items.length;
					k !== focus;
					k = (k + 1) % items.length
				) {
					if (items[k]!.disabled && startsWith(items[k]!.name, letter))
						states.add(STATES.skipped);
				}
			}
		} else {
			// A2: keep the anchor while it still matches. A9: a run of one letter
			// in mixed case ("bB") lands here too: it is a search, not a repeat.
			const folded = fold(next);
			const mixedRun = [...folded].every((c) => c === folded[0]);
			if (mixedRun) states.add(STATES.mixedCaseRun);
			law = mixedRun ? LAW.A9 : LAW.A2;
			if (startsWith(items[anchor]!.name, next)) {
				focus = anchor;
				const later = nextAfter(items, anchor, (n) => startsWith(n, next));
				if (later !== undefined && later !== anchor) states.add(STATES.kept);
			} else {
				focus = nextAfter(items, anchor, (n) => startsWith(n, next));
				if (focus !== undefined) states.add(STATES.moved);
			}
		}
		if (focus === undefined) states.add(STATES.noMatch);
		if (afterIdleSpace) {
			states.add(STATES.afterSpace);
			law = LAW.A4;
		}
		if (afterNonText) law = LAW.A8;
		anchor = focus ?? anchor;
		search = next;
		steps.push({ checkpoint, focus: anchor, law, keepsSelectionSince });
	});
	return { initial: 0, steps, states: [...states] };
}

// ------------------------------------------------------- driver and check

const checkpointOf = (i: number, a: { key: string; mod?: "ctrl" | "meta" }) =>
	`key ${i} ${a.mod ? `${a.mod}+` : ""}${JSON.stringify(a.key)}`;

type Seen = {
	index: number;
	isOption: boolean;
	ariaDisabled: boolean;
	/** Indices of the options with aria-selected="true". */
	selected: number[];
	/** Whether the last key's default was prevented. */
	prevented?: boolean;
};

/** Renders a real Listbox, focuses it, types the plan with fake timers, and records focus after every key. */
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
	const grouped = plan.sections
		? Array.from({ length: Math.ceil(options.length / 2) }, (_, g) => ({
				key: `s${g}`,
				name: `Group ${g}`,
				items: options.slice(g * 2, g * 2 + 2),
			}))
		: options;
	let r: ReturnType<typeof render>;
	try {
		r = render(() => (
			<Listbox.Root
				options={grouped as any}
				selectionMode={plan.multiple ? "multiple" : "single"}
				disallowTypeAhead={plan.disallow}
				optionValue="key"
				optionTextValue="label"
				optionDisabled="disabled"
				optionGroupChildren="items"
				renderItem={(item: any) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
				renderSection={(section: any) => (
					<Listbox.Section>{section.rawValue.name}</Listbox.Section>
				)}
			/>
		));
	} catch (error) {
		observe("error render", String(error));
		vi.useRealTimers();
		return;
	}
	try {
		const listbox = r.getByRole("listbox");
		const seen = (): Seen => {
			const active = document.activeElement as HTMLElement | null;
			const option = active?.closest?.('[role="option"]') ?? null;
			const all = r.getAllByRole("option");
			return {
				index: option ? all.indexOf(option as HTMLElement) : -1,
				isOption: option !== null,
				ariaDisabled: option?.getAttribute("aria-disabled") === "true",
				selected: all.flatMap((o, j) =>
					o.getAttribute("aria-selected") === "true" ? [j] : [],
				),
			};
		};
		// Like the browser's event loop: after timers fire, let Solid apply their
		// writes (it flushes on a microtask) before the next key arrives.
		const elapse = async (ms: number) => {
			vi.advanceTimersByTime(ms);
			flush();
			await Promise.resolve();
		};
		fireEvent.focusIn(listbox);
		flush();
		await Promise.resolve();
		observe("initial focus", seen());
		let prevented: boolean | undefined;
		for (const [i, a] of plan.actions.entries()) {
			if (a.kind === "pause") {
				await elapse(600);
				continue;
			}
			try {
				// A browser sends the key to the focused element: the option.
				const target = listbox.contains(document.activeElement)
					? (document.activeElement as HTMLElement)
					: listbox;
				// Like a browser: a capital letter comes with Shift held, and the
				// Shift and Alt keydowns carry their own modifier.
				const upper = a.key.length === 1 && a.key !== a.key.toLowerCase();
				prevented = !fireEvent.keyDown(target, {
					key: a.key,
					ctrlKey: a.mod === "ctrl",
					metaKey: a.mod === "meta",
					shiftKey: upper || a.key === "Shift",
					altKey: a.key === "Alt",
				});
				flush();
				await Promise.resolve();
			} catch (error) {
				observe(`error ${i}`, String(error));
			}
			observe(checkpointOf(i, a), { ...seen(), prevented });
			await elapse(a.gap ?? 50);
			// A6 holds after the gap too: a selection change may land later.
			observe(`${checkpointOf(i, a)} settled`, seen());
		}
	} finally {
		r.unmount();
		vi.useRealTimers();
	}
}

const valueAt = (trace: ReadonlyArray<Observation>, checkpoint: string) =>
	trace.find((o) => o.checkpoint === checkpoint)?.value as Seen | undefined;

/** Compares the focused option after every key with the model; a difference is reported under the law of that step. */
function checkFocus(
	_plan: Plan,
	trace: ReadonlyArray<Observation>,
	expected: Expected,
) {
	const error = trace.find((o) => o.checkpoint.startsWith("error"));
	if (error)
		return violation(
			error.checkpoint,
			`a key threw: ${String(error.value)}`,
			LAW.A5,
		);
	const initial = valueAt(trace, "initial focus");
	const d0 = differs(
		"initial focus",
		LAW.setup,
		initial?.index,
		expected.initial,
	);
	if (d0) return d0;
	for (const step of expected.steps) {
		const d = differs(
			step.checkpoint,
			step.law,
			valueAt(trace, step.checkpoint)?.index,
			step.focus,
		);
		if (d) return d;
		if (step.keepsSelectionSince !== undefined) {
			const before = valueAt(trace, step.keepsSelectionSince)?.selected;
			for (const at of [step.checkpoint, `${step.checkpoint} settled`]) {
				const s = differs(at, LAW.A6, valueAt(trace, at)?.selected, before);
				if (s) return s;
			}
			// A10: that Space is text, so it must not scroll the page either.
			const p = differs(
				step.checkpoint,
				LAW.A10,
				valueAt(trace, step.checkpoint)?.prevented,
				true,
			);
			if (p) return p;
		}
	}
	return pass;
}

/** A5: after every key, focus is on an enabled option, and no key threw. */
function checkOption(plan: Plan, trace: ReadonlyArray<Observation>) {
	for (const o of trace) {
		if (o.checkpoint.startsWith("error"))
			return violation(o.checkpoint, `a key threw: ${String(o.value)}`, LAW.A5);
		const v = o.value as Seen;
		if (!v.isOption)
			return violation(o.checkpoint, "focus left the options", LAW.A5);
		if (v.ariaDisabled || plan.items[v.index]?.disabled !== false)
			return violation(
				o.checkpoint,
				`focus is on disabled option ${v.index}`,
				LAW.A5,
				{
					actual: v.index,
					expected: "an enabled option",
				},
			);
	}
	return pass;
}

/** A wrong answer for calibration: move the first step of `law` to a different option. */
const shiftFirst =
	(law: LawName) =>
	(
		trace: ReadonlyArray<Observation>,
		plan: Plan,
	): ReadonlyArray<Observation> | undefined => {
		const step = model(plan).steps.find((s) => s.law === law);
		if (!step) return undefined;
		return trace.map((o) =>
			o.checkpoint === step.checkpoint
				? {
						...o,
						value: {
							...(o.value as Seen),
							index: (step.focus + 1) % plan.items.length,
						},
					}
				: o,
		);
	};

const shared = {
	model,
	reached: (_p: Plan, _t: ReadonlyArray<Observation>, e: Expected) => e.states,
	driver,
	check: checkFocus,
};
const statesFor = (own: string[]) => ({
	states: own,
	measured: ALL_STATES.filter((s) => !own.includes(s)),
});
const budget = { runs: 40, fixedSeeds: [20261205] };

// ------------------------------------------------------------- properties

type A1History = Base & { letters: string[] };
oracleProperty({
	id: "typeahead.first-letter",
	law: {
		statement:
			"For every list, focused option and letter typed with no search active, focus moves to the next enabled option after the focused one whose name starts with the letter (ignoring case and accents), wrapping; with no match, focus stays.",
		authority:
			'WAI-ARIA APG Listbox pattern, cited by select.mdx ("Type a character: focus moves to the next item with a name that starts with the typed character"); select.mdx:48 "Typeahead to allow selecting options by typing text".',
		limits: "The first option is always enabled.",
	},
	histories: {
		arbitrary: fc.record({
			...baseFields,
			letters: fc.array(letterArb, { minLength: 1, maxLength: 5 }),
		}),
		...budget,
		...statesFor([STATES.wrapped, STATES.skipped, STATES.noMatch]),
		constructed: [
			{
				name: "wrap to an earlier option",
				enters: [STATES.wrapped],
				build: (g): A1History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "ba", disabled: false },
						{ name: "ca", disabled: false },
					],
					letters: ["c", "b"],
				}),
			},
			{
				name: "skip a disabled match",
				enters: [STATES.skipped],
				build: (g): A1History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "ba", disabled: true },
						{ name: "bc", disabled: false },
					],
					letters: ["b"],
				}),
			},
			{
				name: "letter with no match",
				enters: [STATES.noMatch],
				build: (g): A1History => ({ ...g, letters: ["d"] }),
			},
		],
	},
	resolve: (h: A1History): Plan =>
		planOf(
			h,
			h.letters.flatMap((l) => [key(l), PAUSE]),
		),
	owns: [
		"src/list/list-keyboard-delegate.ts#ListKeyboardDelegate.getKeyForSearch",
		"src/selection/create-type-select.ts#createTypeSelect",
	],
	...shared,
	calibrations: [
		{
			name: "wrong option after a wrap",
			law: LAW.A1,
			history: { constructed: "wrap to an earlier option" },
			corrupt: shiftFirst(LAW.A1),
		},
	],
});

type Word = { text: string; slow: boolean };
type A2History = Base & { words: Word[] };
const wordActions = (words: Word[]): Action[] =>
	words.flatMap((w) => [
		...[...w.text].map((k) => key(k, w.slow ? 450 : undefined)),
		PAUSE,
	]);
oracleProperty({
	id: "typeahead.longer-search-keeps-match",
	law: {
		statement:
			"For every search of two or more keys typed without a pause that are not all the same letter, focus stays on the focused option while its name starts with the search (ignoring case and accents); otherwise focus moves to the next enabled option after it whose name does, wrapping; with no match, focus stays.",
		authority:
			"Decision by David Di Biase (GitHub davedbase), 2026-12-05: a longer search keeps a focused option that still matches. Matches native <select> (Chromium type_ahead.cc), Radix, Zag and Headless UI.",
		limits:
			"The first option is always enabled. Keys are typed 50 ms or 450 ms apart; the 500 ms boundary itself is not varied.",
	},
	histories: {
		arbitrary: fc.record({
			...baseFields,
			words: fc.array(
				fc.record({ text: fc.constantFrom(...WORDS), slow: fc.boolean() }),
				{ minLength: 1, maxLength: 3 },
			),
		}),
		...budget,
		...statesFor([
			STATES.kept,
			STATES.moved,
			STATES.spaceInSearch,
			STATES.outlived,
		]),
		constructed: [
			{
				name: "anchor still matches the longer search",
				enters: [STATES.kept],
				build: (g): A2History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "bc", disabled: false },
						{ name: "bca", disabled: false },
						{ name: "bcb", disabled: false },
					],
					words: [{ text: "bc", slow: false }],
				}),
			},
			{
				name: "anchor stops matching",
				enters: [STATES.moved],
				build: (g): A2History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "ba", disabled: false },
						{ name: "bc", disabled: false },
					],
					words: [{ text: "bc", slow: false }],
				}),
			},
			{
				name: "Space inside a search",
				enters: [STATES.spaceInSearch],
				build: (g): A2History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "ba", disabled: false },
						{ name: "b a", disabled: false },
					],
					words: [{ text: "b a", slow: false }],
				}),
			},
			{
				name: "slow search outlives a timeout",
				enters: [STATES.outlived],
				build: (g): A2History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "bc", disabled: false },
						{ name: "bca", disabled: false },
					],
					words: [{ text: "bca", slow: true }],
				}),
			},
		],
	},
	resolve: (h: A2History): Plan => planOf(h, wordActions(h.words)),
	owns: [
		"src/list/list-keyboard-delegate.ts#ListKeyboardDelegate.getKeyForSearch",
		"src/selection/create-type-select.ts#createTypeSelect",
	],
	...shared,
	calibrations: [
		{
			name: "leave a still-matching anchor",
			law: LAW.A2,
			history: { constructed: "anchor still matches the longer search" },
			corrupt: shiftFirst(LAW.A2),
		},
	],
});

type A3History = Base & { runs: { letter: string; times: number }[] };
oracleProperty({
	id: "typeahead.repeated-letter-cycles",
	law: {
		statement:
			"For every run of one letter typed without a pause, each press moves focus to the next enabled option after the focused one whose name starts with that letter (ignoring case and accents), wrapping, even when an option's name starts with the repeated letters.",
		authority:
			'create-type-select.ts (as of 4103ef51): "the search is multiple iterations of the same letter (e.g "aaa"), then cycle through first-letter matches". Decision by David Di Biase (GitHub davedbase), 2026-12-06: cycle even when a name starts with the repeated letters, as React Aria (useTypeSelect: "matching native browser behavior"), Radix, Zag and Chromium type_ahead.cc do.',
		limits: "Runs of one exact character; mixed case is A9.",
	},
	histories: {
		arbitrary: fc.record({
			...baseFields,
			runs: fc.array(
				fc.record({ letter: letterArb, times: fc.integer({ min: 2, max: 4 }) }),
				{ minLength: 1, maxLength: 3 },
			),
		}),
		...budget,
		...statesFor([
			STATES.cycled,
			STATES.cycleWrapped,
			STATES.cycledPastDoubled,
		]),
		constructed: [
			{
				name: "cycle and wrap",
				enters: [STATES.cycled, STATES.cycleWrapped],
				build: (g): A3History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "ba", disabled: false },
						{ name: "bc", disabled: false },
					],
					runs: [{ letter: "b", times: 3 }],
				}),
			},
			{
				name: '"bb" cycles past "bba"',
				enters: [STATES.cycled, STATES.cycledPastDoubled],
				build: (g): A3History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "bba", disabled: false },
						{ name: "bc", disabled: false },
					],
					runs: [{ letter: "b", times: 2 }],
				}),
			},
		],
	},
	resolve: (h: A3History): Plan =>
		planOf(
			h,
			h.runs.flatMap((r) => [
				...Array.from({ length: r.times }, () => key(r.letter)),
				PAUSE,
			]),
		),
	owns: [
		"src/list/list-keyboard-delegate.ts#ListKeyboardDelegate.getKeyForSearch",
		"src/selection/create-type-select.ts#createTypeSelect",
	],
	...shared,
	calibrations: [
		{
			name: "stay put on a repeated letter",
			law: LAW.A3,
			history: { constructed: "cycle and wrap" },
			corrupt: shiftFirst(LAW.A3),
		},
	],
});

type A4History = Base & { follows: string[] };
oracleProperty({
	id: "typeahead.space-outside-search",
	law: {
		statement:
			"For every Space typed with no search active, the search stays empty, so the next letter typed without a pause moves focus as a first letter does.",
		authority:
			'create-type-select.ts (as of 4103ef51): with an empty search, pressing Space "should cycle through the selection/deselection of the focused item".',
		limits:
			"The first option is always enabled. Only a Space followed by one letter is generated.",
	},
	histories: {
		arbitrary: fc.record({
			...baseFields,
			follows: fc.array(letterArb, { minLength: 1, maxLength: 3 }),
		}),
		...budget,
		...statesFor([STATES.afterSpace]),
		constructed: [
			{
				name: "Space then a matching letter",
				enters: [STATES.afterSpace],
				build: (g): A4History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "ba", disabled: false },
						{ name: "ca", disabled: false },
					],
					follows: ["c"],
				}),
			},
		],
	},
	resolve: (h: A4History): Plan =>
		planOf(
			h,
			h.follows.flatMap((l) => [key(" "), key(l), PAUSE]),
		),
	owns: [
		"src/list/list-keyboard-delegate.ts#ListKeyboardDelegate.getKeyForSearch",
		"src/selection/create-type-select.ts#createTypeSelect",
	],
	...shared,
	calibrations: [
		{
			name: "letter swallowed after Space",
			law: LAW.A4,
			history: { constructed: "Space then a matching letter" },
			corrupt: shiftFirst(LAW.A4),
		},
	],
});

type A5History = Base & { actions: Action[] };
const nonTextAction = fc.oneof(
	fc.record({
		kind: fc.constant("key" as const),
		key: fc.constantFrom(...NAMED_KEYS),
	}),
	fc.record({
		kind: fc.constant("key" as const),
		key: letterArb,
		mod: fc.constantFrom("ctrl" as const, "meta" as const),
	}),
);
const anyAction: fc.Arbitrary<Action> = fc.oneof(
	{
		weight: 5,
		arbitrary: fc.record({
			kind: fc.constant("key" as const),
			key: fc.constantFrom(...LETTERS, " "),
		}),
	},
	{ weight: 1, arbitrary: nonTextAction },
	{ weight: 1, arbitrary: fc.record({ kind: fc.constant("pause" as const) }) },
);
oracleProperty({
	id: "typeahead.focus-is-an-option",
	law: {
		statement:
			"For every typing sequence, after every key focus is on an enabled option of the list (never a disabled option or a section header), and no key throws.",
		authority:
			"Listbox contract: disabled options are skipped by keyboard navigation (ListKeyboardDelegate.getKeyBelow), and sections are not options.",
		limits: "The first option is always enabled.",
	},
	histories: {
		arbitrary: fc.record({
			...baseFields,
			actions: fc.array(anyAction, { minLength: 1, maxLength: 12 }),
		}),
		...budget,
		...statesFor([STATES.grouped]),
		constructed: [
			{
				name: "sections with a disabled match",
				enters: [STATES.grouped],
				build: (g): A5History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "ba", disabled: true },
						{ name: "bc", disabled: false },
					],
					sections: true,
					actions: [
						{ kind: "key", key: "b" },
						{ kind: "key", key: " " },
						{ kind: "key", key: "c" },
						{ kind: "pause" },
						{ kind: "key", key: "a" },
					],
				}),
			},
		],
	},
	resolve: (h: A5History): Plan => planOf(h, h.actions),
	owns: [
		"src/list/list-keyboard-delegate.ts#ListKeyboardDelegate.getKeyForSearch",
		"src/selection/create-type-select.ts#createTypeSelect",
	],
	model,
	reached: (_p: Plan, _t: ReadonlyArray<Observation>, e: Expected) => e.states,
	driver,
	check: (plan, trace) => checkOption(plan, trace),
	calibrations: [
		{
			name: "focus on a disabled option",
			law: LAW.A5,
			history: { constructed: "sections with a disabled match" },
			corrupt: (trace) =>
				trace.map((o, i) =>
					i === 1
						? {
								...o,
								value: {
									index: 1,
									isOption: true,
									ariaDisabled: true,
									selected: [],
								},
							}
						: o,
				),
		},
	],
});

type A6History = Base & { selectFirst: boolean; words: Word[] };
oracleProperty({
	id: "typeahead.space-in-search-keeps-selection",
	law: {
		statement:
			"For every Space typed while a search is active, in single and multiple selection, the set of selected options does not change (A6) and the key's default is prevented, so the page does not scroll (A10).",
		authority:
			'create-type-select.ts (as of 4103ef51): "Do not propagate the Space bar event if it\'s meant to be part of the search". Approved by David Di Biase (GitHub davedbase), 2026-12-06.',
		limits:
			"Only Spaces inside a word typed without a pause are generated; the option may already be selected by a Space typed before the search.",
	},
	histories: {
		arbitrary: fc.record({
			...baseFields,
			selectFirst: fc.boolean(),
			words: fc.array(
				fc.record({
					text: fc.constantFrom(...SPACED_WORDS),
					slow: fc.boolean(),
				}),
				{ minLength: 1, maxLength: 3 },
			),
		}),
		...budget,
		...statesFor([STATES.spaceInSearch, STATES.spaceInSearchMultiple]),
		constructed: [
			{
				name: "Space inside a search in multiple selection",
				enters: [STATES.spaceInSearch, STATES.spaceInSearchMultiple],
				build: (g): A6History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "ba", disabled: false },
						{ name: "b a", disabled: false },
					],
					multiple: true,
					selectFirst: false,
					words: [{ text: "b a", slow: false }],
				}),
			},
		],
	},
	resolve: (h: A6History): Plan =>
		planOf(h, [
			...(h.selectFirst ? [key(" "), PAUSE] : []),
			...wordActions(h.words),
		]),
	owns: [
		"src/list/list-keyboard-delegate.ts#ListKeyboardDelegate.getKeyForSearch",
		"src/selection/create-type-select.ts#createTypeSelect",
	],
	...shared,
	calibrations: [
		{
			name: "Space inside a search selects",
			law: LAW.A6,
			history: { constructed: "Space inside a search in multiple selection" },
			corrupt: (trace, plan: Plan) => {
				const step = model(plan).steps.find((s) => s.keepsSelectionSince);
				if (!step) return undefined;
				return trace.map((o) =>
					o.checkpoint === step.checkpoint
						? { ...o, value: { ...(o.value as Seen), selected: [-1] } }
						: o,
				);
			},
		},
	],
});

type A7History = Base & { actions: Action[] };
oracleProperty({
	id: "typeahead.off",
	law: {
		statement:
			"With disallowTypeAhead, for every typing sequence, no key moves focus.",
		authority:
			'listbox-root.tsx:124 JSDoc of disallowTypeAhead: "Whether typeahead is disabled." Approved by David Di Biase (GitHub davedbase), 2026-12-06.',
		limits: "The first option is always enabled.",
	},
	histories: {
		arbitrary: fc.record({
			...baseFields,
			actions: fc.array(anyAction, { minLength: 1, maxLength: 10 }),
		}),
		...budget,
		...statesFor([STATES.typeaheadOff]),
		constructed: [
			{
				name: "letter that would match",
				enters: [STATES.typeaheadOff],
				build: (g): A7History => ({
					...g,
					first: "ab",
					rest: [{ name: "ba", disabled: false }],
					actions: [key("b"), key("a")],
				}),
			},
		],
	},
	resolve: (h: A7History): Plan => planOf(h, h.actions, true),
	owns: [
		"src/list/list-keyboard-delegate.ts#ListKeyboardDelegate.getKeyForSearch",
		"src/selection/create-type-select.ts#createTypeSelect",
	],
	...shared,
	calibrations: [
		{
			name: "focus moves with typeahead off",
			law: LAW.A7,
			history: { constructed: "letter that would match" },
			corrupt: shiftFirst(LAW.A7),
		},
	],
});

type A8History = Base & {
	chunks: { head: string; noise: Action[]; tail: string[] }[];
};
oracleProperty({
	id: "typeahead.non-text-keys",
	law: {
		statement:
			"For every key that is not text (a Ctrl or Meta chord, or a named key such as Shift or F2), focus does not move and the search does not change, so the next letter continues the search typed before it.",
		authority:
			"Decision by David Di Biase (GitHub davedbase), 2026-12-06: keys that aren't text neither move focus nor change the search.",
		limits:
			"Named keys are Shift, F2, Alt and CapsLock; Tab and Escape are left out. At most three non-text keys, 50 ms apart, sit between two letters, so the search never times out between them.",
	},
	histories: {
		arbitrary: fc.record({
			...baseFields,
			chunks: fc.array(
				fc.record({
					head: letterArb,
					noise: fc.array(nonTextAction, { minLength: 1, maxLength: 3 }),
					tail: fc.array(letterArb, { minLength: 1, maxLength: 2 }),
				}),
				{ minLength: 1, maxLength: 2 },
			),
		}),
		...budget,
		...statesFor([STATES.nonTextInSearch, STATES.chord]),
		constructed: [
			{
				name: "Shift inside a search",
				enters: [STATES.nonTextInSearch],
				build: (g): A8History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "ba", disabled: false },
						{ name: "bc", disabled: false },
						{ name: "ca", disabled: false },
					],
					chunks: [{ head: "b", noise: [key("Shift")], tail: ["c"] }],
				}),
			},
			{
				name: "Ctrl chord inside a search",
				enters: [STATES.nonTextInSearch, STATES.chord],
				build: (g): A8History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "ba", disabled: false },
						{ name: "bc", disabled: false },
						{ name: "ca", disabled: false },
					],
					chunks: [
						{
							head: "b",
							noise: [{ kind: "key", key: "c", mod: "ctrl" }],
							tail: ["c"],
						},
					],
				}),
			},
		],
	},
	resolve: (h: A8History): Plan =>
		planOf(
			h,
			h.chunks.flatMap((c) => [
				key(c.head),
				...c.noise,
				...c.tail.map((l) => key(l)),
				PAUSE,
			]),
		),
	owns: [
		"src/list/list-keyboard-delegate.ts#ListKeyboardDelegate.getKeyForSearch",
		"src/selection/create-type-select.ts#createTypeSelect",
	],
	...shared,
	calibrations: [
		{
			name: "search restarts after Shift",
			law: LAW.A8,
			history: { constructed: "Shift inside a search" },
			corrupt: (trace, plan: Plan) => {
				// The letter after the non-text key is the first A8 step that moves focus.
				const steps = model(plan).steps.filter((s) => s.law === LAW.A8);
				const step = steps[steps.length - 1];
				if (!step) return undefined;
				return trace.map((o) =>
					o.checkpoint === step.checkpoint
						? {
								...o,
								value: {
									...(o.value as Seen),
									index: (step.focus + 1) % plan.items.length,
								},
							}
						: o,
				);
			},
		},
	],
});

type A9History = Base & { runs: { letter: string; upper: boolean[] }[] };
oracleProperty({
	id: "typeahead.mixed-case-run",
	law: {
		statement:
			'For every run of one letter typed without a pause in mixed case (e.g. "b" then "B"), the run is a search for that text, not a repeated letter: focus follows A2 for the search "bB" (landing on a name that starts with "bb" if there is one) and does not cycle.',
		authority:
			"Decision by David Di Biase (GitHub davedbase), 2026-12-06, keeping today's behavior: React Aria (useTypeSelect), Radix, Zag, Base UI and Chromium's type_ahead.cc all detect a repeated letter by comparing raw characters, and match case-insensitively.",
		limits: "Runs of two or three presses of a, b or c.",
	},
	histories: {
		arbitrary: fc.record({
			...baseFields,
			runs: fc.array(
				fc.record({
					letter: fc.constantFrom("a", "b", "c"),
					upper: fc.array(fc.boolean(), { minLength: 2, maxLength: 3 }),
				}),
				{ minLength: 1, maxLength: 2 },
			),
		}),
		...budget,
		...statesFor([STATES.mixedCaseRun]),
		constructed: [
			{
				name: '"b" then "B"',
				enters: [STATES.mixedCaseRun],
				build: (g): A9History => ({
					...g,
					first: "ab",
					rest: [
						{ name: "ba", disabled: false },
						{ name: "bc", disabled: false },
					],
					runs: [{ letter: "b", upper: [false, true] }],
				}),
			},
		],
	},
	resolve: (h: A9History): Plan =>
		planOf(
			h,
			h.runs.flatMap((r) => [
				...r.upper.map((up) => key(up ? r.letter.toUpperCase() : r.letter)),
				PAUSE,
			]),
		),
	owns: [
		"src/list/list-keyboard-delegate.ts#ListKeyboardDelegate.getKeyForSearch",
		"src/selection/create-type-select.ts#createTypeSelect",
	],
	...shared,
	calibrations: [
		{
			name: "a mixed-case run cycles",
			law: LAW.A9,
			history: { constructed: '"b" then "B"' },
			corrupt: shiftFirst(LAW.A9),
		},
	],
});
