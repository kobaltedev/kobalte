import fc from "fast-check";
import { createRoot } from "solid-js";
import { describe, expect, it } from "vitest";

import { createFilter, type Filter } from "./create-filter.ts";

function withFilter(
	options: Intl.CollatorOptions,
	run: (filter: Filter) => void,
) {
	createRoot((dispose) => {
		try {
			run(createFilter(options));
		} finally {
			dispose();
		}
	});
}

const sensitivity = fc.constantFrom<Intl.CollatorOptions["sensitivity"]>(
	"base",
	"accent",
	"case",
	"variant",
);

// Letters with and without accents and case, so the collator options matter,
// and accents in both composed and decomposed form.
const text = fc.string({
	unit: fc.constantFrom(
		"a",
		"A",
		"b",
		"e",
		"é",
		// The same letter, decomposed (NFD), as macOS file names write it.
		"e\u0301",
		"E",
		"o",
		"ö",
		" ",
		"-",
	),
	maxLength: 8,
});

describe("createFilter", () => {
	it("matches the empty string at the start, the end and inside", () => {
		fc.assert(
			fc.property(sensitivity, text, (sensitivity, value) => {
				withFilter({ sensitivity }, (filter) => {
					expect(filter.startsWith(value, "")).toBe(true);
					expect(filter.endsWith(value, "")).toBe(true);
					expect(filter.contains(value, "")).toBe(true);
				});
			}),
		);
	});

	it("finds every substring of a string", () => {
		fc.assert(
			fc.property(
				sensitivity,
				text,
				text,
				text,
				(sensitivity, before, middle, after) => {
					withFilter({ sensitivity }, (filter) => {
						const value = before + middle + after;
						expect(filter.startsWith(middle + after, middle)).toBe(true);
						expect(filter.endsWith(before + middle, middle)).toBe(true);
						expect(filter.contains(value, middle)).toBe(true);
					});
				},
			),
		);
	});

	it("contains whatever it starts or ends with", () => {
		fc.assert(
			fc.property(sensitivity, text, text, (sensitivity, value, query) => {
				withFilter({ sensitivity }, (filter) => {
					if (
						filter.startsWith(value, query) ||
						filter.endsWith(value, query)
					) {
						expect(filter.contains(value, query)).toBe(true);
					}
				});
			}),
		);
	});

	it("ignores case and accents at base sensitivity", () => {
		fc.assert(
			fc.property(text, text, (value, query) => {
				withFilter({ sensitivity: "base" }, (filter) => {
					const plain = (s: string) =>
						s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
					expect(filter.contains(value, query)).toBe(
						plain(value).includes(plain(query)),
					);
				});
			}),
		);
	});
});

describe("createFilter examples", () => {
	it("finds a composed letter from its decomposed form", () => {
		withFilter({ sensitivity: "base" }, (filter) => {
			expect(filter.contains("café", "cafe\u0301")).toBe(true);
			expect(filter.contains("é", "e\u0301")).toBe(true);
		});
	});
});
