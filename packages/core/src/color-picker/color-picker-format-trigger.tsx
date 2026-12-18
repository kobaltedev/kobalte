import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import {
	ButtonRoot,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useColorPickerContext } from "./color-picker-context.tsx";
import { COLOR_PICKER_FORMATS, type ColorPickerFormat } from "./utils.ts";

export interface ColorPickerFormatTriggerOptions {
	/**
	 * The formats to cycle through.
	 * @default ["hex", "rgb", "hsl", "hsb"]
	 */
	formats?: ColorPickerFormat[];
}

export interface ColorPickerFormatTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	"aria-label"?: string;
	children?: JSX.Element;
}

export interface ColorPickerFormatTriggerRenderProps
	extends ColorPickerFormatTriggerCommonProps,
		ButtonRootRenderProps {
	"data-format": ColorPickerFormat;
	disabled: boolean | undefined;
}

export type ColorPickerFormatTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorPickerFormatTriggerOptions &
	Partial<ColorPickerFormatTriggerCommonProps<ElementOf<T>>>;

/**
 * A button that moves to the next display format. Shows the current format
 * when it has no children.
 */
export function ColorPickerFormatTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, ColorPickerFormatTriggerProps<T>>,
) {
	const context = useColorPickerContext();

	const others = omit(
		props as ColorPickerFormatTriggerProps,
		"formats",
		"onClick",
		"aria-label",
		"children",
	);

	const nextFormat = () => {
		const formats = props.formats ?? COLOR_PICKER_FORMATS;
		const index = formats.indexOf(context.format());
		return formats[(index + 1) % formats.length];
	};

	const formatName = (format: ColorPickerFormat) =>
		context.translations().formatNames[format] ?? format;

	return (
		<ButtonRoot<
			Component<
				Omit<ColorPickerFormatTriggerRenderProps, keyof ButtonRootRenderProps>
			>
		>
			aria-label={
				props["aria-label"] ??
				context
					.translations()
					.formatTrigger(formatName(context.format()), formatName(nextFormat()))
			}
			data-format={context.format()}
			disabled={context.isDisabled()}
			onClick={composeEventHandlers([
				props.onClick,
				() => context.setFormat(nextFormat()),
			])}
			{...others}
		>
			{props.children ?? formatName(context.format())}
		</ButtonRoot>
	);
}
