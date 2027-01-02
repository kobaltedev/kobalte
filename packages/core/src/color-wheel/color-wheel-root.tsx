import type { ValidationState } from "@kobalte/utils";
import { createFormResetListener } from "@solid-primitives/form";
import { createElementSize } from "@solid-primitives/resize-observer";
import { access } from "@solid-primitives/utils";

import {
	COLOR_INTL_TRANSLATIONS,
	type Color,
	type ColorIntlTranslations,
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
import { createColorPickerBinding } from "../color-picker/create-color-picker-binding.ts";
import { formatColorChannelValue } from "../colors/format-channel-value.ts";
import {
	createFormControl,
	FORM_CONTROL_PROP_NAMES,
	FormControlContext,
	type FormControlDataSet,
} from "../form-control/index.ts";
import { useLocale } from "../i18n/i18n-provider.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	ColorWheelContext,
	type ColorWheelContextValue,
} from "./color-wheel-context.tsx";
import { createColorWheelState } from "./create-color-wheel-state.ts";

export interface ColorWheelRootOptions {
	/** The localized strings of the component. */
	translations?: ColorIntlTranslations;

	/** The controlled value of the color wheel. */
	value?: Color;

	/** The value of the color wheel when initially rendered. */
	defaultValue?: Color;

	/** The thickness of the track. */
	thickness?: number;

	/** Event handler called when the value changes. */
	onChange?: (value: Color) => void;

	/** Called when the value changes at the end of an interaction. */
	onChangeEnd?: (value: Color) => void;

	/**
	 * A function to get the accessible label text representing the current value in a human-readable format.
	 */
	getValueLabel?: (param: Color) => string;

	/**
	 * A function to get the content displayed by `ValueLabel`, which can be JSX.
	 * It doesn't change the accessible text of the thumb.
	 * If not provided, `ValueLabel` displays the text from `getValueLabel`.
	 */
	getDisplayLabel?: (param: Color) => JSX.Element;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * The name of the color wheel, used when submitting an HTML form.
	 * See [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname).
	 */
	name?: string;

	/** Whether the color wheel should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must select an item before the owning form can be submitted. */
	required?: boolean;

	/** Whether the color wheel is disabled. */
	disabled?: boolean;

	/** Whether the color wheel is read only. */
	readOnly?: boolean;
}

export interface ColorWheelRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
}

export interface ColorWheelRootRenderProps
	extends ColorWheelRootCommonProps,
		FormControlDataSet {
	role: "group";
}

export type ColorWheelRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorWheelRootOptions & Partial<ColorWheelRootCommonProps<ElementOf<T>>>;

