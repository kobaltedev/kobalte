import { parseColor } from "@solid-primitives/utils/colors";
import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import { ColorSwatch } from "../color-swatch/index.tsx";
import { ColorSwatchPicker } from "./index.tsx";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

describe("ColorSwatchPicker (SSR)", () => {
	it("marks the selected option", () => {
		const html = renderToString(() => (
			<ColorSwatchPicker
				aria-label="Colors"
				defaultValue={parseColor("hsl(0, 100%, 50%)")}
			>
				<ColorSwatchPicker.Item value="#00f">
					<ColorSwatch />
				</ColorSwatchPicker.Item>
				<ColorSwatchPicker.Item value="#f00">
					<ColorSwatch />
					<ColorSwatchPicker.ItemIndicator>✓</ColorSwatchPicker.ItemIndicator>
				</ColorSwatchPicker.Item>
			</ColorSwatchPicker>
		));

		expect(html).toContain('role="listbox"');
		expect(attr(html, "role").filter((r) => r === "option")).toHaveLength(2);
		expect(attr(html, "aria-selected")).toEqual(["false", "true"]);
		expect(html).toContain("✓");
	});
});
