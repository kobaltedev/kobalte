import { parseColor } from "@solid-primitives/utils/colors";
import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";

import { ColorSwatch } from "./index.tsx";

describe("ColorSwatch (characterization)", () => {
	it("renders an image with the color name", () => {
		const { getByRole } = render(() => (
			<ColorSwatch value={parseColor("#ff0000")} />
		));
		flush();

		const swatch = getByRole("img");
		expect(swatch).toHaveAttribute("aria-roledescription", "Color Swatch");
		expect(swatch).toHaveAttribute("aria-label", "vibrant Red");
		expect(swatch.style.backgroundColor).toBe("rgb(255, 0, 0)");
		expect(swatch.id).toMatch(/^colorswatch-/);
	});

	it("labels a transparent color as transparent", () => {
		const { getByRole } = render(() => (
			<ColorSwatch value={parseColor("#ff000000")} />
		));
		flush();

		expect(getByRole("img")).toHaveAttribute("aria-label", "transparent");
	});

	it("prefers colorName and appends a user aria-label", () => {
		const { getByRole } = render(() => (
			<ColorSwatch
				value={parseColor("#ff0000")}
				colorName="Fire"
				aria-label="Primary"
			/>
		));
		flush();

		expect(getByRole("img")).toHaveAttribute("aria-label", "Fire, Primary");
	});

	it("merges the user style", () => {
		const { getByRole } = render(() => (
			<ColorSwatch value={parseColor("#00ff00")} style={{ width: "10px" }} />
		));
		flush();

		const swatch = getByRole("img");
		expect(swatch.style.width).toBe("10px");
		expect(swatch.style.backgroundColor).toBe("rgb(0, 255, 0)");
	});
});
