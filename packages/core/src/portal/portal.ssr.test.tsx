import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Portal from ".";

describe("Portal (SSR)", () => {
	it("renders nothing on the server", () => {
		const html = renderToString(() => (
			<div id="parent">
				<Portal.Root>
					<span id="content">portaled</span>
				</Portal.Root>
			</div>
		));

		expect(html).toContain('id="parent"');
		expect(html).not.toContain("portaled");
	});

	it("renders its children inline when disabled", () => {
		const html = renderToString(() => (
			<div id="parent">
				<Portal.Root disabled>
					<span id="content">inline</span>
				</Portal.Root>
			</div>
		));

		expect(html).toMatch(/<div[^>]*id="parent"[^>]*>.*inline.*<\/div>/s);
	});
});
