import { type Color, parseColor } from "@solid-primitives/utils/colors";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import { I18nProvider } from "../i18n/i18n-provider.tsx";
import * as ColorSlider from "./index.tsx";

function Slider(props: ColorSlider.ColorSliderRootProps) {
	return (
		<ColorSlider.Root data-testid="root" {...props}>
			<ColorSlider.Label>Channel</ColorSlider.Label>
			<ColorSlider.ValueLabel data-testid="value-label" />
			<ColorSlider.Track data-testid="track">
				<ColorSlider.Thumb data-testid="thumb">
					<ColorSlider.Input data-testid="input" />
				</ColorSlider.Thumb>
			</ColorSlider.Track>
		</ColorSlider.Root>
	);
}

const inputValue = (el: HTMLElement) => (el as HTMLInputElement).value;

// jsdom does not implement pointer capture.
function stubPointerCapture() {
	const captured = new Set<number>();
	const proto = HTMLElement.prototype as any;
	const original = {
		set: proto.setPointerCapture,
		has: proto.hasPointerCapture,
		release: proto.releasePointerCapture,
	};
	beforeEach(() => {
		captured.clear();
		proto.setPointerCapture = (id: number) => captured.add(id);
		proto.hasPointerCapture = (id: number) => captured.has(id);
		proto.releasePointerCapture = (id: number) => captured.delete(id);
	});
	afterEach(() => {
		proto.setPointerCapture = original.set;
		proto.hasPointerCapture = original.has;
		proto.releasePointerCapture = original.release;
	});
}

describe("ColorSlider dragging", () => {
	stubPointerCapture();

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("renders a reactive JSX display label using the current color", () => {
		const [value, setValue] = createSignal(parseColor("hsl(20, 100%, 50%)"));
		const getDisplayLabel = vi.fn((color: Color) => (
			<strong>{color.getChannelValue("hue")} degrees</strong>
		));
		const { getByTestId } = render(() => (
			<Slider
				channel="hue"
				colorSpace="hsl"
				value={value()}
				getDisplayLabel={getDisplayLabel}
			/>
		));
		flush();

		const label = getByTestId("value-label");
		const thumb = getByTestId("thumb");
		expect(label.querySelector("strong")).toHaveTextContent("20 degrees");
		expect(thumb.getAttribute("aria-valuetext")).toMatch(/^20°, /);
		expect(getByTestId("root")).not.toHaveAttribute("getDisplayLabel");
		expect(getDisplayLabel).toHaveBeenCalledTimes(1);

		setValue(parseColor("hsl(40, 100%, 50%)"));
		flush();
		expect(label.querySelector("strong")).toHaveTextContent("40 degrees");
		expect(thumb.getAttribute("aria-valuetext")).toMatch(/^40°, /);
		expect(getDisplayLabel).toHaveBeenCalledTimes(2);
	});

	it("moves the thumb when dragged", () => {
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<Slider
				channel="hue"
				defaultValue={parseColor("hsl(0, 100%, 50%)")}
				onChange={onChange}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();

		vi.spyOn(getByTestId("track"), "getBoundingClientRect").mockReturnValue({
			width: 360,
			height: 10,
			top: 0,
			left: 0,
			right: 360,
			bottom: 10,
		} as DOMRect);

		const thumb = getByTestId("thumb");
		fireEvent.pointerDown(thumb, { pointerId: 1, clientX: 0, clientY: 0 });
		flush();
		fireEvent.pointerMove(thumb, { pointerId: 1, clientX: 30, clientY: 0 });
		flush();
		fireEvent.pointerMove(thumb, { pointerId: 1, clientX: 60, clientY: 0 });
		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", "60");
		expect(onChange).toHaveBeenCalledTimes(2);
		expect(onChange.mock.calls[1][0].toString("hsl")).toBe("hsl(60 100% 50%)");

		fireEvent.pointerUp(thumb, { pointerId: 1, clientX: 60, clientY: 0 });
		flush();

		expect(onChangeEnd).toHaveBeenCalledTimes(1);
		expect(onChangeEnd.mock.calls[0][0].toString("hsl")).toBe(
			"hsl(60 100% 50%)",
		);
	});
});

