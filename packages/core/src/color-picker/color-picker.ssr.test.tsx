import { parseColor } from "@solid-primitives/utils/colors";
import { renderToString } from "@solidjs/web";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ColorArea } from "../color-area/index.tsx";
import { ColorSlider } from "../color-slider/index.tsx";
import { ColorPicker } from "./index.tsx";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

describe("ColorPicker (SSR)", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("renders a labelled trigger, the value and a hidden input", () => {
		const html = renderToString(() => (
			<ColorPicker
				name="fill"
				required
				defaultValue={parseColor("hsb(0, 100%, 100%)")}
			>
				<ColorPicker.Label>Fill</ColorPicker.Label>
				<ColorPicker.Trigger>
					<ColorPicker.ValueSwatch />
				</ColorPicker.Trigger>
				<ColorPicker.ValueText />
				<ColorPicker.EyeDropperTrigger>Pick</ColorPicker.EyeDropperTrigger>
				<ColorPicker.HiddenInput />
			</ColorPicker>
		));

		expect(html).toContain('role="group"');

		const ids = attr(html, "id");
		const labelId = ids.find((id) => id.endsWith("-label"));
		const triggerId = ids.find((id) => id.endsWith("-trigger"));

		expect(labelId).toBeDefined();
		expect(triggerId).toBeDefined();
		expect(attr(html, "aria-labelledby")).toContain(`${labelId} ${triggerId}`);
		expect(attr(html, "aria-haspopup")).toContain("dialog");
		expect(attr(html, "aria-expanded")).toContain("false");

		expect(html).toContain("#FF0000");
		expect(attr(html, "name")).toEqual(["fill"]);
		expect(attr(html, "value")).toEqual(["#FF0000"]);
		expect(html).toMatch(/<input[^>]*\brequired\b/);

		// The eye dropper is feature-detected after hydration.
		expect(html).not.toContain("Pick");
		expect(attr(html, "aria-label")).not.toContain(
			"Pick a color from the screen",
		);
	});

	it("renders an inline picker whose controls show the picker value", () => {
		const html = renderToString(() => (
			<ColorPicker defaultValue={parseColor("hsb(120, 50%, 50%)")}>
				<ColorArea>
					<ColorArea.Background>
						<ColorArea.Thumb>
							<ColorArea.HiddenInputX />
							<ColorArea.HiddenInputY />
						</ColorArea.Thumb>
					</ColorArea.Background>
				</ColorArea>
				<ColorSlider channel="hue">
					<ColorSlider.Track>
						<ColorSlider.Thumb>
							<ColorSlider.Input />
						</ColorSlider.Thumb>
					</ColorSlider.Track>
				</ColorSlider>
			</ColorPicker>
		));

		expect(attr(html, "value")).toEqual(expect.arrayContaining(["50", "120"]));
	});

	it("does not warn while rendering on the server", () => {
		const warn = vi.spyOn(console, "warn");
		const error = vi.spyOn(console, "error");

		renderToString(() => (
			<ColorPicker>
				<ColorPicker.Label>Fill</ColorPicker.Label>
				<ColorPicker.Trigger>
					<ColorPicker.ValueSwatch />
				</ColorPicker.Trigger>
				<ColorPicker.FormatSelect />
				<ColorPicker.FormatTrigger />
				<ColorPicker.HiddenInput />
			</ColorPicker>
		));

		expect(warn).not.toHaveBeenCalled();
		expect(error).not.toHaveBeenCalled();
	});
});
