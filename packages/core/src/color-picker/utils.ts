import type {
	Color,
	ColorFormat,
	ColorSpace,
} from "@solid-primitives/utils/colors";

/** The display formats a `ColorPicker` can switch between. */
export type ColorPickerFormat = "hex" | "rgb" | "hsl" | "hsb";

export const COLOR_PICKER_FORMATS: ColorPickerFormat[] = [
	"hex",
	"rgb",
	"hsl",
	"hsb",
];

/**
 * Whether two colors are in the same color space and every channel, alpha
 * included, is exactly equal. Used to skip writes that change nothing.
 */
export function isSameColor(a: Color, b: Color): boolean {
	if (a === b) {
		return true;
	}

	if (a.getColorSpace() !== b.getColorSpace()) {
		return false;
	}

	return (
		a
			.getColorChannels()
			.every(
				(channel) => a.getChannelValue(channel) === b.getChannelValue(channel),
			) && a.getChannelValue("alpha") === b.getChannelValue("alpha")
	);
}

/**
 * Whether two colors render the same, whatever their color space
 * (`hsl(0, 100%, 50%)` equals `#f00`).
 */
export function isColorEqual(a: Color, b: Color): boolean {
	return colorKey(a) === colorKey(b);
}

/** A string that identifies a color independently of its color space. */
export function colorKey(color: Color): string {
	return color.toString("hexa");
}

/** The color space a display format edits in. */
export function getFormatColorSpace(format: ColorPickerFormat): ColorSpace {
	return format === "hex" ? "rgb" : format;
}

/**
 * The `Color.toString` format for a display format, with alpha added when the
 * color is not opaque.
 */
export function getFormatString(
	format: ColorPickerFormat,
	alpha: number,
): ColorFormat {
	if (alpha >= 1) {
		return format;
	}

	return `${format}a` as ColorFormat;
}
