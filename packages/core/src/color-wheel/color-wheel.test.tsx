import { installPointerEvent } from "@kobalte/tests";
import { type Color, parseColor } from "@solid-primitives/utils/colors";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import { I18nProvider } from "../i18n/i18n-provider.tsx";
import * as ColorWheel from "./index.tsx";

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

function Wheel(props: ColorWheel.ColorWheelRootProps) {
	return (
		<ColorWheel.Root data-testid="root" {...props}>
			<ColorWheel.Label>Hue</ColorWheel.Label>
			<ColorWheel.Track data-testid="track">
				<ColorWheel.Thumb data-testid="thumb">
					<ColorWheel.Input data-testid="input" />
				</ColorWheel.Thumb>
			</ColorWheel.Track>
			<ColorWheel.ValueLabel data-testid="value-label" />
		</ColorWheel.Root>
	);
}

const hueOf = (el: HTMLElement) => (el as HTMLInputElement).value;

function mockSize(element: HTMLElement) {
	vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
		width: 100,
		height: 100,
		top: 0,
		left: 0,
		right: 100,
		bottom: 100,
	} as DOMRect);
}

describe("ColorWheel (characterization)", () => {
	installPointerEvent();
	stubPointerCapture();

	beforeAll(() => {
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

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("renders a labelled slider thumb and a hidden range input", () => {
		const { getByTestId } = render(() => <Wheel />);
		flush();

		expect(getByTestId("root")).toHaveAttribute("role", "group");

		const thumb = getByTestId("thumb");
		expect(thumb).toHaveAttribute("role", "slider");
		expect(thumb).toHaveAttribute("aria-valuenow", "0");
		expect(thumb).toHaveAttribute("aria-valuemin", "0");
		expect(thumb).toHaveAttribute("aria-valuemax", "360");
		expect(thumb.getAttribute("aria-valuetext")).toMatch(/^0°, /);
		expect(thumb).toHaveAttribute("tabindex", "0");

		expect(hueOf(getByTestId("input"))).toBe("0");
		expect(getByTestId("value-label")).toHaveTextContent("0°");
	});

	it("renders a reactive JSX display label using the current color", () => {
		const [value, setValue] = createSignal(parseColor("hsl(20, 100%, 50%)"));
		const getDisplayLabel = vi.fn((color: Color) => (
			<strong>{color.getChannelValue("hue")} degrees</strong>
		));
		const { getByTestId } = render(() => (
			<Wheel value={value()} getDisplayLabel={getDisplayLabel} />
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

	it("uses defaultValue (uncontrolled)", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Wheel
				defaultValue={parseColor("hsl(100, 50%, 50%)")}
				onChange={onChange}
			/>
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowUp" });
		flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange.mock.calls[0][0].toString("hsl")).toBe("hsl(101 50% 50%)");
		expect(hueOf(getByTestId("input"))).toBe("101");
	});

	it("keeps an hsb value in hsb, converts rgb to hsl", () => {
		const onChange = vi.fn();
		const { getByTestId, unmount } = render(() => (
			<Wheel
				defaultValue={parseColor("hsb(100, 50%, 50%)")}
				onChange={onChange}
			/>
		));
		flush();
		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowUp" });
		flush();
		expect(onChange.mock.calls[0][0].getColorSpace()).toBe("hsb");
		unmount();

		const onChange2 = vi.fn();
		const r = render(() => (
			<Wheel defaultValue={parseColor("rgb(255, 0, 0)")} onChange={onChange2} />
		));
		flush();
		fireEvent.keyDown(r.getByTestId("thumb"), { key: "ArrowUp" });
		flush();
		expect(onChange2.mock.calls[0][0].getColorSpace()).toBe("hsl");
	});

	it("does not update when controlled", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Wheel value={parseColor("hsl(100, 50%, 50%)")} onChange={onChange} />
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowDown" });
		flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(hueOf(getByTestId("input"))).toBe("100");
	});

	it("follows a controlled value", () => {
		const [value, setValue] = createSignal<Color>(
			parseColor("hsl(100, 50%, 50%)"),
		);
		const { getByTestId } = render(() => (
			<Wheel value={value()} onChange={setValue} />
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowDown" });
		flush();

		expect(hueOf(getByTestId("input"))).toBe("99");
	});

	it.each([
		["ArrowRight", {}, "101"],
		["ArrowLeft", {}, "99"],
		["ArrowUp", {}, "101"],
		["ArrowDown", {}, "99"],
		["ArrowUp", { shiftKey: true }, "120"],
		["PageUp", {}, "120"],
		["PageDown", {}, "90"],
		["Home", {}, "0"],
		["End", {}, "0"],
	])("%s %o sets the hue to %s", (key, mods, expected) => {
		const { getByTestId } = render(() => (
			<Wheel defaultValue={parseColor("hsl(100, 50%, 50%)")} />
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key, ...mods });
		flush();

		expect(hueOf(getByTestId("input"))).toBe(expected);
	});

	it("wraps around at 0", () => {
		const { getByTestId } = render(() => <Wheel />);
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowDown" });
		flush();

		expect(hueOf(getByTestId("input"))).toBe("359");
	});

	it("flips horizontal keys in RTL", () => {
		const { getByTestId } = render(() => (
			<I18nProvider locale="ar-AE">
				<Wheel defaultValue={parseColor("hsl(100, 50%, 50%)")} />
			</I18nProvider>
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowRight" });
		flush();

		expect(hueOf(getByTestId("input"))).toBe("99");
	});

	it("does not fire onChangeEnd for keyboard steps", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => <Wheel onChangeEnd={onChangeEnd} />);
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowUp" });
		flush();

		expect(onChangeEnd).not.toHaveBeenCalled();
	});

	it("sets the hue from a track press and reports onChangeEnd", () => {
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<Wheel onChange={onChange} onChangeEnd={onChangeEnd} />
		));
		flush();

		const track = getByTestId("track");
		vi.spyOn(track, "getBoundingClientRect").mockReturnValue({
			width: 100,
			height: 100,
			top: 0,
			left: 0,
			right: 100,
			bottom: 100,
		} as DOMRect);

		// Straight below the center.
		fireEvent.pointerDown(track, {
			pointerId: 1,
			pointerType: "mouse",
			clientX: 50,
			clientY: 100,
		});
		flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange.mock.calls[0][0].getChannelValue("hue")).toBe(90);

		fireEvent.pointerUp(track, {
			pointerId: 1,
			pointerType: "mouse",
			clientX: 50,
			clientY: 100,
		});
		flush();

		expect(onChangeEnd).toHaveBeenCalledTimes(1);
		expect(onChangeEnd.mock.calls[0][0].getChannelValue("hue")).toBe(90);
	});

	it("submits the hidden input with its name", () => {
		let form!: HTMLFormElement;
		render(() => (
			<form ref={form}>
				<Wheel name="hue" defaultValue={parseColor("hsl(200, 50%, 50%)")} />
			</form>
		));
		flush();

		expect(new FormData(form).get("hue")).toBe("200");
	});

	it("resets to defaultValue on form reset", () => {
		let form!: HTMLFormElement;
		const { getByTestId } = render(() => (
			<form ref={form}>
				<Wheel defaultValue={parseColor("hsl(200, 50%, 50%)")} />
			</form>
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowUp" });
		flush();
		expect(hueOf(getByTestId("input"))).toBe("201");

		form.reset();
		flush();
		expect(hueOf(getByTestId("input"))).toBe("200");
	});

	it("ignores input when disabled", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Wheel disabled onChange={onChange} />
		));
		flush();

		const thumb = getByTestId("thumb");
		expect(thumb).not.toHaveAttribute("tabindex");
		expect(getByTestId("root")).toHaveAttribute("data-disabled");
		expect(getByTestId("input")).toBeDisabled();

		fireEvent.keyDown(thumb, { key: "ArrowUp" });
		flush();
		expect(onChange).not.toHaveBeenCalled();
	});

	it("marks readOnly", () => {
		const { getByTestId } = render(() => <Wheel readOnly />);
		flush();

		expect(getByTestId("root")).toHaveAttribute("data-readonly");
		expect(getByTestId("thumb")).toHaveAttribute("aria-readonly", "true");
	});

	it.each([
		"ArrowLeft",
		"ArrowRight",
		"ArrowUp",
		"ArrowDown",
		"Home",
		"End",
		"PageUp",
		"PageDown",
	])("ignores %s when readOnly", (key) => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Wheel
				readOnly
				defaultValue={parseColor("hsl(120, 50%, 50%)")}
				onChange={onChange}
			/>
		));
		flush();

		const thumb = getByTestId("thumb");
		expect(thumb).toHaveAttribute("tabindex", "0");
		fireEvent.keyDown(thumb, { key });
		flush();

		expect(onChange).not.toHaveBeenCalled();
		expect(hueOf(getByTestId("input"))).toBe("120");
	});

	it.each(["track", "thumb"])(
		"ignores dragging the %s when readOnly",
		(part) => {
			const onChange = vi.fn();
			const onChangeEnd = vi.fn();
			const { getByTestId } = render(() => (
				<Wheel
					readOnly
					defaultValue={parseColor("hsl(120, 50%, 50%)")}
					onChange={onChange}
					onChangeEnd={onChangeEnd}
				/>
			));
			flush();
			mockSize(getByTestId("track"));

			const target = getByTestId(part);
			fireEvent.pointerDown(target, { pointerId: 1, clientX: 20, clientY: 20 });
			flush();
			fireEvent.pointerMove(target, { pointerId: 1, clientX: 70, clientY: 90 });
			flush();
			fireEvent.pointerUp(target, { pointerId: 1, clientX: 70, clientY: 90 });
			flush();

			expect(getByTestId("thumb")).toHaveFocus();
			expect(onChange).not.toHaveBeenCalled();
			expect(onChangeEnd).not.toHaveBeenCalled();
			expect(hueOf(getByTestId("input"))).toBe("120");
		},
	);

	it("restores the hidden input when readOnly", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Wheel
				readOnly
				defaultValue={parseColor("hsl(120, 50%, 50%)")}
				onChange={onChange}
			/>
		));
		flush();

		const input = getByTestId("input");
		fireEvent.change(input, { target: { value: "60" } });
		flush();

		expect(onChange).not.toHaveBeenCalled();
		expect(hueOf(input)).toBe("120");
	});

	it("follows a controlled value and a form reset when readOnly", () => {
		const [value, setValue] = createSignal<Color | undefined>(
			parseColor("hsl(120, 50%, 50%)"),
		);
		const [readOnly, setReadOnly] = createSignal(false);
		let form!: HTMLFormElement;
		const controlled = render(() => <Wheel readOnly value={value()} />);
		flush();
		setValue(parseColor("hsl(200, 50%, 50%)"));
		flush();
		expect(hueOf(controlled.getByTestId("input"))).toBe("200");
		controlled.unmount();

		const { getByTestId } = render(() => (
			<form ref={form}>
				<Wheel
					readOnly={readOnly()}
					defaultValue={parseColor("hsl(120, 50%, 50%)")}
				/>
			</form>
		));
		flush();
		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowRight" });
		flush();
		expect(hueOf(getByTestId("input"))).toBe("121");

		setReadOnly(true);
		flush();
		form.reset();
		flush();
		expect(hueOf(getByTestId("input"))).toBe("120");
	});

	it("reports the end of a drag when readOnly turns on during it", () => {
		const [readOnly, setReadOnly] = createSignal(false);
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<Wheel
				readOnly={readOnly()}
				defaultValue={parseColor("hsl(120, 50%, 50%)")}
				onChange={onChange}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();
		const target = getByTestId("track");
		mockSize(target);

		fireEvent.pointerDown(target, { pointerId: 1, clientX: 50, clientY: 100 });
		flush();
		expect(onChange).toHaveBeenCalledTimes(1);
		const picked = onChange.mock.calls[0][0].toString("hsl");

		setReadOnly(true);
		flush();
		fireEvent.pointerMove(target, { pointerId: 1, clientX: 20, clientY: 20 });
		fireEvent.pointerUp(target, { pointerId: 1, clientX: 20, clientY: 20 });
		flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChangeEnd).toHaveBeenCalledTimes(1);
		expect(onChangeEnd.mock.calls[0][0].toString("hsl")).toBe(picked);
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<ColorWheel.Root validationState="invalid" {...extra}>
					<ColorWheel.Label {...extra}>Hue</ColorWheel.Label>
					<ColorWheel.ValueLabel {...extra} />
					<ColorWheel.Track {...extra}>
						<ColorWheel.Thumb {...extra}>
							<ColorWheel.Input {...extra} />
						</ColorWheel.Thumb>
					</ColorWheel.Track>
					<ColorWheel.Description {...extra}>Help</ColorWheel.Description>
					<ColorWheel.ErrorMessage {...extra}>Error</ColorWheel.ErrorMessage>
				</ColorWheel.Root>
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

describe("ColorWheel hidden form input", () => {
	beforeAll(() => {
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

	it("exposes only the thumb as a slider and hides the nested input", () => {
		const { getAllByRole, getByTestId } = render(() => (
			<form data-testid="form">
				<Wheel
					name="hue"
					defaultValue={parseColor("hsl(0, 100%, 50%)")}
					disabled={false}
				/>
			</form>
		));
		flush();

		const sliders = getAllByRole("slider");
		expect(sliders).toHaveLength(1);
		expect(sliders[0]).toBe(getByTestId("thumb"));

		const input = getByTestId("input") as HTMLInputElement;
		expect(input.hidden).toBe(true);
		expect(input).toHaveAttribute("aria-hidden", "true");
		expect(input).toHaveAttribute("tabindex", "-1");
		expect(input).not.toHaveAttribute("aria-labelledby");
		expect(input).not.toHaveAttribute("aria-valuetext");

		const form = getByTestId("form") as HTMLFormElement;
		expect([...new FormData(form).entries()]).toEqual([["hue", "0"]]);
	});

	it("moves focus to the thumb when the label is clicked", () => {
		const { getByTestId, getByText } = render(() => (
			<Wheel defaultValue={parseColor("hsl(0, 100%, 50%)")} />
		));
		flush();

		fireEvent.click(getByText("Hue"));
		flush();

		expect(document.activeElement).toBe(getByTestId("thumb"));
	});
});