describe("ColorSlider (characterization)", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("renders a slider thumb with the channel range", () => {
		const { getByTestId, getByRole } = render(() => <Slider channel="hue" />);
		flush();

		expect(getByRole("group")).toBe(getByTestId("root"));
		const thumb = getByTestId("thumb");
		expect(thumb).toHaveAttribute("role", "slider");
		expect(thumb).toHaveAttribute("aria-valuemin", "0");
		expect(thumb).toHaveAttribute("aria-valuemax", "360");
		expect(thumb).toHaveAttribute("aria-valuenow", "0");
		expect(getByTestId("value-label")).toHaveTextContent("0°");
		expect(inputValue(getByTestId("input"))).toBe("0");
	});

	it("uses defaultValue (uncontrolled)", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Slider
				channel="saturation"
				defaultValue={parseColor("hsl(120, 40%, 30%)")}
				onChange={onChange}
			/>
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowRight" });
		flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange.mock.calls[0][0].toString("hsl")).toBe("hsl(120 41% 30%)");
		expect(inputValue(getByTestId("input"))).toBe("41");
	});

	it("does not update when controlled", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Slider
				channel="lightness"
				value={parseColor("hsl(120, 40%, 30%)")}
				onChange={onChange}
			/>
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowRight" });
		flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange.mock.calls[0][0].toString("hsl")).toBe("hsl(120 40% 31%)");
		expect(inputValue(getByTestId("input"))).toBe("30");
	});

	it("follows a controlled value", () => {
		const [value, setValue] = createSignal<Color>(parseColor("#336699"));
		const { getByTestId } = render(() => (
			<Slider channel="red" value={value()} onChange={setValue} />
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowLeft" });
		flush();

		expect(inputValue(getByTestId("input"))).toBe("50");
		expect(value().toString("hex")).toBe("#326699");
	});

	it("converts to the given colorSpace", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Slider
				channel="hue"
				colorSpace="hsb"
				defaultValue={parseColor("#ff0000")}
				onChange={onChange}
			/>
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowRight" });
		flush();

		expect(onChange.mock.calls[0][0].getColorSpace()).toBe("hsb");
		expect(onChange.mock.calls[0][0].toString("hsb")).toBe("hsb(1 100% 100%)");
	});

	it.each([
		["ArrowRight", {}, "31"],
		["ArrowLeft", {}, "29"],
		["ArrowUp", {}, "31"],
		["ArrowDown", {}, "29"],
		["PageUp", {}, "66"],
		["PageDown", {}, "0"],
		["Home", {}, "0"],
		["End", {}, "360"],
	])("%s %o steps the hue", (key, mods, expected) => {
		const { getByTestId } = render(() => (
			<Slider channel="hue" defaultValue={parseColor("hsl(30, 50%, 50%)")} />
		));
		flush();

		// Home and End act on the focused thumb only.
		fireEvent.focus(getByTestId("thumb"));
		flush();
		fireEvent.keyDown(getByTestId("thumb"), { key, ...mods });
		flush();

		expect(inputValue(getByTestId("input"))).toBe(expected);
	});

	it("flips horizontal keys in RTL", () => {
		const { getByTestId } = render(() => (
			<I18nProvider locale="ar-AE">
				<Slider channel="hue" defaultValue={parseColor("hsl(30, 50%, 50%)")} />
			</I18nProvider>
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowRight" });
		flush();

		expect(inputValue(getByTestId("input"))).toBe("29");
	});

	it("fires onChangeEnd when the thumb loses focus after a keyboard change", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<Slider
				channel="hue"
				defaultValue={parseColor("hsl(30, 50%, 50%)")}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();

		const thumb = getByTestId("thumb");
		fireEvent.focus(thumb);
		fireEvent.keyDown(thumb, { key: "ArrowRight" });
		flush();
		expect(onChangeEnd).not.toHaveBeenCalled();

		fireEvent.blur(thumb);
		flush();

		expect(onChangeEnd).toHaveBeenCalledTimes(1);
		expect(onChangeEnd.mock.calls[0][0].toString("hsl")).toBe(
			"hsl(31 50% 50%)",
		);
	});

	it("submits the hidden input with its name", () => {
		let form!: HTMLFormElement;
		render(() => (
			<form ref={form}>
				<Slider
					channel="blue"
					name="blue"
					defaultValue={parseColor("#102030")}
				/>
			</form>
		));
		flush();

		expect(new FormData(form).get("blue")).toBe("48");
	});

	it("resets the channel to its minimum on form reset", () => {
		let form!: HTMLFormElement;
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<form ref={form}>
				<Slider
					channel="hue"
					defaultValue={parseColor("hsl(30, 50%, 50%)")}
					onChange={onChange}
				/>
			</form>
		));
		flush();

		form.reset();
		flush();

		// The underlying Slider is controlled, so its reset reports its own
		// default (`[minValue]`) rather than the color slider's defaultValue.
		expect(inputValue(getByTestId("input"))).toBe("0");
		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it("ignores input when disabled", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Slider channel="hue" disabled onChange={onChange} />
		));
		flush();

		expect(getByTestId("root")).toHaveAttribute("data-disabled");
		expect(getByTestId("input")).toBeDisabled();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowRight" });
		flush();
		expect(onChange).not.toHaveBeenCalled();
	});

	it("marks readOnly", () => {
		const { getByTestId } = render(() => <Slider channel="hue" readOnly />);
		flush();

		expect(getByTestId("root")).toHaveAttribute("data-readonly");
	});
});

describe("ColorSlider hidden form input (#811)", () => {
	it("exposes only the thumb as a slider and hides the nested input", () => {
		const { getAllByRole, getByTestId } = render(() => (
			<Slider channel="hue" defaultValue={parseColor("hsl(0, 100%, 50%)")} />
		));
		flush();

		const sliders = getAllByRole("slider");
		expect(sliders).toHaveLength(1);
		expect(sliders[0]).toBe(getByTestId("thumb"));

		const input = getByTestId("input") as HTMLInputElement;
		expect(input.hidden).toBe(true);
		expect(input).toHaveAttribute("aria-hidden", "true");
		expect(input).toHaveAttribute("tabindex", "-1");
		expect(input).not.toHaveAttribute("aria-valuetext");
	});

	it("moves focus to the thumb when the label is clicked", () => {
		const { getByTestId, getByText } = render(() => (
			<Slider channel="hue" defaultValue={parseColor("hsl(0, 100%, 50%)")} />
		));
		flush();

		fireEvent.click(getByText("Channel"));
		flush();

		expect(document.activeElement).toBe(getByTestId("thumb"));
	});
});
