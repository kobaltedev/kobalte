import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Checkbox from "../checkbox/index.tsx";
import * as Field from "../field/index.tsx";
import * as TextField from "../text-field/index.tsx";
import * as Fieldset from "./index.tsx";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

function openingTag(html: string, tag: string): string[] {
	return [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>`, "g"))].map(
		(m) => m[0],
	);
}

describe("Fieldset (SSR)", () => {
	it("renders a fieldset with its legend", () => {
		const html = renderToString(() => (
			<Fieldset.Root id="shipping">
				<Fieldset.Legend>Shipping</Fieldset.Legend>
			</Fieldset.Root>
		));

		expect(openingTag(html, "fieldset")).toHaveLength(1);
		expect(attr(html, "id")).toEqual(["shipping", "shipping-legend"]);
		expect(openingTag(html, "fieldset")[0]).not.toMatch(/\bdisabled\b/);
		expect(openingTag(html, "fieldset")[0]).not.toMatch(/\brole=/);
		expect(openingTag(html, "fieldset")[0]).not.toMatch(/\baria-labelledby=/);
	});

	it("renders nested controls disabled in the server-rendered HTML", () => {
		const html = renderToString(() => (
			<Fieldset.Root disabled>
				<Fieldset.Legend>Profile</Fieldset.Legend>
				<TextField.Root>
					<TextField.Input />
				</TextField.Root>
				<Checkbox.Root>
					<Checkbox.Input />
				</Checkbox.Root>
				<Field.Root>
					<Field.Control />
				</Field.Root>
			</Fieldset.Root>
		));

		expect(openingTag(html, "fieldset")[0]).toMatch(/\bdisabled\b/);

		const inputs = openingTag(html, "input");
		expect(inputs).toHaveLength(3);
		for (const input of inputs) {
			expect(input).toMatch(/\bdisabled\b/);
		}
	});

	it("disables an inner fieldset when the outer one is disabled", () => {
		const html = renderToString(() => (
			<Fieldset.Root disabled>
				<Fieldset.Root>
					<TextField.Root>
						<TextField.Input />
					</TextField.Root>
				</Fieldset.Root>
			</Fieldset.Root>
		));

		const fieldsets = openingTag(html, "fieldset");
		expect(fieldsets).toHaveLength(2);
		expect(fieldsets[1]).toMatch(/\bdisabled\b/);
		expect(fieldsets[1]).toMatch(/\bdata-disabled\b/);
		expect(openingTag(html, "input")[0]).toMatch(/\bdisabled\b/);
	});

	it("links the description and the error message from the fieldset", () => {
		const html = renderToString(() => (
			<Fieldset.Root validationState="invalid">
				<Fieldset.Legend>Shipping</Fieldset.Legend>
				<Fieldset.Description>Where should we send it?</Fieldset.Description>
				<Fieldset.ErrorMessage>An address is required.</Fieldset.ErrorMessage>
			</Fieldset.Root>
		));

		const ids = attr(html, "id");
		const described = attr(html, "aria-describedby")[0].split(" ");

		expect(described).toHaveLength(2);
		expect(ids).toEqual(expect.arrayContaining(described));
	});

	it("renders role group, aria-labelledby and aria-disabled when rendered as a non-native element", () => {
		const html = renderToString(() => (
			<Fieldset.Root as="div" id="shipping" disabled>
				<Fieldset.Legend as="div">Shipping</Fieldset.Legend>
			</Fieldset.Root>
		));

		const rootTag = openingTag(html, "div")[0];

		expect(rootTag).toContain('role="group"');
		expect(rootTag).toContain('aria-labelledby="shipping-legend"');
		expect(rootTag).toContain('aria-disabled="true"');
		expect(rootTag).not.toMatch(/\sdisabled(?=[\s>])/);
	});

	it("respects aria-label on a non-native fieldset in SSR without adding a dangling aria-labelledby", () => {
		const html = renderToString(() => (
			<Fieldset.Root as="div" id="shipping" aria-label="Shipping">
				<TextField.Root>
					<TextField.Input />
				</TextField.Root>
			</Fieldset.Root>
		));

		const rootTag = openingTag(html, "div")[0];

		expect(rootTag).toContain('role="group"');
		expect(rootTag).toContain('aria-label="Shipping"');
		expect(rootTag).not.toContain("aria-labelledby=");
	});
});
