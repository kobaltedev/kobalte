import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as PasswordInput from "./index.tsx";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

describe("PasswordInput (SSR)", () => {
	it('renders type="password" and wires the trigger to the input', () => {
		const html = renderToString(() => (
			<PasswordInput.Root>
				<PasswordInput.Label>Password</PasswordInput.Label>
				<PasswordInput.Input />
				<PasswordInput.VisibilityTrigger>
					<PasswordInput.Indicator fallback="hidden">
						shown
					</PasswordInput.Indicator>
				</PasswordInput.VisibilityTrigger>
			</PasswordInput.Root>
		));

		expect(attr(html, "type")).toContain("password");
		expect(attr(html, "type")).not.toContain("text");
		expect(attr(html, "aria-pressed")).toEqual(["false"]);
		expect(attr(html, "aria-label")).toEqual(["Show password"]);
		expect(html).toContain("hidden");
		expect(html).not.toContain("shown");

		const inputId = attr(html, "id").find((id) => id.endsWith("-input"));
		expect(inputId).toBeDefined();
		expect(attr(html, "aria-controls")).toEqual([inputId]);
		expect(attr(html, "for")).toEqual([inputId]);
	});

	it('renders type="text" when defaultVisible is set', () => {
		const html = renderToString(() => (
			<PasswordInput.Root defaultVisible>
				<PasswordInput.Input />
				<PasswordInput.VisibilityTrigger />
			</PasswordInput.Root>
		));

		expect(attr(html, "type")).toContain("text");
		expect(attr(html, "type")).not.toContain("password");
		expect(attr(html, "aria-pressed")).toEqual(["true"]);
	});
});
