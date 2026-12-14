import { callHandler, composeEventHandlers } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import {
	COLOR_INTL_TRANSLATIONS,
	type Color,
	parseColor,
} from "@solid-primitives/utils/colors";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import { COLOR_SWATCH_INTL_TRANSLATIONS } from "../color-swatch/color-swatch.intl.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createDomCollectionItem } from "../primitives/create-dom-collection/index.ts";
import { createSelectableItem } from "../selection/index.ts";
import { useColorSwatchPickerContext } from "./color-swatch-picker-context.tsx";
import {
	ColorSwatchPickerItemContext,
	type ColorSwatchPickerItemContextValue,
} from "./color-swatch-picker-item-context.tsx";
import type { ColorSwatchPickerCollectionItem } from "./color-swatch-picker-root.tsx";

export interface ColorSwatchPickerItemOptions {
	/** The color of the item. A string is parsed with `parseColor`. */
	value: Color | string;

	/** The accessible name of the color. Defaults to a generated color name. */
	colorName?: string;

	/** Whether the item is disabled. */
	disabled?: boolean;
}

export interface ColorSwatchPickerItemCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	style?: JSX.CSSProperties | string;
	"aria-label"?: string;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface ColorSwatchPickerItemRenderProps
	extends ColorSwatchPickerItemCommonProps {
	role: "option";
	tabindex: number | undefined;
	"aria-selected": "true" | "false";
	"aria-disabled": "true" | undefined;
	"data-key": string | undefined;
	"data-selected": string | undefined;
	"data-disabled": string | undefined;
	"data-highlighted": string | undefined;
}

export type ColorSwatchPickerItemProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorSwatchPickerItemOptions &
	Partial<ColorSwatchPickerItemCommonProps<ElementOf<T>>>;

/**
 * An option of the swatch picker. A `ColorSwatch` inside it takes the item's
 * color.
 */
export function ColorSwatchPickerItem<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorSwatchPickerItemProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const rootContext = useColorSwatchPickerContext();

	const defaultId = rootContext.generateId(`item-${createUniqueId()}`);

	const mergedProps = merge(
		{ id: defaultId },
		props as ColorSwatchPickerItemProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"value",
		"colorName",
		"disabled",
		"style",
		"aria-label",
		"onPointerDown",
		"onPointerUp",
		"onClick",
		"onKeyDown",
		"onMouseDown",
		"onFocus",
	);

	const color = createMemo(() =>
		typeof mergedProps.value === "string"
			? parseColor(mergedProps.value)
			: mergedProps.value,
	);

	const key = () => rootContext.colorKey(color());

	const isDisabled = () =>
		(mergedProps.disabled ?? false) || rootContext.isDisabled();

	const selectionManager = () => rootContext.listState().selectionManager();

	createDomCollectionItem<ColorSwatchPickerCollectionItem>({
		getItem: () => ({
			ref,
			type: "item",
			key: key(),
			textValue: "",
			disabled: isDisabled(),
			color: color(),
		}),
	});

	const selectableItem = createSelectableItem(
		{
			key,
			selectionManager,
			disabled: isDisabled,
		},
		ref,
	);

	const isSelected = () => key() === rootContext.valueKey();
	// Memoized so a focus move only notifies the items whose highlight changed.
	const isHighlighted = createMemo(
		() =>
			selectionManager().isFocused() &&
			selectionManager().focusedKey() === key(),
	);

	const ariaLabel = () => {
		const colorName =
			mergedProps.colorName ??
			(color().getChannelValue("alpha") === 0
				? COLOR_SWATCH_INTL_TRANSLATIONS.transparent
				: color().getColorName(COLOR_INTL_TRANSLATIONS));

		return [colorName, mergedProps["aria-label"]].filter(Boolean).join(", ");
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		if (["Enter", " "].includes(e.key)) {
			e.preventDefault();
		}
		callHandler(e, mergedProps.onKeyDown);
		callHandler(e, selectableItem.onKeyDown);
	};

	const itemContext: ColorSwatchPickerItemContextValue = {
		color,
		isSelected,
		isDisabled,
	};

	return (
		<ColorSwatchPickerItemContext value={itemContext}>
			<Polymorphic<ColorSwatchPickerItemRenderProps>
				as="div"
				ref={[setRef, untrack(() => mergedProps.ref)]}
				role="option"
				tabindex={selectableItem.tabIndex()}
				aria-selected={isSelected() ? "true" : "false"}
				aria-disabled={isDisabled() ? "true" : undefined}
				aria-label={ariaLabel()}
				data-key={selectableItem.dataKey()}
				data-selected={isSelected() ? "" : undefined}
				data-disabled={isDisabled() ? "" : undefined}
				data-highlighted={isHighlighted() ? "" : undefined}
				style={combineStyle(
					{ "--kb-color-swatch-picker-item-color": color().toString("css") },
					mergedProps.style,
				)}
				onPointerDown={composeEventHandlers([
					mergedProps.onPointerDown,
					selectableItem.onPointerDown,
				])}
				onPointerUp={composeEventHandlers([
					mergedProps.onPointerUp,
					selectableItem.onPointerUp,
				])}
				onClick={composeEventHandlers([
					mergedProps.onClick,
					selectableItem.onClick,
				])}
				onKeyDown={onKeyDown}
				onMouseDown={composeEventHandlers([
					mergedProps.onMouseDown,
					selectableItem.onMouseDown,
				])}
				onFocus={composeEventHandlers([
					mergedProps.onFocus,
					selectableItem.onFocus,
				])}
				{...others}
			/>
		</ColorSwatchPickerItemContext>
	);
}
