import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Editable from "./index.tsx";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

describe("Editable (SSR)", () => {
	it("renders the preview and a hidden input holding the value", () => {
		const html = renderToString(() => (
			<Editable.Root name="title" defaultValue="Hello">
				<Editable.Preview />
				<Editable.Input />
			</Editable.Root>
		));

		expect(html).toMatch(/<span[^>]*>Hello<\/span>/);
		expect(html).toMatch(/<input[^>]*\bhidden\b/);
		expect(attr(html, "name")).toEqual(["title"]);
		expect(attr(html, "value")).toEqual(["Hello"]);
		expect(html).not.toContain("data-editing");
	});

	it("renders the input in edit mode with 'defaultEdit'", () => {
		const html = renderToString(() => (
			<Editable.Root defaultValue="Hello" defaultEdit>
				<Editable.Preview />
				<Editable.Input />
			</Editable.Root>
		));

		expect(html).toContain("data-editing");
		expect(html).toMatch(/<span[^>]*\bhidden\b/);
		expect(html).not.toMatch(/<input[^>]*\bhidden\b/);
	});

	it("associates the label and the input in the server-rendered HTML", () => {
		const html = renderToString(() => (
			<Editable.Root defaultValue="Hello">
				<Editable.Label>Title</Editable.Label>
				<Editable.Preview />
				<Editable.Input />
			</Editable.Root>
		));

		const ids = attr(html, "id");
		const inputId = ids.find((id) => id.endsWith("-input"));

		expect(inputId).toBeDefined();
		expect(attr(html, "for")).toEqual([inputId]);
		const labelId = ids.find((id) => id.endsWith("-label"));
		const previewId = ids.find((id) => id.endsWith("-preview"));

		// The preview (a focusable button) and the input are both labelled.
		expect(attr(html, "aria-labelledby")).toEqual([
			`${labelId} ${previewId}`,
			labelId,
		]);
	});
});
