import type { ValidComponent } from "@solidjs/web";
import { merge, omit } from "solid-js";

import { useFormControlContext } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { Popover, type PopoverTriggerRenderProps } from "../popover/index.tsx";
import { useColorPickerContext } from "./color-picker-context.tsx";

export interface ColorPickerTriggerOptions {}

export interface ColorPickerTriggerCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	id: string;
	disabled: boolean | undefined;
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
}

export interface ColorPickerTriggerRenderProps
	extends ColorPickerTriggerCommonProps,
		PopoverTriggerRenderProps {}

export type ColorPickerTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorPickerTriggerOptions &
	Partial<ColorPickerTriggerCommonProps<ElementOf<T>>>;

/**
 * The button that opens the color picker popover. Its accessible name is the
 * color name, prefixed by the label when there is one.
 */
export function ColorPickerTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, ColorPickerTriggerProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useColorPickerContext();

	const defaultId = context.generateId("trigger");

	const mergedProps = merge(
		{ id: defaultId },
		props as ColorPickerTriggerProps,
	);

	const others = omit(
		mergedProps,
		"id",
		"disabled",
		"aria-label",
		"aria-labelledby",
	);

	const id = () => mergedProps.id ?? defaultId;

	const ariaLabelledBy = () => {
		if (mergedProps["aria-labelledby"] != null) {
			return mergedProps["aria-labelledby"];
		}

		const labelId = formControlContext.labelId();

		return labelId ? `${labelId} ${id()}` : undefined;
	};

	const ariaLabel = () => {
		if (mergedProps["aria-label"] != null) {
			return mergedProps["aria-label"];
		}

		return ariaLabelledBy()
			? context.colorName()
			: context.translations().triggerLabel(context.colorName());
	};

	return (
		<Popover.Trigger<T>
			{...formControlContext.dataset()}
			{...(others as any)}
			id={id()}
			disabled={mergedProps.disabled || context.isDisabled()}
			aria-label={ariaLabel()}
			aria-labelledby={ariaLabelledBy()}
		/>
	);
}
