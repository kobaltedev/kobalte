import type { ValidComponent } from "@solidjs/web";
import { omit, Show } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useColorSwatchPickerItemContext } from "./color-swatch-picker-item-context.tsx";

export interface ColorSwatchPickerItemIndicatorOptions {
	/** Whether to render the indicator when the item is not selected. */
	forceMount?: boolean;
}

export interface ColorSwatchPickerItemIndicatorCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface ColorSwatchPickerItemIndicatorRenderProps
	extends ColorSwatchPickerItemIndicatorCommonProps {
	"aria-hidden": "true";
	"data-selected": string | undefined;
}

export type ColorSwatchPickerItemIndicatorProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorSwatchPickerItemIndicatorOptions &
	Partial<ColorSwatchPickerItemIndicatorCommonProps<ElementOf<T>>>;

/** Marks the selected item. Renders only when the item is selected. */
export function ColorSwatchPickerItemIndicator<
	T extends ValidComponent = "span",
>(props: PolymorphicProps<T, ColorSwatchPickerItemIndicatorProps<T>>) {
	const itemContext = useColorSwatchPickerItemContext();

	const others = omit(
		props as ColorSwatchPickerItemIndicatorProps,
		"forceMount",
	);

	return (
		<Show when={props.forceMount || itemContext.isSelected()}>
			<Polymorphic<ColorSwatchPickerItemIndicatorRenderProps>
				as="span"
				aria-hidden="true"
				data-selected={itemContext.isSelected() ? "" : undefined}
				{...others}
			/>
		</Show>
	);
}
