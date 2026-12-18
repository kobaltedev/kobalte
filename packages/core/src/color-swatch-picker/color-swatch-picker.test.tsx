import { captureReruns } from "@kobalte/tests";
import { type Color, parseColor } from "@solid-primitives/utils/colors";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, For, flush } from "solid-js";
import { vi } from "vitest";

import { ColorPicker } from "../color-picker/index.tsx";
import { ColorSlider } from "../color-slider/index.tsx";
import { ColorSwatch } from "../color-swatch/index.tsx";
import { InheritedFormStateContext } from "../form-control/inherited-form-state-context.ts";
import { I18nProvider } from "../i18n/i18n-provider.tsx";
import {
	ColorSwatchPicker,
	type ColorSwatchPickerRootProps,
} from "./index.tsx";

const COLORS = [
	"#ff0000",
	"#00ff00",
	"#0000ff",
	"#ffff00",
	"#00ffff",
	"#ff00ff",
	"#000000",
	"#ffffff",
];

// Lays the items out in rows of three, 20px apart.
function mockGrid(items: HTMLElement[]) {
	items.forEach((item, index) => {
		const row = Math.floor(index / 3);
		const column = index % 3;
		vi.spyOn(item, "getBoundingClientRect").mockReturnValue({
			top: row * 20,
			bottom: row * 20 + 16,
			left: column * 20,
			right: column * 20 + 16,
			width: 16,
			height: 16,
			x: column * 20,
			y: row * 20,
		} as DOMRect);
	});
}

function Swatches(
	props: ColorSwatchPickerRootProps & {
		colors?: string[];
		disabledIndex?: number;
	},
) {
	return (
		<ColorSwatchPicker aria-label="Colors" data-testid="root" {...props}>
			<For each={props.colors ?? COLORS}>
				{(color, index) => (
					<ColorSwatchPicker.Item
						value={color}
						disabled={index() === props.disabledIndex}
						data-testid={`item-${index()}`}
					>
						<ColorSwatch data-testid={`swatch-${index()}`} />
						<ColorSwatchPicker.ItemIndicator data-testid={`check-${index()}`} />
					</ColorSwatchPicker.Item>
				)}
			</For>
		</ColorSwatchPicker>
	);
}

