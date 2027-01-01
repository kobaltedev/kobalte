import { clamp, type ValidationState } from "@kobalte/utils";
import { createFormResetListener } from "@solid-primitives/form";
import { access } from "@solid-primitives/utils";
import {
	type Color,
	type ColorChannel,
	type ColorSpace,
	parseColor,
} from "@solid-primitives/utils/colors";
import type { ValidComponent } from "@solidjs/web";
import {
	createSignal,
	createUniqueId,
	omit,
	type Ref,
	untrack,
} from "solid-js";
import { createColorPickerBinding } from "../color-picker/create-color-picker-binding.ts";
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
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	COLOR_AREA_INTL_TRANSLATIONS,
	type ColorAreaIntlTranslations,
} from "./color-area.intl.ts";
import {
	ColorAreaContext,
	type ColorAreaContextValue,
} from "./color-area-context.tsx";
import { createColorAreaState } from "./create-color-area-state.ts";

export interface ColorAreaRootOptions {
	/** The localized strings of the component. */
	translations?: ColorAreaIntlTranslations;

	/** The controlled value of the color area. */
	value?: Color;

	/** The value of the color area when initially rendered. */
	defaultValue?: Color;

	/** Event handler called when the value changes. */
	onChange?: (value: Color) => void;

	/** Called when the value changes at the end of an interaction. */
	onChangeEnd?: (value: Color) => void;

	/** Color channel for the horizontal axis. */
	xChannel?: ColorChannel;

	/** Color channel for the vertical axis. */
	yChannel?: ColorChannel;

	/**
	 * The color space that the color area operates in. The `xChannel` and `yChannel` must be in this color space.
	 */
	colorSpace?: ColorSpace;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * The name of the color area, used when submitting an HTML form.
	 * See [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname).
	 */
	name?: string;

	/**
	 * The name of the x channel input element, used when submitting an HTML form. See [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname).
	 */
	xName?: string;

	/**
	 * The name of the y channel input element, used when submitting an HTML form. See [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname).
	 */
	yName?: string;

	/** Whether the color area should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must select an item before the owning form can be submitted. */
	required?: boolean;

	/** Whether the color area is disabled. */
	disabled?: boolean;

	/** Whether the color area is read only. */
	readOnly?: boolean;
}

export interface ColorAreaRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
}

export interface ColorAreaRootRenderProps
	extends ColorAreaRootCommonProps,
		FormControlDataSet {
	role: "group";
}

export type ColorAreaRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorAreaRootOptions & Partial<ColorAreaRootCommonProps<ElementOf<T>>>;

