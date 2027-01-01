import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as FocusScope from ".";

describe("FocusScope (SSR)", () => {
	it("renders a trapped div with tabindex -1 and its children", () => {
		const html = renderToString(() => (
			<FocusScope.Root>
				<button type="button">First</button>
			</FocusScope.Root>
		));

		expect(html).toContain("<div");
		expect(html).toContain('tabindex="-1"');
		expect(html).toMatch(/\bdata-trapped(?:="")?(?=[\s>])/);
		expect(html).toContain("First");
	});

	it("omits data-trapped when not trapped", () => {
		const html = renderToString(() => (
			<FocusScope.Root trapped={false}>
				<button type="button">First</button>
			</FocusScope.Root>
		));

		expect(html).toContain('tabindex="-1"');
		expect(html).not.toContain("data-trapped");
		expect(html).toContain("First");
	});

	it("renders as another element via 'as'", () => {
		const html = renderToString(() => (
			<FocusScope.Root as="section" trapped={false}>
				Content
			</FocusScope.Root>
		));

		expect(html).toContain("<section");
		expect(html).toContain("Content");
	});
});
