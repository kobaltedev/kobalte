import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Accordion from ".";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

describe("Accordion (SSR)", () => {
	it("links the expanded trigger and its content in the server-rendered HTML", () => {
		const html = renderToString(() => (
			<Accordion.Root defaultValue={["one"]}>
				<Accordion.Item value="one" id="item-one">
					<Accordion.Header>
						<Accordion.Trigger>One</Accordion.Trigger>
					</Accordion.Header>
					<Accordion.Content>Content one</Accordion.Content>
				</Accordion.Item>
				<Accordion.Item value="two" id="item-two">
					<Accordion.Header>
						<Accordion.Trigger>Two</Accordion.Trigger>
					</Accordion.Header>
					<Accordion.Content>Content two</Accordion.Content>
				</Accordion.Item>
			</Accordion.Root>
		));

		expect(attr(html, "aria-controls")).toEqual(["item-one-content"]);
		expect(attr(html, "aria-labelledby")).toEqual(["item-one-trigger"]);
		expect(attr(html, "id")).toEqual(
			expect.arrayContaining(["item-one-trigger", "item-one-content"]),
		);
	});
});