export function ColorAreaRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorAreaRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultId = `colorarea-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{
			id: defaultId,
			translations: COLOR_AREA_INTL_TRANSLATIONS,
			disabled: false,
			defaultValue: parseColor("hsl(0, 100%, 50%)"),
		},
		props as ColorAreaRootProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"value",
		"defaultValue",
		"colorSpace",
		"xChannel",
		"yChannel",
		"onChange",
		"onChangeEnd",
		"translations",
		"xName",
		"yName",
		"disabled",
		...FORM_CONTROL_PROP_NAMES,
	);

	const { formControlContext } = createFormControl(mergedProps);
	const { direction } = useLocale();

	const [backgroundRef, setBackgroundRef] = createSignal<HTMLElement>();
	const [thumbRef, setThumbRef] = createSignal<HTMLElement>();

	// Inside a ColorPicker, a color area with no value of its own reads and
	// writes the picker's color. The binding sits at the state level, so the
	// stale second onChange call during a drag (below) never reaches the picker.
	const binding = createColorPickerBinding({
		value: () => mergedProps.value,
		defaultValue: () => (props as ColorAreaRootProps).defaultValue,
		onChange: (value) => mergedProps.onChange?.(value),
		onChangeEnd: (value) => mergedProps.onChangeEnd?.(value),
	});

	const state = createColorAreaState({
		value: binding.value,
		defaultValue: () => mergedProps.defaultValue,
		onChange: binding.onChange,
		onChangeEnd: binding.onChangeEnd,
		colorSpace: () => mergedProps.colorSpace,
		xChannel: () => mergedProps.xChannel,
		yChannel: () => mergedProps.yChannel,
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
	let backgroundRect: DOMRect | undefined;
	const onDragStart = (value: number[]) => {
		backgroundRect = backgroundRef()?.getBoundingClientRect();
		state.setIsDragging(true);
		state.setThumbValue({
			x: value[0],
			y: context.state.yMaxValue() - value[1],
		});
		currentPosition = null;
	};

	const onDrag = ({ deltaX, deltaY }: { deltaX: number; deltaY: number }) => {
		const { width, height } =
			backgroundRect ??
			(backgroundRect = backgroundRef()!.getBoundingClientRect());
		if (currentPosition === null) {
			const thumbPercent = state.getThumbPercent();
			currentPosition = {
				x: thumbPercent.x * width,
				y: thumbPercent.y * height,
			};
		}
		currentPosition.x += deltaX;
		currentPosition.y += -deltaY;
		const xPercent = clamp(currentPosition.x / width, 0, 1);
		const yPercent = clamp(currentPosition.y / height, 0, 1);
		// `setThumbPercent` reports the change through `onChange`.
		state.setThumbPercent({ x: xPercent, y: yPercent });
	};

	const onDragEnd = () => {
		backgroundRect = undefined;
		state.setIsDragging(false);
		if (binding.bound()) {
			binding.picker!.commitValue();
		}
		thumbRef()?.focus();
	};

	const getDisplayColor = () => {
		return state.value().withChannelValue("alpha", 1);
	};

	const onHomeKeyDown = (event: KeyboardEvent) => {
		if (!formControlContext.isDisabled()) {
			event.preventDefault();
			event.stopPropagation();
			if (!isLTR()) {
				state.incrementX(state.xPageSize());
			} else {
				state.decrementX(state.xPageSize());
			}
		}
	};

	const onEndKeyDown = (event: KeyboardEvent) => {
		if (!formControlContext.isDisabled()) {
			event.preventDefault();
			event.stopPropagation();
			if (!isLTR()) {
				state.decrementX(state.xPageSize());
			} else {
				state.incrementX(state.xPageSize());
			}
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
						state.incrementX(
							event.shiftKey ? state.xPageSize() : state.xStep(),
						);
					} else {
						state.decrementX(
							event.shiftKey ? state.xPageSize() : state.xStep(),
						);
					}
					break;
				case "Down":
				case "ArrowDown":
					event.preventDefault();
					event.stopPropagation();
					state.decrementY(event.shiftKey ? state.yPageSize() : state.yStep());
					break;
				case "Up":
				case "ArrowUp":
					event.preventDefault();
					event.stopPropagation();
					state.incrementY(event.shiftKey ? state.yPageSize() : state.yStep());
					break;
				case "Right":
				case "ArrowRight":
					event.preventDefault();
					event.stopPropagation();
					if (!isLTR()) {
						state.decrementX(
							event.shiftKey ? state.xPageSize() : state.xStep(),
						);
					} else {
						state.incrementX(
							event.shiftKey ? state.xPageSize() : state.xStep(),
						);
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
					state.incrementY(state.yPageSize());
					break;
				case "PageDown":
					event.preventDefault();
					event.stopPropagation();
					state.decrementY(state.yPageSize());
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

	const context: ColorAreaContextValue = {
		state,
		xName: () => mergedProps.xName,
		yName: () => mergedProps.yName,
		onDragStart,
		onDrag,
		onDragEnd,
		translations: () => mergedProps.translations,
		getDisplayColor,
		onStepKeyDown,
		backgroundRef,
		setBackgroundRef,
		thumbRef,
		setThumbRef,
		generateId: (suffix: string) =>
			`${untrack(() => access(mergedProps.id))}-${suffix}`,
	};

	return (
		<FormControlContext value={formControlContext}>
			<ColorAreaContext value={context}>
				<Polymorphic<ColorAreaRootRenderProps>
					as="div"
					ref={[setRef, untrack(() => mergedProps.ref)]}
					role="group"
					id={access(mergedProps.id)!}
					{...formControlContext.dataset()}
					{...others}
				/>
			</ColorAreaContext>
		</FormControlContext>
	);
}
