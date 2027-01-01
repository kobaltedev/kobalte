import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Field from "../field/index.tsx";
import * as TextField from "../text-field/index.tsx";
import { Form } from "./index.tsx";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

describe("Form (SSR)", () => {
	it("renders server errors on the matching controls", () => {
		const html = renderToString(() => (
			<Form validationErrors={{ email: "Taken", name: ["A", "B"] }}>
				<TextField.Root id="email" name="email">
					<TextField.Label>Email</TextField.Label>
					<TextField.Input />
					<TextField.ErrorMessage />
				</TextField.Root>
				<Field.Root id="name" name="name">
					<Field.Control />
					<Field.ErrorMessage />
				</Field.Root>
				<Field.Root id="other" name="other">
					<Field.Control />
					<Field.ErrorMessage />
				</Field.Root>
			</Form>
		));

		expect(attr(html, "aria-invalid")).toEqual(["true", "true"]);
		const described = attr(html, "aria-describedby").map((v) => v.split(" "));

		expect(described[0]).toContain("email-error-message");
		expect(described[1]).toContain("name-error-message");
		expect(described[2]).not.toContain("other-error-message");
		expect(attr(html, "id")).toEqual(
			expect.arrayContaining(["email-error-message", "name-error-message"]),
		);
		expect(attr(html, "id")).not.toContain("other-error-message");
		expect(html).toContain(">Taken<");
		expect(html).toContain(">A B<");
		expect(html).toMatch(/<form[^>]*data-invalid/);
		expect(html).not.toMatch(/<form[^>]*novalidate/);
	});

	it("sets novalidate in aria mode", () => {
		const html = renderToString(() => <Form validationBehavior="aria" />);

		expect(html).toMatch(/<form[^>]*novalidate/);
		expect(html).not.toMatch(/<form[^>]*data-invalid/);
	});
});
