import { installPointerEvent } from "@kobalte/tests";
import { type Color, parseColor } from "@solid-primitives/utils/colors";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import { ColorArea } from "../color-area/index.tsx";
import { ColorChannelField } from "../color-channel-field/index.tsx";
import { ColorField } from "../color-field/index.tsx";
import { ColorSlider } from "../color-slider/index.tsx";
import { ColorSwatch } from "../color-swatch/index.tsx";
import { ColorSwatchPicker } from "../color-swatch-picker/index.tsx";
import { ColorWheel } from "../color-wheel/index.tsx";
import { InheritedFormStateContext } from "../form-control/inherited-form-state-context.ts";
import {
	ColorPicker,
	type ColorPickerFormat,
	type ColorPickerRootProps,
	useColorPickerContext,
} from "./index.tsx";

const hsb = (s: string) => parseColor(s);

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

function Area(props: { onChange?: (c: Color) => void; value?: Color }) {
	return (
		<ColorArea
			colorSpace="hsb"
			xChannel="saturation"
			yChannel="brightness"
			value={props.value}
			onChange={props.onChange}
		>
			<ColorArea.Background data-testid="area-background">
				<ColorArea.Thumb data-testid="area-thumb">
					<ColorArea.HiddenInputX data-testid="area-x" />
					<ColorArea.HiddenInputY />
				</ColorArea.Thumb>
			</ColorArea.Background>
		</ColorArea>
	);
}

function Slider(props: {
	channel?: "hue" | "alpha";
	onChange?: (c: Color) => void;
	onChangeEnd?: (c: Color) => void;
}) {
	return (
		<ColorSlider
			channel={props.channel ?? "hue"}
			colorSpace="hsb"
			onChange={props.onChange}
			onChangeEnd={props.onChangeEnd}
		>
			<ColorSlider.Track>
				<ColorSlider.Thumb data-testid={`slider-${props.channel ?? "hue"}`}>
					<ColorSlider.Input
						data-testid={`slider-${props.channel ?? "hue"}-input`}
					/>
				</ColorSlider.Thumb>
			</ColorSlider.Track>
		</ColorSlider>
	);
}

function Wheel() {
	return (
		<ColorWheel>
			<ColorWheel.Track>
				<ColorWheel.Thumb data-testid="wheel-thumb">
					<ColorWheel.Input data-testid="wheel-input" />
				</ColorWheel.Thumb>
			</ColorWheel.Track>
		</ColorWheel>
	);
}

function ChannelField(props: {
	channel?: "red" | "hue" | "brightness";
	colorSpace?: "rgb" | "hsl" | "hsb";
}) {
	return (
		<ColorChannelField
			channel={props.channel ?? "red"}
			colorSpace={props.colorSpace ?? "rgb"}
		>
			<ColorChannelField.Input data-testid="channel-input" />
		</ColorChannelField>
	);
}

function HexField(props: { onChange?: (v: string) => void }) {
	return (
		<ColorField onChange={props.onChange}>
			<ColorField.Input data-testid="hex-input" />
		</ColorField>
	);
}

function Inline(props: ColorPickerRootProps & { children?: JSX.Element }) {
	return (
		<ColorPicker data-testid="root" {...props}>
			<ColorPicker.Label>Fill</ColorPicker.Label>
			<ColorPicker.ValueText data-testid="value-text" />
			{props.children}
		</ColorPicker>
	);
}

const valueText = (getByTestId: (id: string) => HTMLElement) =>
	getByTestId("value-text").textContent;

function typeInto(el: HTMLElement, value: string) {
	(el as HTMLInputElement).value = value;
	fireEvent.input(el);
	flush();
}

