import { installPointerEvent } from "@kobalte/tests";
import { type Color, parseColor } from "@solid-primitives/utils/colors";
import { fireEvent, render } from "@solidjs/testing-library";
import { createRoot, createSignal, flush } from "solid-js";
import { vi } from "vitest";

import { I18nProvider } from "../i18n/i18n-provider.tsx";
import { createColorAreaState } from "./create-color-area-state.ts";
import * as ColorArea from "./index.tsx";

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

function Area(
	props: ColorArea.ColorAreaRootProps & { "data-testid"?: string },
) {
	return (
		<ColorArea.Root data-testid="root" {...props}>
			<ColorArea.Label>Color</ColorArea.Label>
			<ColorArea.Background data-testid="background">
				<ColorArea.Thumb data-testid="thumb">
					<ColorArea.HiddenInputX data-testid="input-x" />
					<ColorArea.HiddenInputY data-testid="input-y" />
				</ColorArea.Thumb>
			</ColorArea.Background>
		</ColorArea.Root>
	);
}

const hsl = (s: string) => parseColor(s);

const inputValue = (el: HTMLElement) => (el as HTMLInputElement).value;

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

describe("ColorArea (characterization)", () => {
	installPointerEvent();
	stubPointerCapture();

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("renders a group with two hidden range inputs", () => {
		const { getByTestId, getByRole } = render(() => <Area />);
		flush();

		expect(getByRole("group")).toBe(getByTestId("root"));

		const x = getByTestId("input-x") as HTMLInputElement;
		const y = getByTestId("input-y") as HTMLInputElement;
		expect(x.type).toBe("range");
		expect(y.type).toBe("range");
		expect(x).toHaveAttribute("aria-roledescription", "2D slider");
		expect(x).toHaveAttribute("tabindex", "-1");
		// Default value is hsl(0, 100%, 50%): x = hue, y = saturation.
		expect(x.value).toBe("0");
		expect(y.value).toBe("100");
		expect(getByTestId("thumb")).toHaveAttribute("tabindex", "0");
	});

	it("uses defaultValue (uncontrolled)", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Area defaultValue={hsl("hsl(120, 40%, 30%)")} onChange={onChange} />
		));
		flush();

		const thumb = getByTestId("thumb");
		fireEvent.keyDown(thumb, { key: "ArrowRight" });
		flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange.mock.calls[0][0].toString("hsl")).toBe("hsl(121 40% 30%)");
		expect((getByTestId("input-x") as HTMLInputElement).value).toBe("121");
	});

	it("does not update when controlled", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Area value={hsl("hsl(120, 40%, 30%)")} onChange={onChange} />
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowUp" });
		flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange.mock.calls[0][0].toString("hsl")).toBe("hsl(120 41% 30%)");
		expect((getByTestId("input-y") as HTMLInputElement).value).toBe("40");
	});

	it("follows a controlled value", () => {
		const [value, setValue] = createSignal<Color>(hsl("hsl(10, 100%, 50%)"));
		const { getByTestId } = render(() => (
			<Area value={value()} onChange={setValue} />
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowLeft" });
		flush();

		expect((getByTestId("input-x") as HTMLInputElement).value).toBe("9");
	});

	it.each([
		["ArrowRight", {}, "x", "31"],
		["ArrowLeft", {}, "x", "29"],
		["ArrowUp", {}, "y", "51"],
		["ArrowDown", {}, "y", "49"],
		["ArrowRight", { shiftKey: true }, "x", "45"],
		["ArrowUp", { shiftKey: true }, "y", "60"],
		["PageUp", {}, "y", "60"],
		["PageDown", {}, "y", "40"],
		["Home", {}, "x", "15"],
		["End", {}, "x", "45"],
	])("%s %o steps the %s channel", (key, mods, axis, expected) => {
		const { getByTestId } = render(() => (
			<Area defaultValue={hsl("hsl(30, 50%, 50%)")} />
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key, ...mods });
		flush();

		expect((getByTestId(`input-${axis}`) as HTMLInputElement).value).toBe(
			expected,
		);
	});

	it("flips horizontal keys in RTL", () => {
		const { getByTestId } = render(() => (
			<I18nProvider locale="ar-AE">
				<Area defaultValue={hsl("hsl(30, 50%, 50%)")} />
			</I18nProvider>
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowRight" });
		flush();
		expect((getByTestId("input-x") as HTMLInputElement).value).toBe("29");

		fireEvent.keyDown(getByTestId("thumb"), { key: "Home" });
		flush();
		expect((getByTestId("input-x") as HTMLInputElement).value).toBe("44");
	});

	it("mirrors the thumb and the pointer in RTL, like the background", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<I18nProvider locale="ar-AE">
				<Area defaultValue={hsl("hsl(90, 50%, 40%)")} onChange={onChange} />
			</I18nProvider>
		));
		flush();
		const background = getByTestId("background");
		const thumb = getByTestId("thumb");
		mockSize(background);

		const expectHue = (hue: string, left: string) => {
			expect(inputValue(getByTestId("input-x"))).toBe(hue);
			expect(thumb.style.left).toBe(left);
		};

		// The hue grows from right to left.
		expect(background.style.background).toContain("to left");
		expectHue("90", "75%");

		fireEvent.pointerDown(background, {
			pointerId: 1,
			clientX: 20,
			clientY: 50,
		});
		flush();
		expectHue("288", "20%");

		fireEvent.pointerMove(background, {
			pointerId: 1,
			clientX: 30,
			clientY: 50,
		});
		flush();
		expectHue("252", "30%");
		fireEvent.pointerUp(background, { pointerId: 1, clientX: 30, clientY: 50 });
		flush();

		fireEvent.pointerDown(thumb, { pointerId: 1, clientX: 30, clientY: 50 });
		fireEvent.pointerMove(thumb, { pointerId: 1, clientX: 50, clientY: 50 });
		flush();
		expectHue("180", "50%");
		fireEvent.pointerUp(thumb, { pointerId: 1, clientX: 50, clientY: 50 });
		flush();
	});

	it("does not fire onChangeEnd for keyboard steps", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => <Area onChangeEnd={onChangeEnd} />);
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowLeft" });
		flush();

		expect(onChangeEnd).not.toHaveBeenCalled();
	});

	it("calls onChange once per drag move and onChangeEnd when the drag ends", () => {
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<Area onChange={onChange} onChangeEnd={onChangeEnd} />
		));
		flush();

		vi.spyOn(
			getByTestId("background"),
			"getBoundingClientRect",
		).mockReturnValue({
			width: 100,
			height: 100,
			top: 0,
			left: 0,
			right: 100,
			bottom: 100,
		} as DOMRect);

		const thumb = getByTestId("thumb");
		fireEvent.pointerDown(thumb, {
			pointerId: 1,
			pointerType: "mouse",
			clientX: 100,
			clientY: 50,
		});
		flush();
		expect(onChange).not.toHaveBeenCalled();

		fireEvent.pointerMove(thumb, {
			pointerId: 1,
			pointerType: "mouse",
			clientX: 110,
			clientY: 50,
		});
		flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange.mock.calls[0][0].toString("hsl")).toBe("hsl(36 100% 50%)");

		fireEvent.pointerUp(thumb, {
			pointerId: 1,
			pointerType: "mouse",
			clientX: 110,
			clientY: 50,
		});
		flush();

		expect(onChangeEnd).toHaveBeenCalledTimes(1);
		expect(onChangeEnd.mock.calls[0][0].toString("hsl")).toBe(
			"hsl(36 100% 50%)",
		);
	});

	it("moves a controlled thumb when dragged", () => {
		const [value, setValue] = createSignal<Color>(hsl("hsl(0, 100%, 50%)"));
		const { getByTestId } = render(() => (
			<Area value={value()} onChange={setValue} />
		));
		flush();

		vi.spyOn(
			getByTestId("background"),
			"getBoundingClientRect",
		).mockReturnValue({
			width: 100,
			height: 100,
			top: 0,
			left: 0,
			right: 100,
			bottom: 100,
		} as DOMRect);

		const thumb = getByTestId("thumb");
		fireEvent.pointerDown(thumb, {
			pointerId: 1,
			pointerType: "mouse",
			clientX: 100,
			clientY: 50,
		});
		flush();
		fireEvent.pointerMove(thumb, {
			pointerId: 1,
			pointerType: "mouse",
			clientX: 110,
			clientY: 50,
		});
		flush();

		expect(value().toString("hsl")).toBe("hsl(36 100% 50%)");
		expect(getByTestId("thumb")).toBe(thumb);
	});

	it("submits the hidden inputs with their names", () => {
		let form!: HTMLFormElement;
		render(() => (
			<form ref={form}>
				<Area
					defaultValue={hsl("hsl(200, 25%, 75%)")}
					xName="hue"
					yName="sat"
				/>
			</form>
		));
		flush();

		const data = new FormData(form);
		expect(data.get("hue")).toBe("200");
		expect(data.get("sat")).toBe("25");
	});

	it("resets to the value it had on mount on form reset", () => {
		let form!: HTMLFormElement;
		const { getByTestId } = render(() => (
			<form ref={form}>
				<Area defaultValue={hsl("hsl(30, 50%, 50%)")} />
			</form>
		));
		flush();

		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowRight" });
		flush();
		expect((getByTestId("input-x") as HTMLInputElement).value).toBe("31");

		form.reset();
		flush();
		expect((getByTestId("input-x") as HTMLInputElement).value).toBe("30");
	});

	it("ignores input and drops the thumb from the tab order when disabled", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => <Area disabled onChange={onChange} />);
		flush();

		const thumb = getByTestId("thumb");
		expect(thumb).not.toHaveAttribute("tabindex");
		expect(getByTestId("root")).toHaveAttribute("data-disabled");
		expect(getByTestId("input-x")).toBeDisabled();

		fireEvent.keyDown(thumb, { key: "ArrowRight" });
		flush();
		expect(onChange).not.toHaveBeenCalled();
	});

	it("marks readOnly in the dataset", () => {
		const { getByTestId } = render(() => <Area readOnly />);
		flush();

		expect(getByTestId("root")).toHaveAttribute("data-readonly");
		expect(getByTestId("input-x")).toHaveAttribute("aria-readonly", "true");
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
			<Area
				readOnly
				defaultValue={hsl("hsl(120, 40%, 30%)")}
				onChange={onChange}
			/>
		));
		flush();

		const thumb = getByTestId("thumb");
		expect(thumb).toHaveAttribute("tabindex", "0");
		fireEvent.keyDown(thumb, { key });
		flush();

		expect(onChange).not.toHaveBeenCalled();
		expect(inputValue(getByTestId("input-x"))).toBe("120");
		expect(inputValue(getByTestId("input-y"))).toBe("40");
	});

	it.each(["background", "thumb"])(
		"ignores dragging the %s when readOnly",
		(part) => {
			const onChange = vi.fn();
			const onChangeEnd = vi.fn();
			const { getByTestId } = render(() => (
				<Area
					readOnly
					defaultValue={hsl("hsl(120, 40%, 30%)")}
					onChange={onChange}
					onChangeEnd={onChangeEnd}
				/>
			));
			flush();
			mockSize(getByTestId("background"));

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
			expect(inputValue(getByTestId("input-x"))).toBe("120");
			expect(inputValue(getByTestId("input-y"))).toBe("40");
		},
	);

	it.each([
		["input-x", "120"],
		["input-y", "40"],
	])("restores the hidden %s when readOnly", (id, value) => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<Area
				readOnly
				defaultValue={hsl("hsl(120, 40%, 30%)")}
				onChange={onChange}
			/>
		));
		flush();

		const input = getByTestId(id) as HTMLInputElement;
		fireEvent.change(input, { target: { value: "60" } });
		flush();

		expect(onChange).not.toHaveBeenCalled();
		expect(input.value).toBe(value);
	});

	it("follows a controlled value and a form reset when readOnly", () => {
		const [value, setValue] = createSignal<Color | undefined>(
			hsl("hsl(120, 40%, 30%)"),
		);
		const [readOnly, setReadOnly] = createSignal(false);
		let form!: HTMLFormElement;
		const controlled = render(() => <Area readOnly value={value()} />);
		flush();
		setValue(hsl("hsl(200, 40%, 30%)"));
		flush();
		expect(inputValue(controlled.getByTestId("input-x"))).toBe("200");
		controlled.unmount();

		const { getByTestId } = render(() => (
			<form ref={form}>
				<Area readOnly={readOnly()} defaultValue={hsl("hsl(120, 40%, 30%)")} />
			</form>
		));
		flush();
		fireEvent.keyDown(getByTestId("thumb"), { key: "ArrowRight" });
		flush();
		expect(inputValue(getByTestId("input-x"))).toBe("121");

		setReadOnly(true);
		flush();
		form.reset();
		flush();
		expect(inputValue(getByTestId("input-x"))).toBe("120");
	});

	it("reports the end of a drag when readOnly turns on during it", () => {
		const [readOnly, setReadOnly] = createSignal(false);
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<Area
				readOnly={readOnly()}
				defaultValue={hsl("hsl(120, 40%, 30%)")}
				onChange={onChange}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();
		const target = getByTestId("background");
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
				<ColorArea.Root validationState="invalid" {...extra}>
					<ColorArea.Label {...extra}>Color</ColorArea.Label>
					<ColorArea.Background {...extra}>
						<ColorArea.Thumb {...extra}>
							<ColorArea.HiddenInputX {...extra} />
							<ColorArea.HiddenInputY {...extra} />
						</ColorArea.Thumb>
					</ColorArea.Background>
					<ColorArea.Description {...extra}>Help</ColorArea.Description>
					<ColorArea.ErrorMessage {...extra}>Error</ColorArea.ErrorMessage>
				</ColorArea.Root>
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

	it("computes getThumbPercent using (value - min) / (max - min) even for non-zero minValue", () => {
		createRoot((dispose) => {
			const base = hsl("hsl(50, 50%, 50%)");
			const colorWithNonZeroMin: Color = Object.create(base, {
				getChannelRange: {
					value: () => ({ minValue: 20, maxValue: 120, step: 1, pageSize: 10 }),
				},
			});

			const state = createColorAreaState({
				value: () => colorWithNonZeroMin,
				defaultValue: () => undefined,
			});

			// (50 - 20) / (120 - 20) = 0.3
			const percent = state.getThumbPercent();
			expect(percent.x).toBeCloseTo(0.3, 6);
			expect(percent.y).toBeCloseTo(0.3, 6);

			dispose();
		});
	});
});
