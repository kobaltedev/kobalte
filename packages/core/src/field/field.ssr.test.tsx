import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Field from "./index.tsx";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

describe("Field (SSR)", () => {
	it("associates the label and the control in the server-rendered HTML", () => {
		const html = renderToString(() => (
			<Field.Root>
				<Field.Label>Email</Field.Label>
				<Field.Control />
			</Field.Root>
		));

		const ids = attr(html, "id");
		const controlId = ids.find((id) => id.endsWith("-input"));
		const labelId = ids.find((id) => id.endsWith("-label"));

		expect(controlId).toBeDefined();
		expect(attr(html, "for")).toEqual([controlId]);
		expect(attr(html, "aria-labelledby")).toEqual([labelId]);
		expect(attr(html, "role")).toEqual([]);
	});

	it("derives the part ids from the root id", () => {
		const html = renderToString(() => (
			<Field.Root id="email">
				<Field.Label>Email</Field.Label>
				<Field.Control />
			</Field.Root>
		));

		expect(attr(html, "id")).toEqual(["email", "email-label", "email-input"]);
		expect(attr(html, "for")).toEqual(["email-input"]);
		expect(attr(html, "aria-labelledby")).toEqual(["email-label"]);
	});

	it("links the description and the error message from the control", () => {
		const html = renderToString(() => (
			<Field.Root validationState="invalid" required>
				<Field.Label>Email</Field.Label>
				<Field.Control />
				<Field.Description>We never share it.</Field.Description>
				<Field.ErrorMessage>An email is required.</Field.ErrorMessage>
			</Field.Root>
		));

		const ids = attr(html, "id");
		const described = attr(html, "aria-describedby")[0].split(" ");

		expect(described).toHaveLength(2);
		expect(ids).toEqual(expect.arrayContaining(described));
		expect(described.some((id) => id.endsWith("-description"))).toBe(true);
		expect(described.some((id) => id.endsWith("-error-message"))).toBe(true);
		expect(attr(html, "aria-invalid")).toEqual(["true"]);
		expect(attr(html, "aria-required")).toEqual(["true"]);
		expect(html).toMatch(/<input[^>]*\brequired\b/);
	});

	it("does not reference an error message for a valid field", () => {
		const html = renderToString(() => (
			<Field.Root>
				<Field.Control />
				<Field.ErrorMessage>An email is required.</Field.ErrorMessage>
			</Field.Root>
		));

		expect(html).not.toContain("An email is required.");
		expect(attr(html, "aria-describedby").join(" ")).not.toContain(
			"error-message",
		);
		expect(attr(html, "aria-invalid")).toEqual([]);
	});

	it("does not render match messages or validity before validation", () => {
		const html = renderToString(() => (
			<Field.Root required>
				<Field.Control />
				<Field.ErrorMessage match="valueMissing">Required.</Field.ErrorMessage>
				<Field.ErrorMessage match={(value) => value === ""}>
					Empty.
				</Field.ErrorMessage>
				<Field.Validity>
					{(state) => <span>{String(state.validity)}</span>}
				</Field.Validity>
			</Field.Root>
		));

		expect(html).not.toContain("Required.");
		expect(html).not.toContain("Empty.");
		expect(html).toContain("undefined");
		expect(attr(html, "aria-invalid")).toEqual([]);
	});
});
