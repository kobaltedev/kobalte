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
});
