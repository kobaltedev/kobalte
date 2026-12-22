import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit, Show } from "solid-js";

import {
	ButtonRoot,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useColorPickerContext } from "./color-picker-context.tsx";

export interface ColorPickerEyeDropperTriggerOptions {
	/**
	 * Whether to render a disabled button when the browser does not support
	 * the EyeDropper API. By default, nothing renders then.
	 */
	forceMount?: boolean;
}

export interface ColorPickerEyeDropperTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	"aria-label"?: string;
}

export interface ColorPickerEyeDropperTriggerRenderProps
	extends ColorPickerEyeDropperTriggerCommonProps,
		ButtonRootRenderProps {
	disabled: boolean | undefined;
	"data-unsupported": string | undefined;
}

export type ColorPickerEyeDropperTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorPickerEyeDropperTriggerOptions &
	Partial<ColorPickerEyeDropperTriggerCommonProps<ElementOf<T>>>;

/**
 * A button that opens the browser's eye dropper and sets the picked color.
 * Renders nothing where the EyeDropper API is unsupported, unless
 * `forceMount` is set.
 */
export function ColorPickerEyeDropperTrigger<
	T extends ValidComponent = "button",
>(props: PolymorphicProps<T, ColorPickerEyeDropperTriggerProps<T>>) {
	const context = useColorPickerContext();

	const others = omit(
		props as ColorPickerEyeDropperTriggerProps,
		"forceMount",
		"onClick",
		"aria-label",
	);

	return (
		<Show when={context.isEyeDropperSupported() || props.forceMount}>
			<ButtonRoot<
				Component<
					Omit<
						ColorPickerEyeDropperTriggerRenderProps,
						keyof ButtonRootRenderProps
					>
				>
			>
				aria-label={props["aria-label"] ?? context.translations().eyeDropper}
				disabled={
					!context.isEyeDropperSupported() ||
					context.isDisabled() ||
					context.isReadOnly()
				}
				data-unsupported={context.isEyeDropperSupported() ? undefined : ""}
				onClick={composeEventHandlers([
					props.onClick,
					() => {
						void context.openEyeDropper();
					},
				])}
				{...others}
			/>
		</Show>
	);
}
