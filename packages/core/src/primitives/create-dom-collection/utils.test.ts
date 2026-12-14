import fc from "fast-check";
import { afterEach, describe, expect, it } from "vitest";

import type { DomCollectionItem } from "./types.ts";
import { findDOMIndex } from "./utils.ts";

afterEach(() => {
	document.body.innerHTML = "";
});

function toItem(element: Element): DomCollectionItem {
	return { ref: () => element };
}

// A tree of nested elements in document order, so that items can sit at
// different depths, as menu and listbox items do inside groups.
function buildTree(depths: number[]) {
	const root = document.createElement("div");
	document.body.append(root);
	const elements: Element[] = [];
	for (const depth of depths) {
		let parent: Element = root;
		for (let level = 0; level < depth; level++) {
			const group = document.createElement("div");
			parent.append(group);
			parent = group;
		}
		const element = document.createElement("span");
		parent.append(element);
		elements.push(element);
	}
	return elements;
}

describe("findDOMIndex", () => {
	it("returns the index the item takes in a list kept in DOM order", () => {
		fc.assert(
			fc.property(
				fc.array(fc.integer({ min: 0, max: 3 }), {
					minLength: 2,
					maxLength: 12,
				}),
				fc.nat(),
				(depths, pick) => {
					document.body.innerHTML = "";
					const elements = buildTree(depths);
					const index = pick % elements.length;
					const others = elements.filter((_, i) => i !== index).map(toItem);
					const item = toItem(elements[index] as Element);
					expect(findDOMIndex(others, item)).toBe(index);
				},
			),
		);
	});

	it("skips items that have no element yet", () => {
		fc.assert(
			fc.property(
				fc.array(fc.boolean(), { minLength: 2, maxLength: 12 }),
				fc.nat(),
				(mounted, pick) => {
					document.body.innerHTML = "";
					const elements = buildTree(mounted.map(() => 0));
					const index = pick % elements.length;
					const items: DomCollectionItem[] = [];
					let expected = 0;
					for (const [i, element] of elements.entries()) {
						if (i === index) continue;
						if (!mounted[i]) {
							items.push({ ref: () => undefined });
							continue;
						}
						items.push(toItem(element));
					}
					// Unmounted items before the last mounted one that precedes
					// the new item still count toward its index.
					for (let i = items.length - 1; i >= 0; i--) {
						const element = items[i]?.ref();
						if (element && i < index) {
							expected = i + 1;
							break;
						}
					}
					expect(findDOMIndex(items, toItem(elements[index] as Element))).toBe(
						expected,
					);
				},
			),
		);
	});

	it("returns -1 for an item with no element or an empty list", () => {
		const [element] = buildTree([0]);
		expect(findDOMIndex([], { ref: () => undefined })).toBe(-1);
		expect(findDOMIndex([], toItem(element as Element))).toBe(-1);
	});
});
