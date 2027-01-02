/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/21a7c97dc8efa79fecca36428eec49f187294085/packages/react/slider/src/Slider.tsx
 */

import { clamp, type ValidationState } from "@kobalte/utils";
import { createFormResetListener } from "@solid-primitives/form";
import { access } from "@solid-primitives/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";
import {
	createFormControl,
	FORM_CONTROL_PROP_NAMES,
	FormControlContext,
} from "../form-control/index.ts";
import { createNumberFormatter } from "../i18n/create-number-formatter.ts";
import { useLocale } from "../i18n/i18n-provider.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import type { CollectionItemWithRef } from "../primitives/create-collection/index.ts";
import { createDomCollection } from "../primitives/create-dom-collection/index.ts";
import { createSliderState } from "./create-slider-state.ts";
import {
	SliderContext,
	type SliderContextValue,
	type SliderDataSet,
} from "./slider-context.tsx";
import {
	getNextSortedValues,
	hasMinStepsBetweenValues,
	stopEventDefaultAndPropagation,
} from "./utils.ts";

export interface GetValueLabelParams {
	values: number[];
	min: number;
	max: number;
}

export interface SliderRootOptions {
	/** The slider values. */
	value?: number[];

	/** The value of the slider when initially rendered. */
	defaultValue?: number[];

	/** Called when the value changes. */
	onChange?: (value: number[]) => void;

	/** Called when the value changes at the end of an interaction. */
	onChangeEnd?: (value: number[]) => void;

	/**
	 * Whether the slider is visually inverted.
	 * @default false
	 */
	inverted?: boolean;

	/**
	 * The minimum slider value.
	 * @default 0
	 */
	minValue?: number;

	/**
	 * The maximum slider value.
	 * @default 100
	 */
	maxValue?: number;

	/**
	 * The step amount.
	 * @default 1
	 */
	step?: number;

	/**
	 * The minimum permitted steps between multiple thumbs.
	 * @default 0
	 */
	minStepsBetweenThumbs?: number;

	/**
	 * A function to get the accessible label text representing the current value in a human-readable format.
	 * If not provided, the value label will be read as a percentage of the max value.
	 */
	getValueLabel?: (params: GetValueLabelParams) => string;

	/**
	 * A function to get the content displayed by `ValueLabel`, which can be JSX.
	 * It doesn't change the accessible text of the thumb.
	 * If not provided, `ValueLabel` displays the text from `getValueLabel`.
	 */
	getDisplayLabel?: (params: GetValueLabelParams) => JSX.Element;

	/**
	 * The orientation of the slider.
	 * @default horizontal
	 */
	orientation?: "horizontal" | "vertical";

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * The name of the slider, used when submitting an HTML form.
	 * See [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname).
	 */
	name?: string;

	/** Whether the slider should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must fill the slider before the owning form can be submitted. */
	required?: boolean;

	/** Whether the slider is disabled. */
	disabled?: boolean;

	/** Whether the slider is read only. */
	readOnly?: boolean;
}

export interface SliderRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
}

export interface SliderRootRenderProps
	extends SliderRootCommonProps,
		SliderDataSet {
	role: "group";
}

export type SliderRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = SliderRootOptions & Partial<SliderRootCommonProps<ElementOf<T>>>;

