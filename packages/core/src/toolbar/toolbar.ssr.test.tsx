import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Toolbar from "./index.tsx";

describe("Toolbar (SSR)", () => {
	it("renders the toolbar and its items on the server", () => {
		const html = renderToString(() => (
			<Toolbar.Root aria-label="Formatting">
				<Toolbar.Button>Bold</Toolbar.Button>
				<Toolbar.Separator />
				<Toolbar.Link href="#help">Help</Toolbar.Link>
			</Toolbar.Root>
		));

		expect(html).toContain('role="toolbar"');
		expect(html).toContain('aria-orientation="horizontal"');
		expect(html).toContain("<button");
		expect(html).toContain('data-orientation="vertical"');
		expect(html).toContain('href="#help"');
	});

	it("renders a disabled toolbar with data-disabled on the root and aria-disabled on items", () => {
		const html = renderToString(() => (
			<Toolbar.Root aria-label="Formatting" disabled>
				<Toolbar.Button>Bold</Toolbar.Button>
				<Toolbar.Link href="#help">Help</Toolbar.Link>
			</Toolbar.Root>
		));

		const toolbarTag = html.match(/<div[^>]*role="toolbar"[^>]*>/)?.[0] ?? "";
		expect(toolbarTag).toContain("data-disabled");
		expect(toolbarTag).not.toContain("aria-disabled");
		expect(html).toContain('aria-disabled="true"');
		expect(html).not.toContain('href="#help"');
	});
});
