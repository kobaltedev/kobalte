import { render, screen } from "@solidjs/testing-library";

import { vi } from "vitest";

import * as OTPField from ".";

describe("OTPField", () => {
	beforeAll(() => {
		// The input observes its own size, which jsdom does not implement.
		vi.stubGlobal(
			"ResizeObserver",
			class {
				observe() {}
				unobserve() {}
				disconnect() {}
			},
		);
	});

	afterAll(() => {
		vi.unstubAllGlobals();
	});

	it("links the input to its label and description", () => {
		render(() => (
			<OTPField.Root maxLength={6}>
				<OTPField.Label>Vault code</OTPField.Label>
				<OTPField.Input />
				<OTPField.Description>
					Sent to hermione@example.com
				</OTPField.Description>
			</OTPField.Root>
		));

		const input = screen.getByRole("textbox", { name: "Vault code" });
		const description = screen.getByText("Sent to hermione@example.com");

		expect(input.getAttribute("aria-describedby")).toContain(description.id);
	});

	it("links the input to its error message when invalid", () => {
		render(() => (
			<OTPField.Root maxLength={6} validationState="invalid">
				<OTPField.Label>Vault code</OTPField.Label>
				<OTPField.Input />
				<OTPField.ErrorMessage>Wrong code</OTPField.ErrorMessage>
			</OTPField.Root>
		));

		const input = screen.getByRole("textbox", { name: "Vault code" });
		const error = screen.getByText("Wrong code");

		expect(input.getAttribute("aria-describedby")).toContain(error.id);
	});

	it("follows a custom input id in the label's `for` and `aria-labelledby`", () => {
		render(() => (
			<OTPField.Root maxLength={6}>
				<OTPField.Label>Vault code</OTPField.Label>
				<OTPField.Input id="custom-input" />
			</OTPField.Root>
		));

		const input = screen.getByRole("textbox", { name: "Vault code" });
		const label = screen.getByText("Vault code");

		expect(input.id).toBe("custom-input");
		expect(label.getAttribute("for")).toBe("custom-input");
		expect(input.getAttribute("aria-labelledby")).toBe(label.id);
	});
});
