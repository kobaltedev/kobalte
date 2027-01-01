import { combineStyle } from "@solid-primitives/props";
import {
	COLOR_INTL_TRANSLATIONS,
	type Color,
	parseColor,
} from "@solid-primitives/utils/colors";
import { isDev, type JSX, type ValidComponent } from "@solidjs/web";
import { createEffect, createUniqueId, omit, useContext } from "solid-js";
import { ColorPickerContext } from "../color-picker/color-picker-context.tsx";
import { ColorSwatchPickerItemContext } from "../color-swatch-picker/color-swatch-picker-item-context.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	COLOR_SWATCH_INTL_TRANSLATIONS,
	type ColorSwatchIntlTranslations,
} from "./color-swatch.intl.ts";

let transparentColor: Color | undefined;
function getTransparentColor(): Color {
	return (transparentColor ??= parseColor("#00000000"));
}

export interface ColorSwatchRootOptions {
	/**
	 * The color of the swatch. Inside a `ColorSwatchPicker.Item` it defaults to
	 * the item's color, inside a `ColorPicker` to the picker's color.
	 */
	value?: Color;

	/**
	 * A localized accessible name for the color.
	 * By default, a description is generated from the color value,
	 * but this can be overridden if you have a more specific color
	 * name (e.g. Pantone colors).
	 */
	colorName?: string;

	/** The localized strings of the component. */
	translations?: ColorSwatchIntlTranslations;
}

export interface ColorSwatchRootCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	id: string;
	style?: JSX.CSSProperties | string;
	"aria-label"?: string;
}

export interface ColorSwatchRootRenderProps extends ColorSwatchRootCommonProps {
	role: "img";
}

export type ColorSwatchRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorSwatchRootOptions & Partial<ColorSwatchRootCommonProps<ElementOf<T>>>;

export function ColorSwatchRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorSwatchRootProps<T>>,
) {
	const defaultId = `colorswatch-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{ id: defaultId, translations: COLOR_SWATCH_INTL_TRANSLATIONS },
		props as ColorSwatchRootProps,
	);

	const others = omit(
		mergedProps,
		"style",
		"value",
		"colorName",
		"aria-label",
		"translations",
	);

	const item = useContext(ColorSwatchPickerItemContext);
	const picker = useContext(ColorPickerContext);

	const resolvedValue = () =>
		mergedProps.value ?? item?.color() ?? picker?.value();

	if (isDev) {
		createEffect(
			() => resolvedValue() === undefined,
			(missing) => {
				if (missing) {
					console.warn(
						"[kobalte]: `ColorSwatch` needs a `value` outside a `ColorSwatchPicker.Item` and a `ColorPicker`. It renders transparent.",
					);
				}
			},
		);
	}

	const value = () => resolvedValue() ?? getTransparentColor();

	const ariaLabel = () => {
		const colorName =
			mergedProps.colorName ??
			(value().getChannelValue("alpha") === 0
				? mergedProps.translations.transparent
				: value().getColorName(COLOR_INTL_TRANSLATIONS));

		return [colorName, mergedProps["aria-label"]].filter(Boolean).join(", ");
	};

	return (
		<Polymorphic<ColorSwatchRootRenderProps>
			as="div"
			role="img"
			aria-roledescription={mergedProps.translations.roleDescription}
			aria-label={ariaLabel()}
			style={combineStyle(
				{
					"background-color": value().toString("css"),
					"forced-color-adjust": "none",
				},
				mergedProps.style,
			)}
			{...others}
		/>
	);
}