export function SliderRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, SliderRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultId = `slider-${createUniqueId()}`;

	const mergedProps = merge(
		{
			id: defaultId,
			minValue: 0,
			maxValue: 100,
			step: 1,
			minStepsBetweenThumbs: 0,
			orientation: "horizontal",
			disabled: false,
			inverted: false,
			getValueLabel: (params: GetValueLabelParams) => params.values.join(", "),
		} as const,
		props as SliderRootProps,
	);

	const others = omit(
		mergedProps as typeof mergedProps & { id: string },
		"ref",
		"value",
		"defaultValue",
		"onChange",
		"onChangeEnd",
		"inverted",
		"minValue",
		"maxValue",
		"step",
		"minStepsBetweenThumbs",
		"getValueLabel",
		"getDisplayLabel",
		"orientation",
		...FORM_CONTROL_PROP_NAMES,
	);

	const { formControlContext } = createFormControl(
		mergedProps as typeof mergedProps & { id: string },
	);

	const defaultFormatter = createNumberFormatter(() => ({ style: "decimal" }));
	const { direction } = useLocale();
	const isReadOnly = () => formControlContext.isReadOnly() ?? false;

	const state = createSliderState({
		value: () => mergedProps.value,
		defaultValue: () => mergedProps.defaultValue ?? [mergedProps.minValue!],
		maxValue: () => mergedProps.maxValue!,
		minValue: () => mergedProps.minValue!,
		minStepsBetweenThumbs: () => mergedProps.minStepsBetweenThumbs!,
		isDisabled: () => formControlContext.isDisabled() ?? false,
		isReadOnly,
		orientation: () => mergedProps.orientation!,
		step: () => mergedProps.step!,
		numberFormatter: defaultFormatter,
		onChange: (value: number[]) => mergedProps.onChange?.(value),
		onChangeEnd: (value: number[]) => mergedProps.onChangeEnd?.(value),
	});

	const { DomCollectionProvider, items: thumbs } =
		createDomCollection<CollectionItemWithRef>();

	createFormResetListener(ref, () => state.resetValues());

	const isLTR = () => direction() === "ltr";

	const isSlidingFromLeft = () => {
		return (
			(isLTR() && !mergedProps.inverted!) || (!isLTR() && mergedProps.inverted!)
		);
	};
	const isSlidingFromBottom = () => !mergedProps.inverted!;

	const isVertical = () => state.orientation() === "vertical";

	const dataset: Accessor<SliderDataSet> = createMemo(() => {
		return {
			...formControlContext.dataset(),
			"data-orientation": mergedProps.orientation,
		};
	});

	const [trackRef, setTrackRef] = createSignal<HTMLElement>();

	let currentPosition: number | null = null;
	// Tracked separately from the focused thumb, which is cleared when the thumb
	// loses focus in the middle of a drag.
	let slidingThumb: number | undefined;
	let trackRect: DOMRect | undefined;
	const onSlideStart = (index: number, value: number) => {
		if (isReadOnly()) return;

		trackRect = trackRef()?.getBoundingClientRect();
		state.setFocusedThumb(index);
		state.setThumbDragging(index, true);
		state.setThumbValue(index, value);
		slidingThumb = index;
		currentPosition = null;
	};

	const onSlideMove = ({
		deltaX,
		deltaY,
	}: {
		deltaX: number;
		deltaY: number;
	}) => {
		const active = slidingThumb;

		if (isReadOnly() || active === undefined) {
			return;
		}

		const rect = trackRect ?? (trackRect = trackRef()!.getBoundingClientRect());
		const size = isVertical() ? rect.height : rect.width;

		if (currentPosition === null) {
			currentPosition = state.getThumbPercent(active) * size;
		}

		let delta = isVertical() ? deltaY : deltaX;
		if (
			(!isVertical() && mergedProps.inverted!) ||
			(isVertical() && isSlidingFromBottom())
		) {
			delta = -delta;
		}

		currentPosition += delta;
		const percent = clamp(currentPosition / size, 0, 1);
		const nextValues = getNextSortedValues(
			state.values(),
			currentPosition,
			active,
		);

		if (
			hasMinStepsBetweenValues(
				nextValues,
				mergedProps.minStepsBetweenThumbs! * state.step(),
			)
		) {
			// `setThumbPercent` reports the change through `onChange`.
			state.setThumbPercent(active, percent);
		}
	};

	const onSlideEnd = () => {
		trackRect = undefined;
		const activeThumb = slidingThumb;
		slidingThumb = undefined;

		if (activeThumb !== undefined) {
			state.setThumbDragging(activeThumb, false);

			// Don't steal the focus back if it moved away during the drag.
			if (state.focusedThumb() === activeThumb) {
				(thumbs()[activeThumb].ref() as HTMLElement).focus();
			}
		}
	};

	const onHomeKeyDown = (event: KeyboardEvent) => {
		const focusedThumb = state.focusedThumb();

		if (!formControlContext.isDisabled() && focusedThumb !== undefined) {
			stopEventDefaultAndPropagation(event);
			state.setThumbValueToMin(focusedThumb);
		}
	};

	const onEndKeyDown = (event: KeyboardEvent) => {
		const focusedThumb = state.focusedThumb();

		if (!formControlContext.isDisabled() && focusedThumb !== undefined) {
			stopEventDefaultAndPropagation(event);
			state.setThumbValueToMax(focusedThumb);
		}
	};

	const onStepKeyDown = (event: KeyboardEvent, index: number) => {
		if (!formControlContext.isDisabled() && !isReadOnly()) {
			switch (event.key) {
				case "Left":
				case "ArrowLeft":
				case "Down":
				case "ArrowDown":
					stopEventDefaultAndPropagation(event);
					if (!isLTR()) {
						state.incrementThumb(
							index,
							event.shiftKey ? state.pageSize() : state.step(),
						);
					} else {
						state.decrementThumb(
							index,
							event.shiftKey ? state.pageSize() : state.step(),
						);
					}
					break;
				case "Right":
				case "ArrowRight":
				case "Up":
				case "ArrowUp":
					stopEventDefaultAndPropagation(event);
					if (!isLTR()) {
						state.decrementThumb(
							index,
							event.shiftKey ? state.pageSize() : state.step(),
						);
					} else {
						state.incrementThumb(
							index,
							event.shiftKey ? state.pageSize() : state.step(),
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
					stopEventDefaultAndPropagation(event);
					state.incrementThumb(index, state.pageSize());
					break;
				case "PageDown":
					stopEventDefaultAndPropagation(event);
					state.decrementThumb(index, state.pageSize());
					break;
			}
		}
	};

	const startEdge = createMemo(() => {
		if (isVertical()) {
			return isSlidingFromBottom() ? "bottom" : "top";
		}

		return isSlidingFromLeft() ? "left" : "right";
	});

	const endEdge = createMemo(() => {
		if (isVertical()) {
			return isSlidingFromBottom() ? "top" : "bottom";
		}

		return isSlidingFromLeft() ? "right" : "left";
	});

	const getValueLabel = (params: GetValueLabelParams) =>
		mergedProps.getValueLabel?.(params) ?? "";

	const context: SliderContextValue = {
		dataset,
		state,
		thumbs,
		onSlideStart,
		onSlideMove,
		onSlideEnd,
		onStepKeyDown,
		isSlidingFromLeft,
		isSlidingFromBottom,
		trackRef,
		minValue: () => mergedProps.minValue!,
		maxValue: () => mergedProps.maxValue!,
		inverted: () => mergedProps.inverted!,
		startEdge,
		endEdge,
		registerTrack: (ref: HTMLElement) => setTrackRef(ref),
		generateId: (suffix: string) =>
			`${untrack(() => access(mergedProps.id))}-${suffix}`,
		getValueLabel,
		displayLabel: () => {
			const formatter = mergedProps.getDisplayLabel ?? getValueLabel;
			return formatter({
				values: state.values(),
				max: mergedProps.maxValue!,
				min: mergedProps.minValue!,
			});
		},
	};

	return (
		<DomCollectionProvider>
			<FormControlContext value={formControlContext}>
				<SliderContext value={context}>
					<Polymorphic<SliderRootRenderProps>
						as="div"
						ref={[setRef, untrack(() => mergedProps.ref)]}
						role="group"
						id={access(mergedProps.id)!}
						{...dataset()}
						{...others}
					/>
				</SliderContext>
			</FormControlContext>
		</DomCollectionProvider>
	);
}
