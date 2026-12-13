import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as ColorField from "./index.tsx";

function Field(props: ColorField.ColorFieldRootProps) {
	return (
		<ColorField.Root data-testid="root" {...props}>
			<ColorField.Label>Color</ColorField.Label>
			<ColorField.Input data-testid="input" />
			<ColorField.Description>Hex</ColorField.Description>
		</ColorField.Root>
	);
}

const input = (el: HTMLElement) => el as HTMLInputElement;

function type(el: HTMLElement, value: string) {
	input(el).value = value;
	fireEvent.input(el);
	flush();
}

describe("ColorField (characterization)", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("renders a labelled, described text input", () => {
		const { getByTestId, getByRole } = render(() => <Field />);
		flush();

		const el = getByRole("textbox");
		expect(el).toBe(getByTestId("input"));
		expect(el).toHaveAttribute("autocomplete", "off");
		expect(el).toHaveAttribute("spellcheck", "false");
		expect(el).toHaveAccessibleName("Color");
		expect(el).toHaveAccessibleDescription("Hex");
		expect(input(el).value).toBe("");
	});

	it("normalizes defaultValue to hex", () => {
		const { getByTestId } = render(() => <Field defaultValue="f00" />);
		flush();

		expect(input(getByTestId("input")).value).toBe("#FF0000");
	});

	it("reports every allowed keystroke and rejects other characters", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => <Field onChange={onChange} />);
		flush();

		const el = getByTestId("input");
		type(el, "#12");
		expect(onChange).toHaveBeenLastCalledWith("#12");

		type(el, "#12z");
		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it("normalizes the value on blur", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => <Field onChange={onChange} />);
		flush();

		const el = getByTestId("input");
		type(el, "abc");
		fireEvent.blur(el);
		flush();

		expect(onChange).toHaveBeenLastCalledWith("#AABBCC");
		expect(input(el).value).toBe("#AABBCC");
	});

	it("reverts an invalid value to the last valid one on blur", () => {
		const { getByTestId } = render(() => <Field defaultValue="#112233" />);
		flush();

		const el = getByTestId("input");
		fireEvent.blur(el);
		flush();

		type(el, "#12");
		type(el, "#1");
		fireEvent.blur(el);
		flush();

		expect(input(el).value).toBe("#112233");
	});

	it("follows a controlled value", () => {
		const [value, setValue] = createSignal("#000000");
		const { getByTestId } = render(() => (
			<Field value={value()} onChange={setValue} />
		));
		flush();

		const el = getByTestId("input");
		type(el, "#0f0");
		fireEvent.blur(el);
		flush();

		expect(value()).toBe("#00FF00");
		expect(input(el).value).toBe("#00FF00");
	});

	it("submits its value with the name", () => {
		let form!: HTMLFormElement;
		render(() => (
			<form ref={form}>
				<Field name="color" defaultValue="#123456" />
			</form>
		));
		flush();

		expect(new FormData(form).get("color")).toBe("#123456");
	});

	it("is disabled and readOnly through the root", () => {
		const { getByTestId, unmount } = render(() => <Field disabled />);
		flush();
		expect(getByTestId("input")).toBeDisabled();
		expect(getByTestId("root")).toHaveAttribute("data-disabled");
		unmount();

		const r = render(() => <Field readOnly />);
		flush();
		expect(r.getByTestId("input")).toHaveAttribute("readonly");
	});
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<ColorField.Root validationState="invalid" {...extra}>
					<ColorField.Label {...extra}>Color</ColorField.Label>
					<ColorField.Input {...extra} />
					<ColorField.Description {...extra}>Hex</ColorField.Description>
					<ColorField.ErrorMessage {...extra}>Error</ColorField.ErrorMessage>
				</ColorField.Root>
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
});
