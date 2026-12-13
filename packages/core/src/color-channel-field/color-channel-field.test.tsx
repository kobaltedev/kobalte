import { type Color, parseColor } from "@solid-primitives/utils/colors";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as ColorChannelField from "./index.tsx";

function Field(props: ColorChannelField.ColorChannelFieldRootProps) {
	return (
		<ColorChannelField.Root data-testid="root" {...props}>
			<ColorChannelField.Label>Channel</ColorChannelField.Label>
			<ColorChannelField.Input data-testid="input" />
			<ColorChannelField.IncrementTrigger data-testid="inc" />
			<ColorChannelField.DecrementTrigger data-testid="dec" />
			<ColorChannelField.HiddenInput data-testid="hidden" />
		</ColorChannelField.Root>
	);
}

const input = (el: HTMLElement) => el as HTMLInputElement;

describe("ColorChannelField (characterization)", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("renders a spin button with the channel value", () => {
		const { getByTestId, getByRole } = render(() => (
			<Field channel="hue" defaultValue={parseColor("hsl(120, 50%, 50%)")} />
		));
		flush();

		const el = getByRole("spinbutton");
		expect(el).toBe(getByTestId("input"));
		expect(el).toHaveAccessibleName("Channel");
		expect(input(el).value).toBe("120°");
		expect(el).toHaveAttribute("aria-valuenow", "120");
	});

	it("defaults to hsl(0, 100%, 50%)", () => {
		const { getByTestId } = render(() => <Field channel="saturation" />);
		flush();

		expect(input(getByTestId("input")).value).toBe("100%");
	});

	it("reports the value it re-derives on mount", () => {
		const onChange = vi.fn();
		render(() => (
			<Field
				channel="red"
				defaultValue={parseColor("#336699")}
				onChange={onChange}
			/>
		));
		flush();

		// NumberField reports its raw value from an effect, including on mount,
		// and the field turns it into a new (equal) color.
		expect(onChange).toHaveBeenCalled();
		expect(onChange.mock.lastCall![0].toString("hex")).toBe("#336699");
	});

	it("steps the channel with the arrow keys", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Field
				channel="red"
				defaultValue={parseColor("#336699")}
				onChange={onChange}
			/>
		));
		flush();
		onChange.mockClear();

		fireEvent.keyDown(getByTestId("input"), { key: "ArrowUp" });
		flush();

		expect(onChange).toHaveBeenLastCalledWith(expect.anything());
		expect(onChange.mock.lastCall![0].toString("hex")).toBe("#346699");
		expect(input(getByTestId("input")).value).toBe("52");
	});

	it("converts to the given colorSpace", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Field
				channel="brightness"
				colorSpace="hsb"
				defaultValue={parseColor("#ff0000")}
				onChange={onChange}
			/>
		));
		flush();

		expect(input(getByTestId("input")).value).toBe("100%");
		expect(onChange.mock.lastCall![0].getColorSpace()).toBe("hsb");
	});

	it("follows a controlled value", () => {
		const [value, setValue] = createSignal<Color>(
			parseColor("hsl(10, 50%, 50%)"),
		);
		const { getByTestId } = render(() => (
			<Field channel="hue" value={value()} onChange={setValue} />
		));
		flush();

		fireEvent.keyDown(getByTestId("input"), { key: "ArrowDown" });
		flush();

		expect(value().getChannelValue("hue")).toBe(9);
		expect(input(getByTestId("input")).value).toBe("9°");
	});

	it("shows an external change without reporting the previous value", () => {
		const [value, setValue] = createSignal<Color>(
			parseColor("hsl(10, 50%, 50%)"),
		);
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Field channel="hue" value={value()} onChange={onChange} />
		));
		flush();
		onChange.mockClear();

		setValue(parseColor("hsl(20, 50%, 50%)"));
		flush();
		flush();

		expect(input(getByTestId("input")).value).toBe("20°");
		for (const [color] of onChange.mock.calls) {
			expect(color.getChannelValue("hue")).toBe(20);
		}
	});

	it("submits the hidden input with the name", () => {
		let form!: HTMLFormElement;
		render(() => (
			<form ref={form}>
				<Field
					channel="green"
					name="green"
					defaultValue={parseColor("#336699")}
				/>
			</form>
		));
		flush();

		expect(new FormData(form).get("green")).toBe("102");
	});

	it("is disabled and readOnly through the root", () => {
		const { getByTestId, unmount } = render(() => (
			<Field channel="hue" disabled />
		));
		flush();
		expect(getByTestId("input")).toBeDisabled();
		expect(getByTestId("root")).toHaveAttribute("data-disabled");
		unmount();

		const r = render(() => <Field channel="hue" readOnly />);
		flush();
		expect(r.getByTestId("input")).toHaveAttribute("readonly");
	});
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<ColorChannelField.Root
					channel="red"
					colorSpace="rgb"
					name="red"
					validationState="invalid"
					{...extra}
				>
					<ColorChannelField.Label {...extra}>Red</ColorChannelField.Label>
					<ColorChannelField.Input {...extra} />
					<ColorChannelField.IncrementTrigger {...extra} />
					<ColorChannelField.DecrementTrigger {...extra} />
					<ColorChannelField.HiddenInput {...extra} />
					<ColorChannelField.Description {...extra}>
						Help
					</ColorChannelField.Description>
					<ColorChannelField.ErrorMessage {...extra}>
						Error
					</ColorChannelField.ErrorMessage>
				</ColorChannelField.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(8);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