describe("ColorPicker", () => {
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
		delete (window as any).EyeDropper;
	});

	describe("root", () => {
		it("renders a labelled group with the value as a CSS variable", () => {
			const { getByTestId, getByText } = render(() => (
				<Inline defaultValue={hsb("hsb(120, 100%, 100%)")} />
			));
			flush();

			const root = getByTestId("root");
			expect(root).toHaveAttribute("role", "group");
			expect(root).toHaveAttribute("aria-labelledby", getByText("Fill").id);
			expect(root.style.getPropertyValue("--kb-color-picker-value")).toBe(
				"hsla(120 100% 50% / 1)",
			);
			expect(valueText(getByTestId)).toBe("#00FF00");
		});

		it("defaults to hsb(0, 100%, 100%) shown as hex", () => {
			const { getByTestId } = render(() => <Inline />);
			flush();

			expect(valueText(getByTestId)).toBe("#FF0000");
		});

		it("throws from useColorPickerContext outside a root", () => {
			function Reader() {
				useColorPickerContext();
				return null;
			}
			expect(() => render(() => <Reader />)).toThrow(/ColorPicker/);
		});
	});

	describe("binding", () => {
		it("binds an area: reflects, writes, fires onChange once, no stale write-back", () => {
			const onChange = vi.fn();
			const areaChange = vi.fn();
			const { getByTestId } = render(() => (
				<Inline defaultValue={hsb("hsb(0, 50%, 50%)")} onChange={onChange}>
					<Area onChange={areaChange} />
				</Inline>
			));
			flush();

			expect((getByTestId("area-x") as HTMLInputElement).value).toBe("50");

			vi.spyOn(
				getByTestId("area-background"),
				"getBoundingClientRect",
			).mockReturnValue({
				width: 100,
				height: 100,
				top: 0,
				left: 0,
				right: 100,
				bottom: 100,
			} as DOMRect);

			const thumb = getByTestId("area-thumb");
			fireEvent.pointerDown(thumb, {
				pointerId: 1,
				pointerType: "mouse",
				clientX: 50,
				clientY: 50,
			});
			flush();
			fireEvent.pointerMove(thumb, {
				pointerId: 1,
				pointerType: "mouse",
				clientX: 60,
				clientY: 50,
			});
			flush();

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange.mock.calls[0][0].toString("hsb")).toBe("hsb(0 60% 50%)");
			// The area's own onChange is called once per move, like the picker's.
			expect(areaChange).toHaveBeenCalledTimes(1);
			expect(valueText(getByTestId)).toBe(
				hsb("hsb(0, 60%, 50%)").toString("hex"),
			);
		});

		it("binds a slider, wheel, channel field and hex field to one value", () => {
			const onChange = vi.fn();
			const { getByTestId } = render(() => (
				<Inline defaultValue={hsb("hsb(10, 100%, 100%)")} onChange={onChange}>
					<Slider />
					<Wheel />
					<ChannelField channel="hue" colorSpace="hsb" />
					<HexField />
				</Inline>
			));
			flush();

			expect(onChange).not.toHaveBeenCalled();

			const slider = getByTestId("slider-hue");
			fireEvent.keyDown(slider, { key: "ArrowRight" });
			flush();

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange.mock.calls[0][0].toString("hsb")).toBe(
				"hsb(11 100% 100%)",
			);
			expect((getByTestId("wheel-input") as HTMLInputElement).value).toBe("11");
			expect((getByTestId("channel-input") as HTMLInputElement).value).toBe(
				"11°",
			);
			expect((getByTestId("hex-input") as HTMLInputElement).value).toBe(
				hsb("hsb(11, 100%, 100%)").toString("hex"),
			);

			fireEvent.keyDown(getByTestId("wheel-thumb"), { key: "ArrowRight" });
			flush();
			expect(onChange).toHaveBeenCalledTimes(2);
			expect((getByTestId("slider-hue-input") as HTMLInputElement).value).toBe(
				"12",
			);
		});

		it("leaves a child with its own value independent", () => {
			const onChange = vi.fn();
			const own = vi.fn();
			const { getByTestId } = render(() => (
				<Inline onChange={onChange}>
					<Area value={hsb("hsb(200, 10%, 10%)")} onChange={own} />
				</Inline>
			));
			flush();

			expect((getByTestId("area-x") as HTMLInputElement).value).toBe("10");
			fireEvent.keyDown(getByTestId("area-thumb"), { key: "ArrowRight" });
			flush();

			expect(own).toHaveBeenCalledTimes(1);
			expect(onChange).not.toHaveBeenCalled();
		});

		it("still calls a bound child's own onChange and onChangeEnd", () => {
			const own = vi.fn();
			const ownEnd = vi.fn();
			const { getByTestId } = render(() => (
				<Inline>
					<Slider onChange={own} onChangeEnd={ownEnd} />
				</Inline>
			));
			flush();

			const thumb = getByTestId("slider-hue");
			fireEvent.focus(thumb);
			fireEvent.keyDown(thumb, { key: "ArrowRight" });
			flush();
			fireEvent.blur(thumb);
			flush();

			expect(own).toHaveBeenCalledTimes(1);
			expect(ownEnd).toHaveBeenCalledTimes(1);
		});

		it("keeps the latest of two writes in the same tick", () => {
			const onChange = vi.fn();
			const { getByTestId } = render(() => (
				<Inline defaultValue={hsb("hsb(10, 50%, 50%)")} onChange={onChange}>
					<Area />
					<Slider />
				</Inline>
			));
			flush();

			fireEvent.keyDown(getByTestId("area-thumb"), { key: "ArrowRight" });
			fireEvent.keyDown(getByTestId("slider-hue"), { key: "ArrowRight" });
			flush();

			expect(onChange).toHaveBeenCalledTimes(2);
			expect(valueText(getByTestId)).toBe(
				hsb("hsb(11, 50%, 50%)").toString("hex"),
			);
		});

		it("does not write on mount from fields in another color space", () => {
			const onChange = vi.fn();
			render(() => (
				<Inline defaultValue={hsb("hsb(200, 37%, 61%)")} onChange={onChange}>
					<ChannelField channel="red" colorSpace="rgb" />
					<ChannelField channel="hue" colorSpace="hsb" />
					<HexField />
				</Inline>
			));
			flush();
			flush();

			expect(onChange).not.toHaveBeenCalled();
		});

		it("writes a channel field edit and commits it on focusout", () => {
			const onChange = vi.fn();
			const onChangeEnd = vi.fn();
			const { getByTestId } = render(() => (
				<Inline
					defaultValue={parseColor("#336699")}
					onChange={onChange}
					onChangeEnd={onChangeEnd}
				>
					<ChannelField channel="red" />
				</Inline>
			));
			flush();

			const input = getByTestId("channel-input");
			fireEvent.focusIn(input);
			fireEvent.keyDown(input, { key: "ArrowUp" });
			flush();

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange.mock.calls[0][0].toString("hex")).toBe("#346699");
			expect(onChangeEnd).not.toHaveBeenCalled();

			fireEvent.focusOut(input);
			flush();
			expect(onChangeEnd).toHaveBeenCalledTimes(1);
		});
	});

	describe("hex field draft", () => {
		it("edits a draft and commits on blur, keeping hue, space and alpha", () => {
			const onChange = vi.fn();
			const onChangeEnd = vi.fn();
			const own = vi.fn();
			const { getByTestId } = render(() => (
				<Inline
					defaultValue={hsb("hsba(0, 100%, 100%, 0.5)")}
					onChange={onChange}
					onChangeEnd={onChangeEnd}
				>
					<HexField onChange={own} />
				</Inline>
			));
			flush();

			const input = getByTestId("hex-input");
			typeInto(input, "#00f");
			expect(own).toHaveBeenLastCalledWith("#00f");
			expect(onChange).not.toHaveBeenCalled();

			fireEvent.blur(input);
			flush();

			expect(onChange).toHaveBeenCalledTimes(1);
			const written = onChange.mock.calls[0][0] as Color;
			expect(written.getColorSpace()).toBe("hsb");
			expect(written.getChannelValue("alpha")).toBe(0.5);
			expect(written.toString("hex")).toBe("#0000FF");
			expect(onChangeEnd).toHaveBeenCalledTimes(1);
			expect((input as HTMLInputElement).value).toBe("#0000FF");
		});

		it("commits on Enter", () => {
			const onChangeEnd = vi.fn();
			const { getByTestId } = render(() => (
				<Inline onChangeEnd={onChangeEnd}>
					<HexField />
				</Inline>
			));
			flush();

			const input = getByTestId("hex-input");
			typeInto(input, "#0f0");
			fireEvent.keyDown(input, { key: "Enter" });
			flush();

			expect(onChangeEnd).toHaveBeenCalledTimes(1);
			expect(valueText(getByTestId)).toBe("#00FF00");
		});

		it("reverts invalid input and ignores an unchanged hex", () => {
			const onChange = vi.fn();
			const { getByTestId } = render(() => (
				<Inline defaultValue={hsb("hsb(120, 0%, 50%)")} onChange={onChange}>
					<HexField />
				</Inline>
			));
			flush();

			const input = getByTestId("hex-input") as HTMLInputElement;
			const original = input.value;

			typeInto(input, "#12");
			fireEvent.blur(input);
			flush();
			expect(input.value).toBe(original);

			typeInto(input, original.toLowerCase());
			fireEvent.blur(input);
			flush();
			expect(onChange).not.toHaveBeenCalled();
			expect(input.value).toBe(original);
		});
	});

	describe("onChangeEnd", () => {
		it("fires for bound keyboard steps of an area and a wheel", () => {
			const onChangeEnd = vi.fn();
			const { getByTestId } = render(() => (
				<Inline onChangeEnd={onChangeEnd}>
					<Area />
					<Wheel />
				</Inline>
			));
			flush();

			fireEvent.keyDown(getByTestId("area-thumb"), { key: "ArrowLeft" });
			flush();
			expect(onChangeEnd).toHaveBeenCalledTimes(1);

			fireEvent.keyDown(getByTestId("wheel-thumb"), { key: "ArrowRight" });
			flush();
			expect(onChangeEnd).toHaveBeenCalledTimes(2);
		});

		it("fires at the end of an area drag", () => {
			const onChangeEnd = vi.fn();
			const { getByTestId } = render(() => (
				<Inline onChangeEnd={onChangeEnd}>
					<Area />
				</Inline>
			));
			flush();

			vi.spyOn(
				getByTestId("area-background"),
				"getBoundingClientRect",
			).mockReturnValue({
				width: 100,
				height: 100,
				top: 0,
				left: 0,
				right: 100,
				bottom: 100,
			} as DOMRect);

			const thumb = getByTestId("area-thumb");
			const pointer = { pointerId: 1, pointerType: "mouse", clientY: 0 };
			fireEvent.pointerDown(thumb, { ...pointer, clientX: 100 });
			flush();
			fireEvent.pointerMove(thumb, { ...pointer, clientX: 80 });
			flush();
			expect(onChangeEnd).not.toHaveBeenCalled();

			fireEvent.pointerUp(thumb, { ...pointer, clientX: 80 });
			flush();
			expect(onChangeEnd).toHaveBeenCalledTimes(1);
			expect(onChangeEnd.mock.calls[0][0].toString("hsb")).toBe(
				"hsb(0 80% 100%)",
			);
		});

		it("does not fire when nothing changed", () => {
			const onChangeEnd = vi.fn();
			const { getByTestId } = render(() => (
				<Inline onChangeEnd={onChangeEnd}>
					<Area />
				</Inline>
			));
			flush();

			// Already at maximum saturation.
			fireEvent.keyDown(getByTestId("area-thumb"), { key: "ArrowRight" });
			flush();
			expect(onChangeEnd).not.toHaveBeenCalled();
		});
	});

	describe("controlled", () => {
		it("follows a controlled value", () => {
			const [value, setValue] = createSignal<Color>(hsb("hsb(0, 100%, 100%)"));
			const { getByTestId } = render(() => (
				<Inline value={value()} onChange={setValue}>
					<Slider />
				</Inline>
			));
			flush();

			fireEvent.keyDown(getByTestId("slider-hue"), { key: "End" });
			fireEvent.focus(getByTestId("slider-hue"));
			flush();
			fireEvent.keyDown(getByTestId("slider-hue"), { key: "PageUp" });
			flush();

			expect(value().getChannelValue("hue")).toBeGreaterThan(0);
			expect(valueText(getByTestId)).toBe(value().toString("hex"));
		});

		it("does not change when controlled without a handler", () => {
			const onChange = vi.fn();
			const { getByTestId } = render(() => (
				<Inline value={hsb("hsb(0, 100%, 100%)")} onChange={onChange}>
					<Slider />
				</Inline>
			));
			flush();

			fireEvent.keyDown(getByTestId("slider-hue"), { key: "ArrowRight" });
			flush();

			expect(onChange).toHaveBeenCalledTimes(1);
			expect((getByTestId("slider-hue-input") as HTMLInputElement).value).toBe(
				"0",
			);
		});

		it("supports a controlled format", () => {
			const [format, setFormat] = createSignal<ColorPickerFormat>("rgb");
			const onFormatChange = vi.fn((f: ColorPickerFormat) => {
				setFormat(f);
			});
			const { getByTestId, getByRole } = render(() => (
				<Inline format={format()} onFormatChange={onFormatChange}>
					<ColorPicker.FormatTrigger formats={["hex", "rgb"]} />
				</Inline>
			));
			flush();

			expect(valueText(getByTestId)).toBe("rgb(255, 0, 0)");

			fireEvent.click(getByRole("button"));
			flush();
			expect(onFormatChange).toHaveBeenCalledWith("hex");
			expect(valueText(getByTestId)).toBe("#FF0000");
		});
	});

	describe("format", () => {
		it.each([
			["hex", 1, "#FF0000"],
			["rgb", 1, "rgb(255, 0, 0)"],
			["hsl", 1, "hsl(0 100% 50%)"],
			["hsb", 1, "hsb(0 100% 100%)"],
			["hex", 0.5, "#FF000080"],
			["rgb", 0.5, "rgba(255, 0, 0, 0.5)"],
			["hsl", 0.5, "hsla(0 100% 50% / 0.5)"],
			["hsb", 0.5, "hsba(0 100% 100% 0.5)"],
		] as const)("shows %s with alpha %s as %s", (format, alpha, expected) => {
			const { getByTestId } = render(() => (
				<Inline
					defaultFormat={format}
					defaultValue={hsb("hsb(0, 100%, 100%)").withChannelValue(
						"alpha",
						alpha,
					)}
				/>
			));
			flush();

			expect(valueText(getByTestId)).toBe(expected);
		});

		it("does not convert the stored value", () => {
			const onChange = vi.fn();
			let ctx!: ReturnType<typeof useColorPickerContext>;
			function Probe() {
				ctx = useColorPickerContext();
				return null;
			}
			const { getByRole } = render(() => (
				<Inline defaultValue={hsb("hsb(30, 0%, 50%)")} onChange={onChange}>
					<ColorPicker.FormatSelect />
					<Probe />
				</Inline>
			));
			flush();

			const select = getByRole("combobox") as HTMLSelectElement;
			expect(select).toHaveAccessibleName("Color format");
			expect(select.value).toBe("hex");
			expect([...select.options].map((o) => o.value)).toEqual([
				"hex",
				"rgb",
				"hsl",
				"hsb",
			]);

			select.value = "hsl";
			fireEvent.change(select);
			flush();

			expect(ctx.format()).toBe("hsl");
			expect(ctx.colorSpace()).toBe("hsl");
			expect(ctx.value().getColorSpace()).toBe("hsb");
			expect(ctx.value().getChannelValue("hue")).toBe(30);
			expect(onChange).not.toHaveBeenCalled();
		});

		it("cycles formats with the format trigger and wraps", () => {
			const { getByRole, getByTestId } = render(() => (
				<Inline>
					<ColorPicker.FormatTrigger />
				</Inline>
			));
			flush();

			const button = getByRole("button");
			expect(button).toHaveAttribute("data-format", "hex");
			// The visible label is part of the name (WCAG 2.5.3 Label in Name).
			expect(button).toHaveAccessibleName("HEX, change color format to RGB");
			expect(button).toHaveTextContent("HEX");

			for (const expected of ["rgb", "hsl", "hsb", "hex"]) {
				fireEvent.click(button);
				flush();
				expect(button).toHaveAttribute("data-format", expected);
			}
			expect(valueText(getByTestId)).toBe("#FF0000");
		});
	});

	describe("forms", () => {
		it("submits hex through the hidden input", () => {
			let form!: HTMLFormElement;
			const { getByTestId } = render(() => (
				<form ref={form}>
					<Inline name="color" required defaultFormat="hsl">
						<ColorPicker.HiddenInput data-testid="hidden" />
					</Inline>
				</form>
			));
			flush();

			const hidden = getByTestId("hidden") as HTMLInputElement;
			expect(new FormData(form).get("color")).toBe("#FF0000");
			expect(hidden).toBeRequired();
			expect(hidden).toHaveAttribute("aria-hidden", "true");
			expect(hidden).toHaveAttribute("tabindex", "-1");
			expect(hidden).toHaveAttribute("readonly");
		});

		it("serializes hexa with alpha and honors a format override", () => {
			let form!: HTMLFormElement;
			render(() => (
				<form ref={form}>
					<Inline name="color" defaultValue={parseColor("#ff000080")}>
						<ColorPicker.HiddenInput />
					</Inline>
					<Inline name="rgb" defaultValue={parseColor("#00ff00")}>
						<ColorPicker.HiddenInput format="rgb" />
					</Inline>
				</form>
			));
			flush();

			const data = new FormData(form);
			expect(data.get("color")).toBe("#FF000080");
			expect(data.get("rgb")).toBe("rgb(0, 255, 0)");
		});

		it("does not submit when disabled", () => {
			let form!: HTMLFormElement;
			render(() => (
				<form ref={form}>
					<Inline name="color" disabled>
						<ColorPicker.HiddenInput />
					</Inline>
				</form>
			));
			flush();

			expect(new FormData(form).get("color")).toBeNull();
		});

		it("restores defaultValue on form reset over bound children", () => {
			let form!: HTMLFormElement;
			const { getByTestId } = render(() => (
				<form ref={form}>
					<Inline name="color" defaultValue={hsb("hsb(30, 50%, 50%)")}>
						<Area />
						<Slider />
						<Wheel />
						<ChannelField />
						<HexField />
						<ColorPicker.HiddenInput />
					</Inline>
				</form>
			));
			flush();

			const initial = valueText(getByTestId);
			fireEvent.keyDown(getByTestId("area-thumb"), { key: "ArrowLeft" });
			fireEvent.keyDown(getByTestId("wheel-thumb"), { key: "ArrowRight" });
			flush();
			expect(valueText(getByTestId)).not.toBe(initial);

			form.reset();
			flush();
			flush();

			expect(valueText(getByTestId)).toBe(initial);
			expect((getByTestId("hex-input") as HTMLInputElement).value).toBe(
				initial,
			);
			expect((getByTestId("wheel-input") as HTMLInputElement).value).toBe("30");
		});
	});

	describe("form reset", () => {
		async function reset(form: HTMLFormElement) {
			form.reset();
			flush();
			await Promise.resolve();
			flush();
		}

		it("keeps the hidden input value when the color is unchanged", async () => {
			let form!: HTMLFormElement;
			const { getByTestId } = render(() => (
				<form ref={form}>
					<Inline name="color">
						<ColorPicker.HiddenInput data-testid="hidden" />
					</Inline>
				</form>
			));
			flush();

			expect(new FormData(form).get("color")).toBe("#FF0000");
			await reset(form);

			expect(new FormData(form).get("color")).toBe("#FF0000");
			expect((getByTestId("hidden") as HTMLInputElement).value).toBe("#FF0000");
		});

		it("restores the hidden input after a change", async () => {
			let form!: HTMLFormElement;
			const { getByTestId } = render(() => (
				<form ref={form}>
					<Inline name="color" defaultValue={hsb("hsb(0, 100%, 100%)")}>
						<Area />
						<ColorPicker.HiddenInput />
					</Inline>
				</form>
			));
			flush();

			fireEvent.keyDown(getByTestId("area-thumb"), { key: "ArrowLeft" });
			flush();
			expect(new FormData(form).get("color")).not.toBe("#FF0000");

			await reset(form);
			expect(new FormData(form).get("color")).toBe("#FF0000");
		});

		it("keeps a controlled color in the hidden input", async () => {
			let form!: HTMLFormElement;
			render(() => (
				<form ref={form}>
					<Inline name="color" value={parseColor("#00ff00")}>
						<ColorPicker.HiddenInput />
					</Inline>
				</form>
			));
			flush();

			await reset(form);
			expect(new FormData(form).get("color")).toBe("#00FF00");
		});

		it("resets the format and keeps the format select in sync", async () => {
			let form!: HTMLFormElement;
			const { getByRole, getByTestId } = render(() => (
				<form ref={form}>
					<Inline defaultFormat="hsl">
						<ColorPicker.FormatSelect />
					</Inline>
				</form>
			));
			flush();

			const select = getByRole("combobox") as HTMLSelectElement;
			expect(select.value).toBe("hsl");

			select.value = "rgb";
			fireEvent.change(select);
			flush();
			expect(valueText(getByTestId)).toBe("rgb(255, 0, 0)");

			await reset(form);

			expect(select.value).toBe("hsl");
			expect(valueText(getByTestId)).toBe("hsl(0 100% 50%)");
		});

		it("keeps a controlled format in the format select", async () => {
			let form!: HTMLFormElement;
			const { getByRole, getByTestId } = render(() => (
				<form ref={form}>
					<Inline format="rgb">
						<ColorPicker.FormatSelect />
					</Inline>
				</form>
			));
			flush();

			const select = getByRole("combobox") as HTMLSelectElement;
			expect(select.value).toBe("rgb");

			await reset(form);

			expect(select.value).toBe("rgb");
			expect(valueText(getByTestId)).toBe("rgb(255, 0, 0)");
		});
	});

	describe("disabled and readOnly", () => {
		function Everything(props: {
			disabled?: boolean;
			readOnly?: boolean;
			onChange?: (c: Color) => void;
		}) {
			return (
				<Inline
					disabled={props.disabled}
					readOnly={props.readOnly}
					onChange={props.onChange}
				>
					<ColorPicker.Trigger data-testid="trigger" />
					<Area />
					<Slider />
					<ChannelField />
					<HexField />
					<ColorSwatchPicker aria-label="Swatches" data-testid="swatches">
						<ColorSwatchPicker.Item value="#00ff00" data-testid="swatch" />
					</ColorSwatchPicker>
				</Inline>
			);
		}

		it("disables every bound control", () => {
			const onChange = vi.fn();
			const { getByTestId } = render(() => (
				<Everything disabled onChange={onChange} />
			));
			flush();

			expect(getByTestId("trigger")).toBeDisabled();
			expect(getByTestId("area-x")).toBeDisabled();
			expect(getByTestId("slider-hue-input")).toBeDisabled();
			expect(getByTestId("channel-input")).toBeDisabled();
			expect(getByTestId("hex-input")).toBeDisabled();
			expect(getByTestId("swatches")).toHaveAttribute("aria-disabled", "true");
			expect(getByTestId("swatch")).toHaveAttribute("aria-disabled", "true");

			fireEvent.keyDown(getByTestId("area-thumb"), { key: "ArrowLeft" });
			flush();
			expect(onChange).not.toHaveBeenCalled();
		});

		it("makes every bound control read only and refuses writes", () => {
			const onChange = vi.fn();
			const { getByTestId } = render(() => (
				<Everything readOnly onChange={onChange} />
			));
			flush();

			expect(getByTestId("trigger")).not.toBeDisabled();
			expect(getByTestId("channel-input")).toHaveAttribute("readonly");
			expect(getByTestId("hex-input")).toHaveAttribute("readonly");
			expect(getByTestId("swatches")).toHaveAttribute("aria-readonly", "true");
			expect(getByTestId("root")).toHaveAttribute("data-readonly");

			fireEvent.keyDown(getByTestId("area-thumb"), { key: "ArrowLeft" });
			fireEvent.click(getByTestId("swatch"));
			flush();
			expect(onChange).not.toHaveBeenCalled();
		});

		it("inherits disabled from a grouping component", () => {
			const { getByTestId } = render(() => (
				<InheritedFormStateContext value={{ isDisabled: () => true }}>
					<Inline>
						<ColorPicker.Trigger data-testid="trigger" />
						<Slider />
					</Inline>
				</InheritedFormStateContext>
			));
			flush();

			expect(getByTestId("root")).toHaveAttribute("aria-disabled", "true");
			expect(getByTestId("trigger")).toBeDisabled();
			expect(getByTestId("slider-hue-input")).toBeDisabled();
		});
	});

	describe("popover", () => {
		// The content is portalled to document.body, so query with `screen`.
		beforeEach(() => {
			vi.useFakeTimers();
		});

		afterEach(() => {
			vi.clearAllTimers();
			vi.useRealTimers();
		});

		async function settle() {
			flush();
			await Promise.resolve();
			vi.runAllTimers();
			await Promise.resolve();
			flush();
		}

		function Popup(props: {
			modal?: boolean;
			closeOnSelect?: boolean;
			label?: boolean;
			onChangeEnd?: (c: Color) => void;
		}) {
			return (
				<ColorPicker
					modal={props.modal}
					closeOnSelect={props.closeOnSelect}
					onChangeEnd={props.onChangeEnd}
				>
					{props.label !== false && <ColorPicker.Label>Fill</ColorPicker.Label>}
					<ColorPicker.Trigger data-testid="trigger">
						<ColorPicker.ValueSwatch />
					</ColorPicker.Trigger>
					<ColorPicker.Portal>
						<ColorPicker.Content data-testid="content">
							<ColorSwatchPicker aria-label="Swatches">
								<ColorSwatchPicker.Item value="#00ff00" data-testid="green" />
							</ColorSwatchPicker>
						</ColorPicker.Content>
					</ColorPicker.Portal>
				</ColorPicker>
			);
		}

		it("labels the trigger with the label and the color name", () => {
			render(() => <Popup />);
			flush();

			const trigger = screen.getByTestId("trigger");
			expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).toHaveAttribute(
				"aria-labelledby",
				`${screen.getByText("Fill").id} ${trigger.id}`,
			);
			expect(trigger).toHaveAccessibleName("Fill vibrant Red");
		});

		it("names the trigger without a label", () => {
			render(() => <Popup label={false} />);
			flush();

			expect(screen.getByTestId("trigger")).toHaveAccessibleName(
				"Select color, vibrant Red",
			);
		});

		it("opens a labelled dialog, closes on Escape and refocuses the trigger", async () => {
			render(() => <Popup modal />);
			flush();

			const trigger = screen.getByTestId("trigger");
			fireEvent.click(trigger);
			await settle();

			const content = screen.getByTestId("content");
			expect(content).toHaveAttribute("role", "dialog");
			expect(content).toHaveAttribute(
				"aria-labelledby",
				screen.getByText("Fill").id,
			);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", content.id);

			fireEvent.keyDown(content, { key: "Escape" });
			await settle();

			expect(screen.queryByTestId("content")).toBeNull();
			expect(document.activeElement).toBe(trigger);
		});

		it("moves focus into the content and back to the trigger without modal", async () => {
			render(() => <Popup />);
			flush();

			const trigger = screen.getByTestId("trigger");
			trigger.focus();
			fireEvent.click(trigger);
			await settle();

			const content = screen.getByTestId("content");
			expect(content.contains(document.activeElement)).toBe(true);

			fireEvent.keyDown(document.activeElement!, { key: "Escape" });
			await settle();

			expect(screen.queryByTestId("content")).toBeNull();
			expect(document.activeElement).toBe(trigger);
		});

		it.each([[false], [true]])(
			"closes on Escape from a focused swatch (modal: %s)",
			async (modal) => {
				render(() => <Popup modal={modal} />);
				flush();

				const trigger = screen.getByTestId("trigger");
				fireEvent.click(trigger);
				await settle();

				const swatch = screen.getByTestId("green");
				swatch.focus();
				fireEvent.keyDown(swatch, { key: "Escape" });
				await settle();

				expect(screen.queryByTestId("content")).toBeNull();
				expect(document.activeElement).toBe(trigger);
			},
		);

		it("refocuses the trigger after a closeOnSelect pick without modal", async () => {
			render(() => <Popup closeOnSelect />);
			flush();

			const trigger = screen.getByTestId("trigger");
			fireEvent.click(trigger);
			await settle();

			const swatch = screen.getByTestId("green");
			swatch.focus();
			fireEvent.keyDown(swatch, { key: "Enter" });
			await settle();

			expect(screen.queryByTestId("content")).toBeNull();
			expect(document.activeElement).toBe(trigger);
		});

		it("does not take focus back after an outside click without modal", async () => {
			render(() => (
				<>
					<Popup />
					<button type="button" data-testid="outside">
						Outside
					</button>
				</>
			));
			flush();

			fireEvent.click(screen.getByTestId("trigger"));
			await settle();

			const outside = screen.getByTestId("outside");
			fireEvent.pointerDown(outside);
			outside.focus();
			fireEvent.pointerUp(outside);
			fireEvent.click(outside);
			await settle();

			expect(screen.queryByTestId("content")).toBeNull();
			expect(document.activeElement).toBe(outside);
		});

		it("calls prevented 'onOpenAutoFocus' and 'onCloseAutoFocus' once without modal", async () => {
			const onOpenAutoFocus = vi.fn((e: Event) => e.preventDefault());
			const onCloseAutoFocus = vi.fn((e: Event) => e.preventDefault());

			render(() => (
				<ColorPicker>
					<ColorPicker.Trigger data-testid="trigger">
						<ColorPicker.ValueSwatch />
					</ColorPicker.Trigger>
					<ColorPicker.Portal>
						<ColorPicker.Content
							data-testid="content"
							onOpenAutoFocus={onOpenAutoFocus}
							onCloseAutoFocus={onCloseAutoFocus}
						>
							<ColorSwatchPicker aria-label="Swatches">
								<ColorSwatchPicker.Item value="#00ff00" data-testid="green" />
							</ColorSwatchPicker>
						</ColorPicker.Content>
					</ColorPicker.Portal>
				</ColorPicker>
			));
			flush();

			fireEvent.click(screen.getByTestId("trigger"));
			await settle();

			expect(onOpenAutoFocus).toHaveBeenCalledTimes(1);

			const swatch = screen.getByTestId("green");
			swatch.focus();
			fireEvent.keyDown(swatch, { key: "Escape" });
			await settle();

			expect(screen.queryByTestId("content")).toBeNull();
			expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
		});

		it("falls back to an aria-label on the content without a label", async () => {
			render(() => <Popup label={false} />);
			flush();

			fireEvent.click(screen.getByTestId("trigger"));
			await settle();

			expect(screen.getByTestId("content")).toHaveAttribute(
				"aria-label",
				"Color picker",
			);
		});

		it("closes after a swatch pick with closeOnSelect", async () => {
			const onChangeEnd = vi.fn();
			render(() => <Popup closeOnSelect onChangeEnd={onChangeEnd} />);
			flush();

			fireEvent.click(screen.getByTestId("trigger"));
			await settle();
			fireEvent.click(screen.getByTestId("green"));
			await settle();

			expect(onChangeEnd).toHaveBeenCalledTimes(1);
			expect(onChangeEnd.mock.calls[0][0].toString("hex")).toBe("#00FF00");
			expect(screen.queryByTestId("content")).toBeNull();
			expect(screen.getByTestId("trigger")).toHaveAccessibleName(
				"Fill very light vibrant Green",
			);
		});

		it("stays open after a swatch pick by default", async () => {
			render(() => <Popup />);
			flush();

			fireEvent.click(screen.getByTestId("trigger"));
			await settle();
			fireEvent.click(screen.getByTestId("green"));
			await settle();

			expect(screen.getByTestId("content")).toBeInTheDocument();
		});
	});

	describe("value swatch", () => {
		it("shows the color, opaque without respectAlpha", () => {
			const { getByTestId } = render(() => (
				<Inline defaultValue={hsb("hsba(0, 100%, 100%, 0.5)")}>
					<ColorPicker.ValueSwatch data-testid="alpha" />
					<ColorPicker.ValueSwatch data-testid="opaque" respectAlpha={false} />
					<ColorSwatch data-testid="nested" />
				</Inline>
			));
			flush();

			expect(getByTestId("alpha")).toHaveAttribute("role", "img");
			expect(getByTestId("alpha").style.backgroundColor).toBe(
				"rgba(255, 0, 0, 0.5)",
			);
			expect(getByTestId("opaque").style.backgroundColor).toBe(
				"rgb(255, 0, 0)",
			);
			expect(getByTestId("nested").style.backgroundColor).toBe(
				"rgba(255, 0, 0, 0.5)",
			);
		});
	});

	describe("eye dropper", () => {
		it("renders nothing when unsupported, a disabled button with forceMount", () => {
			const { queryByTestId, getByTestId } = render(() => (
				<Inline>
					<ColorPicker.EyeDropperTrigger data-testid="eye" />
					<ColorPicker.EyeDropperTrigger data-testid="forced" forceMount />
				</Inline>
			));
			flush();

			expect(queryByTestId("eye")).toBeNull();
			expect(getByTestId("forced")).toBeDisabled();
			expect(getByTestId("forced")).toHaveAttribute("data-unsupported");
		});

		it("picks a color, keeping the color space and alpha", async () => {
			const open = vi.fn().mockResolvedValue({ sRGBHex: "#0000ff" });
			(window as any).EyeDropper = class {
				open = open;
			};
			const onChangeEnd = vi.fn();
			const { getByTestId } = render(() => (
				<Inline
					defaultValue={hsb("hsba(0, 100%, 100%, 0.4)")}
					onChangeEnd={onChangeEnd}
				>
					<ColorPicker.EyeDropperTrigger data-testid="eye" />
				</Inline>
			));
			flush();

			const button = getByTestId("eye");
			expect(button).toHaveAccessibleName("Pick a color from the screen");
			expect(button).not.toBeDisabled();

			fireEvent.click(button);
			await vi.waitFor(() => expect(onChangeEnd).toHaveBeenCalledTimes(1));
			flush();

			const picked = onChangeEnd.mock.calls[0][0] as Color;
			expect(picked.getColorSpace()).toBe("hsb");
			expect(picked.getChannelValue("alpha")).toBe(0.4);
			expect(picked.toString("hex")).toBe("#0000FF");
		});

		it("ignores an AbortError", async () => {
			const error = new Error("aborted");
			error.name = "AbortError";
			const open = vi.fn().mockRejectedValue(error);
			(window as any).EyeDropper = class {
				open = open;
			};
			const onChange = vi.fn();
			const { getByTestId } = render(() => (
				<Inline onChange={onChange}>
					<ColorPicker.EyeDropperTrigger data-testid="eye" />
				</Inline>
			));
			flush();

			fireEvent.click(getByTestId("eye"));
			await vi.waitFor(() => expect(open).toHaveBeenCalled());
			await Promise.resolve();
			flush();

			expect(onChange).not.toHaveBeenCalled();
		});
	});

	// ColorArea, ColorSlider, ColorField and ColorChannelField log
	// STRICT_READ_UNTRACKED standalone too (pre-existing), so they are left out.
	it("reports no reactivity diagnostics from its own parts", () => {
		const warn = vi.spyOn(console, "warn");
		const error = vi.spyOn(console, "error");

		const { getByTestId } = render(() => (
			<Inline name="color">
				<ColorPicker.Trigger />
				<ColorPicker.ValueSwatch />
				<ColorPicker.FormatSelect />
				<ColorPicker.FormatTrigger />
				<ColorPicker.EyeDropperTrigger forceMount />
				<ColorPicker.HiddenInput />
				<Wheel />
				<ColorSwatchPicker aria-label="Swatches">
					<ColorSwatchPicker.Item value="#00ff00" data-testid="green">
						<ColorSwatch />
						<ColorSwatchPicker.ItemIndicator />
					</ColorSwatchPicker.Item>
				</ColorSwatchPicker>
			</Inline>
		));
		flush();

		fireEvent.keyDown(getByTestId("wheel-thumb"), { key: "ArrowLeft" });
		flush();
		fireEvent.click(getByTestId("green"));
		flush();

		const messages = [...warn.mock.calls, ...error.mock.calls]
			.flat()
			.map(String)
			.join("\n");
		expect(messages).not.toMatch(
			/STRICT_READ_UNTRACKED|REACTIVE_WRITE_IN_OWNED_SCOPE/,
		);
	});
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<ColorPicker
					defaultOpen
					validationState="invalid"
					name="fill"
					{...extra}
				>
					<ColorPicker.Label {...extra}>Fill</ColorPicker.Label>
					<ColorPicker.Trigger {...extra}>
						<ColorPicker.ValueSwatch {...extra} />
					</ColorPicker.Trigger>
					<ColorPicker.ValueText {...extra} />
					<ColorPicker.HiddenInput {...extra} />
					<ColorPicker.FormatTrigger {...extra} />
					<ColorPicker.FormatSelect {...extra} />
					<ColorPicker.EyeDropperTrigger forceMount {...extra} />
					<ColorPicker.Description {...extra}>Help</ColorPicker.Description>
					<ColorPicker.ErrorMessage {...extra}>Error</ColorPicker.ErrorMessage>
					<ColorPicker.Portal>
						<ColorPicker.Content {...extra}>
							<ColorPicker.Arrow {...extra} />
							<ColorPicker.CloseButton {...extra} />
						</ColorPicker.Content>
					</ColorPicker.Portal>
				</ColorPicker>
			));

			flush();

			// Root, Label, Trigger, ValueSwatch, ValueText, HiddenInput,
			// FormatTrigger, FormatSelect, EyeDropperTrigger, Description,
			// ErrorMessage inline; Content, Arrow, CloseButton portalled.
			expect(container.querySelectorAll("[data-extra]")).toHaveLength(11);
			expect(document.querySelectorAll("[data-extra]")).toHaveLength(14);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
