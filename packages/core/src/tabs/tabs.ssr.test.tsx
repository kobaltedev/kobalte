import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Tabs from ".";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

describe("Tabs (SSR)", () => {
	it("links the selected tab and the panels in the server-rendered HTML", () => {
		const html = renderToString(() => (
			<Tabs.Root id="t" defaultValue="a">
				<Tabs.List>
					<Tabs.Trigger value="a">A</Tabs.Trigger>
					<Tabs.Trigger value="b">B</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="a">Panel A</Tabs.Content>
				<Tabs.Content value="b" forceMount>
					Panel B
				</Tabs.Content>
			</Tabs.Root>
		));

		// Only the selected tab points at its panel.
		expect(attr(html, "aria-controls")).toEqual(["t-content-a"]);
		expect(attr(html, "aria-labelledby")).toEqual([
			"t-trigger-a",
			"t-trigger-b",
		]);
		expect(attr(html, "id")).toEqual(
			expect.arrayContaining([
				"t-trigger-a",
				"t-trigger-b",
				"t-content-a",
				"t-content-b",
			]),
		);
	});
});
