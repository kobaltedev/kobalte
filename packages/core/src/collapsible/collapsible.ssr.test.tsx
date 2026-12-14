import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Collapsible from ".";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

describe("Collapsible (SSR)", () => {
	it("points the trigger at the open content in the server-rendered HTML", () => {
		const html = renderToString(() => (
			<Collapsible.Root id="c" defaultOpen>
				<Collapsible.Trigger>Toggle</Collapsible.Trigger>
				<Collapsible.Content>Content</Collapsible.Content>
			</Collapsible.Root>
		));

		expect(attr(html, "aria-controls")).toEqual(["c-content"]);
		expect(attr(html, "id")).toContain("c-content");
	});

	it("leaves aria-controls off the trigger while closed", () => {
		const html = renderToString(() => (
			<Collapsible.Root id="c">
				<Collapsible.Trigger>Toggle</Collapsible.Trigger>
				<Collapsible.Content>Content</Collapsible.Content>
			</Collapsible.Root>
		));

		expect(attr(html, "aria-controls")).toEqual([]);
	});
});
