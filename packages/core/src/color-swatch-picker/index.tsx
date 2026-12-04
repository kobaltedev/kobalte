import {
	type ColorSwatchPickerItemCommonProps,
	type ColorSwatchPickerItemOptions,
	type ColorSwatchPickerItemProps,
	type ColorSwatchPickerItemRenderProps,
	ColorSwatchPickerItem as Item,
} from "./color-swatch-picker-item.tsx";
import {
	type ColorSwatchPickerItemIndicatorCommonProps,
	type ColorSwatchPickerItemIndicatorOptions,
	type ColorSwatchPickerItemIndicatorProps,
	type ColorSwatchPickerItemIndicatorRenderProps,
	ColorSwatchPickerItemIndicator as ItemIndicator,
} from "./color-swatch-picker-item-indicator.tsx";
import {
	type ColorSwatchPickerRootCommonProps,
	type ColorSwatchPickerRootOptions,
	type ColorSwatchPickerRootProps,
	type ColorSwatchPickerRootRenderProps,
	ColorSwatchPickerRoot as Root,
} from "./color-swatch-picker-root.tsx";
import type { ColorSwatchPickerLayout } from "./grid-keyboard-delegate.ts";

export type {
	ColorSwatchPickerItemCommonProps,
	ColorSwatchPickerItemIndicatorCommonProps,
	ColorSwatchPickerItemIndicatorOptions,
	ColorSwatchPickerItemIndicatorProps,
	ColorSwatchPickerItemIndicatorRenderProps,
	ColorSwatchPickerItemOptions,
	ColorSwatchPickerItemProps,
	ColorSwatchPickerItemRenderProps,
	ColorSwatchPickerLayout,
	ColorSwatchPickerRootCommonProps,
	ColorSwatchPickerRootOptions,
	ColorSwatchPickerRootProps,
	ColorSwatchPickerRootRenderProps,
};

export { Item, ItemIndicator, Root };

export const ColorSwatchPicker = Object.assign(Root, {
	Item,
	ItemIndicator,
});

export {
	type ColorSwatchPickerContextValue,
	useColorSwatchPickerContext,
} from "./color-swatch-picker-context.tsx";
export {
	type ColorSwatchPickerItemContextValue,
	useColorSwatchPickerItemContext,
} from "./color-swatch-picker-item-context.tsx";
