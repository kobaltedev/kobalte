import { renderToString } from "@solidjs/web";
import { For } from "solid-js";
import { describe, expect, it, vi } from "vitest";

import * as TagsInput from "./index.tsx";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

function Example(props: TagsInput.TagsInputRootProps) {
	return (
		<TagsInput.Root {...props}>
			{(state) => (
				<>
					<TagsInput.Label>Tags</TagsInput.Label>
					<TagsInput.Control>
						<For each={state.value()} keyed={false}>
							{(value, index) => (
								<TagsInput.Item value={value()} index={index}>
									<TagsInput.ItemPreview>
										<TagsInput.ItemText />
										<TagsInput.ItemDeleteTrigger>x</TagsInput.ItemDeleteTrigger>
									</TagsInput.ItemPreview>
									<TagsInput.ItemInput />
								</TagsInput.Item>
							)}
						</For>
						<TagsInput.Input />
					</TagsInput.Control>
					<TagsInput.ClearTrigger>Clear</TagsInput.ClearTrigger>
					<TagsInput.HiddenInput />
				</>
			)}
		</TagsInput.Root>
	);
}

describe("TagsInput (SSR)", () => {
	it("renders the default tags, their labels and one hidden input per tag", () => {
		const html = renderToString(() => (
			<Example name="fruits" defaultValue={["apple", "banana"]} />
		));

		expect(html).toContain('role="group"');
		expect(html).toContain(">apple<");
		expect(html).toContain(">banana<");
		expect(attr(html, "aria-label")).toEqual([
			"Delete tag apple",
			"Delete tag banana",
			"Clear all tags",
		]);
		expect(attr(html, "name")).toEqual(["fruits", "fruits"]);
		expect(attr(html, "data-value")).toContain("apple");
		expect(html).not.toMatch(/\bdata-empty\b/);
	});

	it("associates the label and the input", () => {
		const html = renderToString(() => <Example id="tags" />);

		expect(attr(html, "for")).toEqual(["tags-input"]);
		// The root group and the input are both named by the label.
		expect(attr(html, "aria-labelledby")).toEqual(["tags-label", "tags-label"]);
		expect(html).toMatch(/\bdata-empty\b/);
	});

	it("does not write signals while rendering on the server", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const error = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			renderToString(() => (
				<Example defaultValue={["a"]} max={0} allowOverflow />
			));

			const messages = [...warn.mock.calls, ...error.mock.calls].map((call) =>
				String(call[0]),
			);
			expect(messages.filter((m) => m.includes("SERVER_WRITE"))).toEqual([]);
		} finally {
			warn.mockRestore();
			error.mockRestore();
		}
	});

	it("renders aria-disabled on disabled items", () => {
		const html = renderToString(() => (
			<TagsInput.Root defaultValue={["a", "b"]}>
				<TagsInput.Item value="a" index={0} disabled>
					<TagsInput.ItemText />
				</TagsInput.Item>
				<TagsInput.Item value="b" index={1}>
					<TagsInput.ItemText />
				</TagsInput.Item>
			</TagsInput.Root>
		));

		expect(attr(html, "aria-disabled")).toEqual(["true"]);
	});
});
