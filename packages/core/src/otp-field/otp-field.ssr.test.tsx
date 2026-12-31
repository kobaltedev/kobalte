import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as OTPField from ".";
import { DEFAULT_NOSCRIPT_CSS_FALLBACK } from "./otp-field-style";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

describe("OTPField (SSR)", () => {
	it("gives the input an id and points it at the label in the server-rendered HTML", () => {
		const html = renderToString(() => (
			<OTPField.Root maxLength={6}>
				<OTPField.Label>Vault code</OTPField.Label>
				<OTPField.Input />
			</OTPField.Root>
		));

		const ids = attr(html, "id");
		const inputId = ids.find((id) => id.endsWith("-input"));
		const labelId = ids.find((id) => id.endsWith("-label"));

		expect(inputId).toBeDefined();
		expect(labelId).toBeDefined();
		expect(attr(html, "aria-labelledby")).toEqual([labelId]);
	});

	it("links the description and the error message from the input", () => {
		const html = renderToString(() => (
			<OTPField.Root maxLength={6} validationState="invalid">
				<OTPField.Label>Vault code</OTPField.Label>
				<OTPField.Input />
				<OTPField.Description>Sent by email</OTPField.Description>
				<OTPField.ErrorMessage>Wrong code</OTPField.ErrorMessage>
			</OTPField.Root>
		));

		const ids = attr(html, "id");
		const describedBy = attr(html, "aria-describedby");

		expect(describedBy).toHaveLength(1);
		expect(describedBy[0]).toContain(
			ids.find((id) => id.endsWith("-description")) as string,
		);
		expect(describedBy[0]).toContain(
			ids.find((id) => id.endsWith("-error-message")) as string,
		);
	});

	it("renders the noscript fallback stylesheet in SSR HTML unless disabled", () => {
		const html = renderToString(() => (
			<OTPField.Root maxLength={6}>
				<OTPField.Label>Vault code</OTPField.Label>
				<OTPField.Input />
			</OTPField.Root>
		));

		expect(html).toContain(
			`<noscript><style>${DEFAULT_NOSCRIPT_CSS_FALLBACK}</style></noscript>`,
		);
		expect(html).toContain("[data-kb-otp-field-input]");

		const disabledHtml = renderToString(() => (
			<OTPField.Root maxLength={6}>
				<OTPField.Label>Vault code</OTPField.Label>
				<OTPField.Input noScriptCSSFallback={null} />
			</OTPField.Root>
		));

		expect(disabledHtml).not.toContain("<noscript");
	});
});
