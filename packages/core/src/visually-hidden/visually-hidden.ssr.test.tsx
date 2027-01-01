import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as VisuallyHidden from ".";

describe("VisuallyHidden (SSR)", () => {
	it("renders a span with visually hidden styles and text content", () => {
		const html = renderToString(() => (
			<VisuallyHidden.Root>Close</VisuallyHidden.Root>
		));

		expect(html).toContain("<span");
		expect(html).toContain("position:absolute");
		expect(html).toContain("width:1px");
		expect(html).toContain("height:1px");
		expect(html).toContain("overflow:hidden");
		expect(html).toContain("white-space:nowrap");
		expect(html).toContain("Close");
	});

	it("merges user style object and string on the server", () => {
		const fromObject = renderToString(() => (
			<VisuallyHidden.Root style={{ color: "red" }}>Label</VisuallyHidden.Root>
		));
		const fromString = renderToString(() => (
			<VisuallyHidden.Root style="color: red">Label</VisuallyHidden.Root>
		));

		expect(fromObject).toContain("position:absolute");
		expect(fromObject).toContain("color:red");
		expect(fromString).toContain("position:absolute");
		expect(fromString).toContain("color:red");
	});

	it("renders as another element via 'as'", () => {
		const html = renderToString(() => (
			<VisuallyHidden.Root as="div">Label</VisuallyHidden.Root>
		));

		expect(html).toContain("<div");
		expect(html).toContain("Label");
	});
});
