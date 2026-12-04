import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import * as TextField from "../text-field/index.tsx";
import { useColorFieldContext } from "./color-field-context.tsx";

export interface ColorFieldInputOptions
	extends TextField.TextFieldInputOptions {}

export interface ColorFieldInputCommonProps<
	T extends HTMLElement = HTMLInputElement,
> {
	onBlur: JSX.EventHandlerUnion<T, FocusEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
}

export interface ColorFieldInputRenderProps
	extends ColorFieldInputCommonProps,
		TextField.TextFieldInputRenderProps {
	autocomplete: "off";
	autocorrect: "off";
	spellcheck: "false";
}

export type ColorFieldInputProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorFieldInputOptions & Partial<ColorFieldInputCommonProps<ElementOf<T>>>;

export function ColorFieldInput<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, ColorFieldInputProps<T>>,
) {
	const context = useColorFieldContext();

	const others = omit(props, "onBlur", "onKeyDown");

	return (
		<TextField.Input<
			Component<
				Omit<
					ColorFieldInputRenderProps,
					keyof TextField.TextFieldInputRenderProps
				>
			>
		>
			autocomplete="off"
			autocorrect="off"
			spellcheck="false"
			onBlur={composeEventHandlers([props.onBlur, context.onBlur] as any)}
			onKeyDown={composeEventHandlers([
				props.onKeyDown,
				context.onKeyDown,
			] as any)}
			{...others}
		/>
	);
}
