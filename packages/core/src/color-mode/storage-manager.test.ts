import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { createCookieStorageManager } from "./storage-manager.ts";

const KEY = "kb-color-mode";

const mode = fc.constantFrom("light", "dark", "system");

// Other cookies, including names that end or start with the key.
const otherCookie = fc
	.tuple(
		fc.oneof(
			fc.stringMatching(/^[a-z][a-z0-9_]{0,10}$/),
			fc.constantFrom(`my-${KEY}`, `${KEY}-old`, `x${KEY}`),
		),
		fc.stringMatching(/^[a-zA-Z0-9]{1,10}$/),
	)
	.filter(([name]) => name !== KEY)
	.map(([name, value]) => `${name}=${value}`);

describe("createCookieStorageManager", () => {
	it("reads the color mode wherever its cookie sits in the header", () => {
		fc.assert(
			fc.property(
				fc.array(otherCookie, { maxLength: 5 }),
				fc.array(otherCookie, { maxLength: 5 }),
				mode,
				(before, after, mode) => {
					const cookie = [...before, `${KEY}=${mode}`, ...after].join("; ");
					expect(createCookieStorageManager(KEY, cookie).get("light")).toBe(
						mode,
					);
				},
			),
		);
	});

	it("returns the fallback when no cookie has the exact key", () => {
		fc.assert(
			fc.property(
				fc.array(otherCookie, { minLength: 1, maxLength: 5 }),
				(cookies) => {
					const cookie = cookies.join("; ");
					expect(createCookieStorageManager(KEY, cookie).get("system")).toBe(
						"system",
					);
				},
			),
		);
	});
});
