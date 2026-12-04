import type { ColorPickerFormat } from "./utils.ts";

export const COLOR_PICKER_INTL_TRANSLATIONS = {
	triggerLabel: (colorName: string) => `Select color, ${colorName}`,
	contentLabel: "Color picker",
	format: "Color format",
	/** Starts with the visible label, so the name contains it (WCAG 2.5.3). */
	formatTrigger: (currentFormatName: string, nextFormatName: string) =>
		`${currentFormatName}, change color format to ${nextFormatName}`,
	eyeDropper: "Pick a color from the screen",
	transparent: "transparent",
	formatNames: {
		hex: "HEX",
		rgb: "RGB",
		hsl: "HSL",
		hsb: "HSB",
	} as Record<ColorPickerFormat, string>,
};

export type ColorPickerIntlTranslations = typeof COLOR_PICKER_INTL_TRANSLATIONS;
