/*
 * Portions of this file are based on code from ariakit.
 * MIT Licensed, Copyright (c) Diego Haz.
 *
 * Credits to the Ariakit team:
 * https://github.com/ariakit/ariakit/blob/8a13899ff807bbf39f3d89d2d5964042ba4d5287/packages/ariakit-react-utils/src/__tests__/hooks-test.tsx
 */

import { render } from "@solidjs/testing-library";
import { type Accessor, createSignal, flush } from "solid-js";
import { vi } from "vitest";

import { createTagName } from "./create-tag-name.ts";

describe("createTagName", () => {
	it("should use 'tagName' from ref", () => {
		let tagName: Accessor<string | undefined>;

		const TestComponent = () => {
			const [ref, setRef] = createSignal<HTMLDivElement | undefined>(
				undefined,
				{ ownedWrite: true },
			);
			tagName = createTagName(ref, () => "button");
			return <div ref={setRef} />;
		};

		render(() => <TestComponent />);

		expect(tagName!()).toBe("div");
	});

	it("should keep 'tagName' from ref when the fallback changes", () => {
		let tagName: Accessor<string | undefined>;
		const [fallback, setFallback] = createSignal("button");

		const TestComponent = () => {
			const [ref, setRef] = createSignal<HTMLDivElement | undefined>(
				undefined,
				{ ownedWrite: true },
			);
			tagName = createTagName(ref, fallback);
			return <div ref={setRef} />;
		};

		render(() => <TestComponent />);
		flush();

		expect(tagName!()).toBe("div");

		setFallback("span");
		flush();

		expect(tagName!()).toBe("div");
	});

	it("should use type as 'tagName' when ref is undefined", () => {
		let tagName: Accessor<string | undefined>;

		const TestComponent = () => {
			const [ref] = createSignal<HTMLDivElement | undefined>(undefined);
			tagName = createTagName(ref, () => "button");
			return <div />;
		};

		render(() => <TestComponent />);

		expect(tagName!()).toBe("button");
	});

	it("should follow a reactive fallback while ref is undefined", () => {
		const warn = vi.spyOn(console, "warn");
		let tagName: Accessor<string | undefined>;
		const [fallback, setFallback] = createSignal("button");

		try {
			const TestComponent = () => {
				const [ref] = createSignal<HTMLDivElement | undefined>(undefined);
				tagName = createTagName(ref, fallback);
				return <div />;
			};

			render(() => <TestComponent />);
			flush();

			expect(tagName!()).toBe("button");

			setFallback("span");
			flush();

			expect(tagName!()).toBe("span");
			expect(warn.mock.calls.flat().map(String).join("\n")).not.toMatch(
				/STRICT_READ_UNTRACKED/,
			);
		} finally {
			warn.mockRestore();
		}
	});
});