export function ColorWheelRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorWheelRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement>();

	const defaultId = `colorwheel-${createUniqueId()}`;

	const mergedProps = merge(
		{
			id: defaultId,
			getValueLabel: (param: Color) => formatColorChannelValue(param, "hue"),
			translations: COLOR_INTL_TRANSLATIONS,
			disabled: false,
			thickness: 30,
		},
		props as ColorWheelRootProps,
	);

	const formControlProps = omit(
		mergedProps,
		"ref",
		"value",
		"defaultValue",
		"thickness",
		"onChange",
		"onChangeEnd",
		"getValueLabel",
		"getDisplayLabel",
		"translations",
	);
	const others = omit(
		mergedProps,
		"ref",
		"value",
		"defaultValue",
		"thickness",
		"onChange",
		"onChangeEnd",
		"getValueLabel",
		"getDisplayLabel",
		"translations",
		...FORM_CONTROL_PROP_NAMES,
	);

	const { formControlContext } = createFormControl(formControlProps);
	const { direction } = useLocale();

	const [trackRef, setTrackRef] = createSignal<HTMLElement>();
	const [thumbRef, setThumbRef] = createSignal<HTMLElement>();

	const size = createElementSize(trackRef);

	const outerRadius = createMemo(() => {
		if (size.width === null) return undefined;

		return size.width / 2;
	});

	const thumbRadius = () =>
		((139.75 - (mergedProps.thickness / 100) * 70) * outerRadius()!) / 140;

	// Inside a ColorPicker, a color wheel with no value of its own reads and
	// writes the picker's color. The binding sits at the state level, so the
	// stale second onChange call during a drag (below) never reaches the picker.
	const binding = createColorPickerBinding({
		value: () => mergedProps.value,
		defaultValue: () => (props as ColorWheelRootProps).defaultValue,
		onChange: (value) => mergedProps.onChange?.(value),
		onChangeEnd: (value) => mergedProps.onChangeEnd?.(value),
	});

	const state = createColorWheelState({
		value: binding.value,
		defaultValue: () => mergedProps.defaultValue,
		thumbRadius,
		onChange: binding.onChange,
		onChangeEnd: binding.onChangeEnd,
		isDisabled: () => formControlContext.isDisabled() ?? false,
		isReadOnly: () => formControlContext.isReadOnly() ?? false,
	});

	// A bound component leaves the form reset to the picker.
	createFormResetListener(ref, () => {
		if (!binding.bound()) {
			state.resetValue();
		}
	});

	const isLTR = () => direction() === "ltr";

	let currentPosition: { x: number; y: number } | null = null;
	const onDragStart = (value: number[]) => {
		state.setIsDragging(true);
		state.setThumbValue(
			value[0],
			value[1],
			Math.sqrt(value[0] * value[0] + value[1] * value[1]),
		);
		currentPosition = null;
	};

	const onDrag = ({ deltaX, deltaY }: { deltaX: number; deltaY: number }) => {
		if (currentPosition === null) {
			currentPosition = state.getThumbPosition();
		}
		currentPosition.x += deltaX;
		currentPosition.y += deltaY;
		state.setThumbValue(currentPosition.x, currentPosition.y, thumbRadius());
	};

	const onDragEnd = () => {
		state.setIsDragging(false);
		if (binding.bound()) {
			binding.picker!.commitValue();
		}
		thumbRef()?.focus();
	};

	const getThumbValueLabel = () => {
		const value = state.value();
		return `${formatColorChannelValue(value, "hue")}, ${value.getHueName(mergedProps.translations)}`;
	};

	const onHomeKeyDown = (event: KeyboardEvent) => {
		if (!formControlContext.isDisabled()) {
			event.preventDefault();
			event.stopPropagation();
			state.setHue(state.minValue());
		}
	};

	const onEndKeyDown = (event: KeyboardEvent) => {
		if (!formControlContext.isDisabled()) {
			event.preventDefault();
			event.stopPropagation();
			state.setHue(state.maxValue());
		}
	};

	const handleStepKeyDown = (event: KeyboardEvent) => {
		if (!formControlContext.isDisabled() && !formControlContext.isReadOnly()) {
			switch (event.key) {
				case "Left":
				case "ArrowLeft":
					event.preventDefault();
					event.stopPropagation();
					if (!isLTR()) {
						state.increment(event.shiftKey ? state.pageSize() : state.step());
					} else {
						state.decrement(event.shiftKey ? state.pageSize() : state.step());
					}
					break;
				case "Down":
				case "ArrowDown":
					event.preventDefault();
					event.stopPropagation();
					state.decrement(event.shiftKey ? state.pageSize() : state.step());
					break;
				case "Up":
				case "ArrowUp":
					event.preventDefault();
					event.stopPropagation();
					state.increment(event.shiftKey ? state.pageSize() : state.step());
					break;
				case "Right":
				case "ArrowRight":
					event.preventDefault();
					event.stopPropagation();
					if (!isLTR()) {
						state.decrement(event.shiftKey ? state.pageSize() : state.step());
					} else {
						state.increment(event.shiftKey ? state.pageSize() : state.step());
					}
					break;
				case "Home":
					onHomeKeyDown(event);
					break;
				case "End":
					onEndKeyDown(event);
					break;
				case "PageUp":
					event.preventDefault();
					event.stopPropagation();
					state.increment(state.pageSize());
					break;
				case "PageDown":
					event.preventDefault();
					event.stopPropagation();
					state.decrement(state.pageSize());
					break;
			}
		}
	};

	// Standalone, keyboard steps never fire onChangeEnd. Inside a picker they
	// commit, so the picker's onChangeEnd covers keyboard input too.
	const onStepKeyDown = (event: KeyboardEvent) => {
		handleStepKeyDown(event);
		if (binding.bound() && event.defaultPrevented) {
			binding.picker!.commitValue();
		}
	};

	const getValueLabel = (param: Color) => mergedProps.getValueLabel!(param);

	const context: ColorWheelContextValue = {
		state,
		outerRadius,
		thickness: () => mergedProps.thickness,
		onDragStart,
		onDrag,
		onDragEnd,
		getThumbValueLabel,
		getValueLabel,
		displayLabel: () => {
			const formatter = mergedProps.getDisplayLabel ?? getValueLabel;
			return formatter(state.value());
		},
		onStepKeyDown,
		trackRef,
		setTrackRef,
		thumbRef,
		setThumbRef,
		generateId: (suffix: string) =>
			`${untrack(() => access(formControlProps.id))}-${suffix}`,
	};

	return (
		<FormControlContext value={formControlContext}>
			<ColorWheelContext value={context}>
				<Polymorphic<ColorWheelRootRenderProps>
					as="div"
					ref={[setRef, untrack(() => mergedProps.ref)]}
					role="group"
					id={access(formControlProps.id)!}
					{...formControlContext.dataset()}
					{...others}
				/>
			</ColorWheelContext>
		</FormControlContext>
	);
}
