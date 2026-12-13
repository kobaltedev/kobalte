import { composeEventHandlers } from "@kobalte/utils";
import { createFormResetListener } from "@solid-primitives/form";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createSignal, For, omit, type Ref, untrack } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useColorPickerContext } from "./color-picker-context.tsx";
import { COLOR_PICKER_FORMATS, type ColorPickerFormat } from "./utils.ts";

export interface ColorPickerFormatSelectOptions {
	/**
	 * The formats to offer.
	 * @default ["hex", "rgb", "hsl", "hsb"]
	 */
	formats?: ColorPickerFormat[];
}

export interface ColorPickerFormatSelectCommonProps<
	T extends HTMLElement = HTMLSelectElement,
> {
	ref: Ref<T>;
	onChange: JSX.EventHandlerUnion<T, Event>;
	"aria-label"?: string;
	children?: JSX.Element;
}

export interface ColorPickerFormatSelectRenderProps
	extends ColorPickerFormatSelectCommonProps {
	value: ColorPickerFormat;
	disabled: boolean | undefined;
}

export type ColorPickerFormatSelectProps<
	T extends ValidComponent | HTMLElement = HTMLSelectElement,
> = ColorPickerFormatSelectOptions &
	Partial<ColorPickerFormatSelectCommonProps<ElementOf<T>>>;

/**
 * A native select that changes the display format. Renders an option per
 * format when it has no children.
 */
export function ColorPickerFormatSelect<T extends ValidComponent = "select">(
	props: PolymorphicProps<T, ColorPickerFormatSelectProps<T>>,
) {
	const context = useColorPickerContext();

	const others = omit(
		props as ColorPickerFormatSelectProps,
		"ref",
		"formats",
		"onChange",
		"aria-label",
		"children",
	);

	const formats = () => props.formats ?? COLOR_PICKER_FORMATS;

	const onChange = (e: Event) => {
		context.setFormat(
			(e.currentTarget as HTMLSelectElement).value as ColorPickerFormat,
		);
	};

	const [ref, setRef] = createSignal<HTMLSelectElement | undefined>(undefined, {
		ownedWrite: true,
	});

	// A form reset moves the native select to its first option. The picker
	// resets its format too (when uncontrolled); put the select back on it.
	createFormResetListener(ref, () => {
		queueMicrotask(() => {
			const el = ref();
			if (el) {
				el.value = context.format();
			}
		});
	});

	return (
		<Polymorphic<ColorPickerFormatSelectRenderProps>
			as="select"
			ref={[setRef, untrack(() => (props as ColorPickerFormatSelectProps).ref)]}
			aria-label={props["aria-label"] ?? context.translations().format}
			value={context.format()}
			disabled={context.isDisabled()}
			onChange={composeEventHandlers([props.onChange, onChange])}
			{...others}
		>
			{props.children ?? (
				<For each={formats()}>
					{(format) => (
						<option value={format} selected={format === context.format()}>
							{context.translations().formatNames[format]}
						</option>
					)}
				</For>
			)}
		</Polymorphic>
	);
}
