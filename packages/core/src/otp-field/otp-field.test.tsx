import { fireEvent, render, screen } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";

import { flush } from "solid-js";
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

	it("keeps a string style on Root and Input", () => {
		render(() => (
			<OTPField.Root maxLength={6} data-testid="root" style="color: red">
				<OTPField.Input style="font-size: 20px" />
			</OTPField.Root>
		));

		const root = screen.getByTestId("root");
		expect(root.style.color).toBe("red");
		expect(root.style.position).toBe("relative");

		const input = screen.getByRole("textbox");
		expect(input.style.fontSize).toBe("20px");
		expect(input.style.position).toBe("absolute");
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<OTPField.Root maxLength={6} validationState="invalid" {...extra}>
					<OTPField.Label {...extra}>Code</OTPField.Label>
					<OTPField.Input {...extra} />
					<OTPField.Description {...extra}>Description</OTPField.Description>
					<OTPField.ErrorMessage {...extra}>Error</OTPField.ErrorMessage>
				</OTPField.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(5);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	it("only listens for document selectionchange while focused", () => {
		const addSpy = vi.spyOn(document, "addEventListener");
		const removeSpy = vi.spyOn(document, "removeEventListener");

		try {
			render(() => (
				<OTPField.Root maxLength={4}>
					<OTPField.Label>Code</OTPField.Label>
					<OTPField.Input />
				</OTPField.Root>
			));
			flush();

			const selectionAddsBeforeFocus = addSpy.mock.calls.filter(
				([type]) => type === "selectionchange",
			);
			expect(selectionAddsBeforeFocus).toHaveLength(0);

			const input = screen.getByRole("textbox", { name: "Code" });
			fireEvent.focus(input);
			flush();

			const selectionAddsAfterFocus = addSpy.mock.calls.filter(
				([type]) => type === "selectionchange",
			);
			expect(selectionAddsAfterFocus).toHaveLength(1);

			fireEvent.blur(input);
			flush();

			const selectionRemovesAfterBlur = removeSpy.mock.calls.filter(
				([type]) => type === "selectionchange",
			);
			expect(selectionRemovesAfterBlur).toHaveLength(1);
		} finally {
			addSpy.mockRestore();
			removeSpy.mockRestore();
		}
	});

	it.each([
		{ pattern: undefined, pasted: "123-456", expected: "123456" },
		{ pattern: undefined, pasted: "123*456", expected: "123456" },
		{ pattern: "^[a-zA-Z0-9]*$", pasted: "AB1-2cd", expected: "AB12cd" },
		{ pattern: "^[A-Z]*$", pasted: " ABC def DEF", expected: "ABCDEF" },
		{ pattern: "^[A-Z]\\d*$", pasted: "A12-345", expected: "A12345" },
		{ pattern: "^[A-Z]*$", pasted: "123", expected: "" },
	])(
		'pastes "$pasted" as "$expected" with pattern $pattern',
		async ({ pattern, pasted, expected }) => {
			const user = userEvent.setup();

			render(() => (
				<OTPField.Root maxLength={6}>
					<OTPField.Input {...(pattern ? { pattern } : {})} />
				</OTPField.Root>
			));

			const input = screen.getByRole<HTMLInputElement>("textbox");
			await user.click(input);
			await user.paste(pasted);

			expect(input.value).toBe(expected);
		},
	);

	it("refuses a typed character that the pattern does not allow", async () => {
		const user = userEvent.setup();

		render(() => (
			<OTPField.Root maxLength={6}>
				<OTPField.Input pattern="^[A-Z]*$" />
			</OTPField.Root>
		));

		const input = screen.getByRole<HTMLInputElement>("textbox");
		await user.click(input);
		await user.keyboard("A1B-C");

		expect(input.value).toBe("ABC");
	});

	it("does not inject the noscript fallback stylesheet on client mount", () => {
		const { container } = render(() => (
			<OTPField.Root maxLength={6}>
				<OTPField.Label>Vault code</OTPField.Label>
				<OTPField.Input />
			</OTPField.Root>
		));

		const noscript = container.querySelector("noscript");
		expect(noscript).not.toBeNull();
		expect(container.querySelector("noscript style")).toBeNull();
		expect(noscript?.innerHTML).toBe("");
	});

	it("omits the noscript element when noScriptCSSFallback is null", () => {
		const { container } = render(() => (
			<OTPField.Root maxLength={6}>
				<OTPField.Label>Vault code</OTPField.Label>
				<OTPField.Input noScriptCSSFallback={null} />
			</OTPField.Root>
		));

		expect(container.querySelector("noscript")).toBeNull();
	});
});
