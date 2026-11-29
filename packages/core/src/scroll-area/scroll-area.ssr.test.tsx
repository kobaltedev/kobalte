import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as ScrollArea from "./index.tsx";

describe("ScrollArea (SSR)", () => {
	it("renders the root, viewport and content on the server", () => {
		const html = renderToString(() => (
			<ScrollArea.Root>
				<ScrollArea.Viewport>
					<ScrollArea.Content>Server content</ScrollArea.Content>
				</ScrollArea.Viewport>
				<ScrollArea.Scrollbar orientation="vertical">
					<ScrollArea.Thumb />
				</ScrollArea.Scrollbar>
				<ScrollArea.Corner />
			</ScrollArea.Root>
		));

		expect(html).toContain("Server content");
		expect(html).toContain("data-kb-scroll-area-viewport");
		expect(html).toContain("--kb-scroll-area-corner-width:0px");
		expect(html).toContain('dir="ltr"');
	});

	it("keeps the viewport natively scrollable before hydration", () => {
		const html = renderToString(() => (
			<ScrollArea.Root>
				<ScrollArea.Viewport>
					<ScrollArea.Content>content</ScrollArea.Content>
				</ScrollArea.Viewport>
				<ScrollArea.Scrollbar orientation="vertical">
					<ScrollArea.Thumb />
				</ScrollArea.Scrollbar>
			</ScrollArea.Root>
		));

		expect(html).toContain("overflow-x:auto");
		expect(html).toContain("overflow-y:auto");
		// hidden scrollbars (no measured overflow on the server) are not rendered
		expect(html).not.toContain('aria-hidden="true"');
	});

	it("renders a scrollbar with type='always'", () => {
		const html = renderToString(() => (
			<ScrollArea.Root type="always">
				<ScrollArea.Viewport>
					<ScrollArea.Content>content</ScrollArea.Content>
				</ScrollArea.Viewport>
				<ScrollArea.Scrollbar orientation="vertical">
					<ScrollArea.Thumb />
				</ScrollArea.Scrollbar>
			</ScrollArea.Root>
		));

		expect(html).toContain('data-orientation="vertical"');
		expect(html).toContain('data-state="visible"');
	});
});
