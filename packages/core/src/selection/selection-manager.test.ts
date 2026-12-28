import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { ListCollection } from "../list/list-collection.ts";
import type { CollectionNode } from "../primitives/create-collection/index.ts";
import { SelectionManager } from "./selection-manager.ts";
import {
	type MultipleSelectionState,
	Selection,
	type SelectionBehavior,
	type SelectionMode,
} from "./types.ts";

interface Setup {
	mode: SelectionMode;
	behavior: SelectionBehavior;
	disallowEmpty: boolean;
	// One entry per node: "item", "disabled" or "section".
	nodes: Array<"item" | "disabled" | "section">;
}

type Operation =
	| {
			op: "toggle" | "replace" | "extend" | "select";
			at: number;
			touch: boolean;
	  }
	| { op: "selectAll" | "clear" | "toggleSelectAll" };

function sorted(keys: Iterable<string>) {
	return [...keys].sort();
}

function createManager(setup: Setup) {
	const nodes: CollectionNode[] = setup.nodes.map((type, i) => ({
		type: type === "section" ? "section" : "item",
		key: `k${i}`,
		rawValue: i,
		textValue: `k${i}`,
		disabled: type === "disabled",
		level: 0,
		index: 0,
	}));
	const collection = new ListCollection(nodes);

	// A plain state object: the manager is tested on its own, without the
	// reactive state, which has tests through the components.
	let selectedKeys: Set<string> = new Selection();
	let behavior = setup.behavior;
	let focused = false;
	let focusedKey: string | undefined;
	const state: MultipleSelectionState = {
		selectionMode: () => setup.mode,
		selectionBehavior: () => behavior,
		setSelectionBehavior: (value) => {
			behavior = value;
		},
		disallowEmptySelection: () => setup.disallowEmpty,
		selectedKeys: () => selectedKeys,
		setSelectedKeys: (keys) => {
			selectedKeys = keys;
		},
		isFocused: () => focused,
		setFocused: (value) => {
			focused = value;
		},
		focusedKey: () => focusedKey,
		setFocusedKey: (key) => {
			focusedKey = key;
		},
	};

	return new SelectionManager(() => collection, state);
}

const setup = fc.record({
	// Multiple mode has the most rules, so it gets the most runs.
	mode: fc.oneof(
		fc.constantFrom<SelectionMode>("none", "single"),
		fc.constant<SelectionMode>("multiple"),
		fc.constant<SelectionMode>("multiple"),
	),
	behavior: fc.constantFrom<SelectionBehavior>("toggle", "replace"),
	disallowEmpty: fc.boolean(),
	nodes: fc.array(
		fc.oneof(
			{ weight: 6, arbitrary: fc.constant("item" as const) },
			{ weight: 2, arbitrary: fc.constant("disabled" as const) },
			{ weight: 1, arbitrary: fc.constant("section" as const) },
		),
		{ minLength: 1, maxLength: 10 },
	),
});

// Extend gets extra weight: a shift-click only shows its rules after
// another call has set an anchor and an end.
const targeted = (ops: Array<"toggle" | "replace" | "extend" | "select">) =>
	fc.record({ op: fc.constantFrom(...ops), at: fc.nat(), touch: fc.boolean() });
const operation: fc.Arbitrary<Operation> = fc.oneof(
	{ weight: 3, arbitrary: targeted(["toggle", "replace", "select"]) },
	{ weight: 3, arbitrary: targeted(["extend"]) },
	{
		weight: 1,
		arbitrary: fc.record({
			op: fc.constantFrom("selectAll", "clear", "toggleSelectAll"),
		}),
	},
) as fc.Arbitrary<Operation>;

function run(manager: SelectionManager, key: string, operation: Operation) {
	switch (operation.op) {
		case "toggle":
			return manager.toggleSelection(key);
		case "replace":
			return manager.replaceSelection(key);
		case "extend":
			return manager.extendSelection(key);
		case "select":
			return manager.select(
				key,
				(operation.touch
					? { pointerType: "touch" }
					: { pointerType: "mouse" }) as PointerEvent,
			);
		case "selectAll":
			return manager.selectAll();
		case "clear":
			return manager.clearSelection();
		case "toggleSelectAll":
			return manager.toggleSelectAll();
	}
}

describe("SelectionManager", () => {
	it("keeps its rules over any sequence of calls", () => {
		fc.assert(
			fc.property(
				setup,
				fc.array(operation, { minLength: 3, maxLength: 30 }),
				(setup, operations) => {
					const manager = createManager(setup);
					const keys = setup.nodes.map((_, i) => `k${i}`);
					const enabled = keys.filter((_, i) => setup.nodes[i] === "item");
					const order = (key: string) => keys.indexOf(key);
					const between = (a: string, b: string) =>
						keys.filter(
							(_key, i) =>
								setup.nodes[i] !== "section" &&
								i >= Math.min(order(a), order(b)) &&
								i <= Math.max(order(a), order(b)),
						);

					for (const operation of operations) {
						const key = keys[
							("at" in operation ? operation.at : 0) % keys.length
						] as string;
						const isEnabled = enabled.includes(key);
						const previous = manager.selectedKeys() as Selection;
						const before = new Set(previous);

						run(manager, key, operation);

						const after = manager.selectedKeys();

						// No selection mode: nothing is ever selected.
						if (setup.mode === "none") {
							expect(after.size).toBe(0);
							continue;
						}

						// Only enabled items are selected.
						for (const selected of after) {
							expect(enabled).toContain(selected);
						}

						// Single mode: at most one item.
						if (setup.mode === "single") {
							expect(after.size).toBeLessThanOrEqual(1);
						}

						// A selection that may not be empty stays non-empty. Only for
						// enabled targets: replaceSelection on a disabled key empties it.
						if (
							setup.disallowEmpty &&
							before.size > 0 &&
							(isEnabled || !("at" in operation))
						) {
							expect(after.size).toBeGreaterThan(0);
						}

						// A section is never a target.
						if ("at" in operation && setup.nodes[order(key)] === "section") {
							expect(sorted(after)).toEqual(sorted(before));
							continue;
						}

						if (operation.op === "replace" && isEnabled) {
							expect([...after]).toEqual([key]);
						}

						if (
							operation.op === "toggle" &&
							isEnabled &&
							setup.mode === "multiple"
						) {
							// Toggling flips the key and leaves the rest alone, unless
							// that would empty a selection that may not be empty.
							const expected = new Set(before);
							if (expected.has(key)) expected.delete(key);
							else expected.add(key);
							if (setup.disallowEmpty && expected.size === 0) {
								expect(sorted(after)).toEqual(sorted(before));
							} else {
								expect(sorted(after)).toEqual(sorted(expected));
							}
						}

						if (
							operation.op === "extend" &&
							isEnabled &&
							setup.mode === "multiple"
						) {
							// Shift-click: the range from the anchor to the previous end
							// is replaced by the enabled items from the anchor to the key.
							const anchorKey = previous.anchorKey ?? key;
							const currentKey = previous.currentKey ?? key;
							const expected = new Set(before);
							for (const item of between(anchorKey, currentKey))
								expected.delete(item);
							for (const item of between(anchorKey, key)) {
								if (enabled.includes(item)) expected.add(item);
							}
							expect(sorted(after)).toEqual(sorted(expected));
						}

						if (operation.op === "selectAll" && setup.mode === "multiple") {
							expect(sorted(after)).toEqual(sorted(enabled));
						}

						if (operation.op === "clear") {
							if (!setup.disallowEmpty) expect(after.size).toBe(0);
						}
					}
				},
			),
		);
	});
});