describe("ColorSwatchPicker", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	function setup(props: Parameters<typeof Swatches>[0] = {}) {
		const result = render(() => <Swatches {...props} />);
		flush();
		const items = result.getAllByRole("option");
		mockGrid(items);
		return { ...result, items };
	}

	function focusList(root: HTMLElement) {
		fireEvent.focusIn(root);
		flush();
	}

	function press(key: string) {
		fireEvent.keyDown(document.activeElement!, { key });
		flush();
	}

	describe("structure", () => {
		it("renders a listbox of options with color names", () => {
			const { getByRole, items } = setup({
				defaultValue: parseColor("#0000ff"),
			});

			const root = getByRole("listbox");
			expect(root).toHaveAccessibleName("Colors");
			expect(root).toHaveAttribute("data-layout", "grid");
			expect(root).not.toHaveAttribute("aria-orientation");
			expect(items).toHaveLength(8);
			expect(items[0]).toHaveAttribute("aria-label", "vibrant Red");
			expect(items[0]).toHaveAttribute("aria-selected", "false");
			expect(items[2]).toHaveAttribute("aria-selected", "true");
			expect(items[2]).toHaveAttribute("data-selected");
			expect(
				items[0].style.getPropertyValue("--kb-color-swatch-picker-item-color"),
			).toBe("rgb(255, 0, 0)");
		});

		it("names a transparent item and prefers colorName", () => {
			const { getAllByRole } = render(() => (
				<ColorSwatchPicker aria-label="Colors">
					<ColorSwatchPicker.Item value="#ff000000" />
					<ColorSwatchPicker.Item value="#ff0000" colorName="Fire" />
				</ColorSwatchPicker>
			));
			flush();

			const items = getAllByRole("option");
			expect(items[0]).toHaveAttribute("aria-label", "transparent");
			expect(items[1]).toHaveAttribute("aria-label", "Fire");
		});

		it("gives a nested ColorSwatch the item's color", () => {
			const { getByTestId } = setup();

			expect(getByTestId("swatch-1")).toHaveAttribute(
				"aria-label",
				"very light vibrant Green",
			);
		});

		it("renders the indicator only for the selected item", () => {
			const { queryByTestId } = setup({ defaultValue: parseColor("#00ff00") });

			expect(queryByTestId("check-0")).toBeNull();
			expect(queryByTestId("check-1")).toBeInTheDocument();
		});

		it("enters the list at the selected item, or the first enabled one", () => {
			const { getByRole, items } = setup({
				defaultValue: parseColor("#00ffff"),
			});

			const root = getByRole("listbox");
			expect(root).toHaveAttribute("tabindex", "0");
			focusList(root);
			flush();

			expect(document.activeElement).toBe(items[4]);
			expect(items[4]).toHaveAttribute("tabindex", "0");
			expect(items[0]).toHaveAttribute("tabindex", "-1");
			expect(root).toHaveAttribute("tabindex", "-1");
		});

		it("enters at the first enabled item without a selection", () => {
			const { getByRole, items } = setup({ disabledIndex: 0 });

			focusList(getByRole("listbox"));
			flush();

			expect(document.activeElement).toBe(items[1]);
		});
	});

	describe("grid navigation", () => {
		it("moves left and right through the DOM order across rows, without wrapping", () => {
			const { getByRole, items } = setup();
			focusList(getByRole("listbox"));

			press("ArrowRight");
			expect(document.activeElement).toBe(items[1]);
			press("ArrowRight");
			press("ArrowRight");
			expect(document.activeElement).toBe(items[3]);
			press("ArrowLeft");
			expect(document.activeElement).toBe(items[2]);

			press("End");
			expect(document.activeElement).toBe(items[7]);
			press("ArrowRight");
			expect(document.activeElement).toBe(items[7]);

			press("Home");
			expect(document.activeElement).toBe(items[0]);
			press("ArrowLeft");
			expect(document.activeElement).toBe(items[0]);
		});

		it("moves up and down to the closest item in the next row", () => {
			const { getByRole, items } = setup();
			focusList(getByRole("listbox"));

			press("ArrowRight");
			press("ArrowDown");
			expect(document.activeElement).toBe(items[4]);
			press("ArrowDown");
			expect(document.activeElement).toBe(items[7]);
			press("ArrowDown");
			expect(document.activeElement).toBe(items[7]);
			press("ArrowUp");
			expect(document.activeElement).toBe(items[4]);
			press("ArrowUp");
			press("ArrowUp");
			expect(document.activeElement).toBe(items[1]);
		});

		it("picks the closest item when the last row is short", () => {
			const { getByRole, items } = setup();
			focusList(getByRole("listbox"));

			press("ArrowRight");
			press("ArrowRight");
			press("ArrowDown");
			expect(document.activeElement).toBe(items[5]);
			press("ArrowDown");
			// Row 3 holds items 6 and 7; 7 is the closest to column 2.
			expect(document.activeElement).toBe(items[7]);
		});

		it("flips left and right in RTL", () => {
			const result = render(() => (
				<I18nProvider locale="ar-AE">
					<Swatches />
				</I18nProvider>
			));
			flush();
			const items = result.getAllByRole("option");
			focusList(result.getByRole("listbox"));

			press("ArrowLeft");
			expect(document.activeElement).toBe(items[1]);
			press("ArrowRight");
			expect(document.activeElement).toBe(items[0]);
		});

		it("skips disabled items", () => {
			const { getByRole, items } = setup({ disabledIndex: 1 });
			focusList(getByRole("listbox"));

			expect(items[1]).toHaveAttribute("aria-disabled", "true");
			press("ArrowRight");
			expect(document.activeElement).toBe(items[2]);
		});
	});

	describe("stack layout", () => {
		it("moves with up and down only", () => {
			const { getByRole, items } = setup({ layout: "stack" });
			const root = getByRole("listbox");
			expect(root).toHaveAttribute("aria-orientation", "vertical");
			expect(root).toHaveAttribute("data-layout", "stack");
			focusList(root);

			press("ArrowDown");
			expect(document.activeElement).toBe(items[1]);
			press("ArrowRight");
			expect(document.activeElement).toBe(items[1]);
			press("ArrowUp");
			expect(document.activeElement).toBe(items[0]);
		});
	});

	describe("selection", () => {
		it("selects with Enter, Space and click, not with focus", () => {
			const onChange = vi.fn();
			const { getByRole, items } = setup({ onChange });
			focusList(getByRole("listbox"));

			press("ArrowRight");
			expect(onChange).not.toHaveBeenCalled();

			press("Enter");
			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange.mock.calls[0][0].toString("hex")).toBe("#00FF00");
			expect(items[1]).toHaveAttribute("aria-selected", "true");

			press("ArrowRight");
			press(" ");
			expect(onChange).toHaveBeenCalledTimes(2);
			expect(items[2]).toHaveAttribute("aria-selected", "true");

			fireEvent.click(items[3]);
			flush();
			expect(onChange).toHaveBeenCalledTimes(3);
			expect(items[3]).toHaveAttribute("aria-selected", "true");
			expect(items[2]).toHaveAttribute("aria-selected", "false");
		});

		it("does not deselect when the selected item is pressed again", () => {
			const onChange = vi.fn();
			const { items } = setup({
				defaultValue: parseColor("#ff0000"),
				onChange,
			});

			fireEvent.click(items[0]);
			flush();
			expect(onChange).not.toHaveBeenCalled();
			expect(items[0]).toHaveAttribute("aria-selected", "true");
		});

		it("matches the value across color spaces", () => {
			const { items } = setup({ value: parseColor("hsl(0, 100%, 50%)") });

			expect(items[0]).toHaveAttribute("aria-selected", "true");
		});

		it("passes the item's own color to onChange", () => {
			const onChange = vi.fn();
			const { items } = setup({ colors: ["hsl(120, 100%, 50%)"], onChange });

			fireEvent.click(items[0]);
			flush();
			expect(onChange.mock.calls[0][0].getColorSpace()).toBe("hsl");
		});

		it("follows a controlled value", () => {
			const [value, setValue] = createSignal<Color>(parseColor("#ff0000"));
			const { getAllByRole } = render(() => (
				<Swatches value={value()} onChange={setValue} />
			));
			flush();
			const items = getAllByRole("option");
			expect(items[0]).toHaveAttribute("aria-selected", "true");

			fireEvent.click(items[2]);
			flush();
			expect(value().toString("hex")).toBe("#0000FF");
			expect(items[2]).toHaveAttribute("aria-selected", "true");
		});

		it("does not change when controlled without a handler update", () => {
			const onChange = vi.fn();
			const { items } = setup({ value: parseColor("#ff0000"), onChange });

			fireEvent.click(items[1]);
			flush();
			expect(onChange).toHaveBeenCalledTimes(1);
			expect(items[0]).toHaveAttribute("aria-selected", "true");
		});

		it("warns about duplicate colors", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			render(() => <Swatches colors={["#ff0000", "hsl(0, 100%, 50%)"]} />);
			flush();
			flush();

			expect(warn.mock.calls.flat().join(" ")).toMatch(/must be unique/);
		});
	});

	describe("disabled and readOnly", () => {
		it("disables every item", () => {
			const onChange = vi.fn();
			const { getByRole, items } = setup({ disabled: true, onChange });

			const root = getByRole("listbox");
			expect(root).toHaveAttribute("aria-disabled", "true");
			expect(root).not.toHaveAttribute("tabindex");
			expect(items[0]).toHaveAttribute("aria-disabled", "true");

			fireEvent.click(items[0]);
			flush();
			expect(onChange).not.toHaveBeenCalled();
		});

		it("lets a read-only list be navigated but not changed", () => {
			const onChange = vi.fn();
			const { getByRole, items } = setup({ readOnly: true, onChange });

			const root = getByRole("listbox");
			expect(root).toHaveAttribute("aria-readonly", "true");
			focusList(root);
			press("ArrowRight");
			expect(document.activeElement).toBe(items[1]);
			press("Enter");
			fireEvent.click(items[2]);
			flush();
			expect(onChange).not.toHaveBeenCalled();
			expect(items[1]).toHaveAttribute("aria-selected", "false");
		});

		it("inherits disabled from a grouping component", () => {
			const { getByRole } = render(() => (
				<InheritedFormStateContext value={{ isDisabled: () => true }}>
					<Swatches />
				</InheritedFormStateContext>
			));
			flush();

			expect(getByRole("listbox")).toHaveAttribute("aria-disabled", "true");
		});
	});

	describe("inside a ColorPicker", () => {
		it("selects the picker's color and commits a pick", () => {
			const onChange = vi.fn();
			const onChangeEnd = vi.fn();
			const own = vi.fn();
			const { getAllByRole, getByTestId } = render(() => (
				<ColorPicker
					defaultValue={parseColor("hsl(240, 100%, 50%)")}
					onChange={onChange}
					onChangeEnd={onChangeEnd}
				>
					<ColorPicker.ValueText data-testid="text" />
					<Swatches onChange={own} />
				</ColorPicker>
			));
			flush();

			const items = getAllByRole("option");
			expect(items[2]).toHaveAttribute("aria-selected", "true");

			fireEvent.click(items[1]);
			flush();

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChangeEnd).toHaveBeenCalledTimes(1);
			expect(own).toHaveBeenCalledTimes(1);
			expect(getByTestId("text")).toHaveTextContent("#00FF00");
			expect(items[1]).toHaveAttribute("aria-selected", "true");
		});

		it("writes a pick in the picker's color space, keeping the swatch's alpha", () => {
			const onChange = vi.fn();
			const { getAllByRole, getByTestId } = render(() => (
				<ColorPicker onChange={onChange}>
					<ColorPicker.ValueText data-testid="text" />
					<ColorSlider channel="hue">
						<ColorSlider.Track>
							<ColorSlider.Thumb>
								<ColorSlider.Input data-testid="hue" />
							</ColorSlider.Thumb>
						</ColorSlider.Track>
					</ColorSlider>
					<Swatches colors={["#00ff00", "#0000ff80"]} />
				</ColorPicker>
			));
			flush();

			const items = getAllByRole("option");
			fireEvent.click(items[0]);
			flush();

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange.mock.calls[0][0].getColorSpace()).toBe("hsb");
			expect(getByTestId("text")).toHaveTextContent("#00FF00");
			expect((getByTestId("hue") as HTMLInputElement).value).toBe("120");
			expect(items[0]).toHaveAttribute("aria-selected", "true");

			fireEvent.click(items[1]);
			flush();

			const picked = onChange.mock.calls[1][0] as Color;
			expect(picked.getColorSpace()).toBe("hsb");
			expect(picked.getChannelValue("alpha")).toBeCloseTo(0.5, 2);
			expect(items[1]).toHaveAttribute("aria-selected", "true");
		});

		it("does not swallow Escape, so an enclosing popover can close", () => {
			const { getAllByRole } = render(() => (
				<ColorPicker>
					<Swatches />
				</ColorPicker>
			));
			flush();

			const item = getAllByRole("option")[0];
			item.focus();
			// fireEvent returns false when the event was default-prevented.
			expect(fireEvent.keyDown(item, { key: "Escape" })).toBe(true);
		});

		it("is disabled by a disabled picker", () => {
			const { getByRole } = render(() => (
				<ColorPicker disabled>
					<Swatches />
				</ColorPicker>
			));
			flush();

			expect(getByRole("listbox")).toHaveAttribute("aria-disabled", "true");
		});
	});
	it("only reruns the items whose highlight changes on a focus move", () => {
		const { getByRole, items } = setup();
		focusList(getByRole("listbox"));

		expect(document.activeElement).toBe(items[0]);

		// The effects applying each part's props to its element.
		const reruns = captureReruns({ nodeName: /\.spread$/ });

		try {
			// Across the whole grid and back.
			const moves = [
				...items.slice(1).map((_, index) => ["ArrowRight", index + 1] as const),
				...items
					.slice(0, -1)
					.map((_, index) => ["ArrowLeft", items.length - 2 - index] as const),
			];

			for (const [key, index] of moves) {
				reruns.clear();

				press(key);

				expect(document.activeElement).toBe(items[index]);

				for (const item of items) {
					expect(item.getAttribute("data-highlighted")).toBe(
						item === items[index] ? "" : null,
					);
				}

				// Only the item losing and the item gaining the highlight.
				expect(reruns.nodes()).toHaveLength(2);
			}
		} finally {
			reruns.stop();
		}
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<ColorSwatchPicker
					aria-label="Colors"
					defaultValue={parseColor("#00ff00")}
					{...extra}
				>
					<For each={COLORS}>
						{(color) => (
							<ColorSwatchPicker.Item value={color} {...extra}>
								<ColorSwatchPicker.ItemIndicator forceMount {...extra} />
							</ColorSwatchPicker.Item>
						)}
					</For>
				</ColorSwatchPicker>
			));

			flush();

			// Root + an Item and an ItemIndicator per color.
			expect(container.querySelectorAll("[data-extra]")).toHaveLength(
				1 + COLORS.length * 2,
			);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
