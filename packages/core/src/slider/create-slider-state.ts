/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/1ddcde7b4fef9af7f08e11bb78d71fe60bbcc64b/packages/@react-stately/slider/src/useSliderState.ts
 */

import { clamp, snapValueToStep } from "@kobalte/utils";
import { createControllableArraySignal } from "@solid-primitives/controlled-signal";
import {
	type Accessor,
	createEffect,
	createMemo,
	createSignal,
	merge,
	onCleanup,
	untrack,
} from "solid-js";
import { getNextSortedValues, hasMinStepsBetweenValues } from "./utils.ts";

export interface SliderState {
	readonly values: Accessor<number[]>;

	getThumbValue(index: number): number;

	setThumbValue(index: number, value: number): void;

	getThumbPercent(index: number): number;

	setThumbPercent(index: number, percent: number): void;

	isThumbDragging(index: number): boolean;

	setThumbDragging(index: number, dragging: boolean): void;

	readonly focusedThumb: Accessor<number | undefined>;

	setFocusedThumb(index: number | undefined): void;

	getValuePercent(value: number): number;

	getThumbValueLabel(index: number): string;

	getFormattedValue(value: number): string;

	getThumbMinValue(index: number): number;

	getThumbMaxValue(index: number): number;

	getPercentValue(percent: number): number;

	isThumbEditable(index: number): boolean;

	setThumbEditable(index: number, editable: boolean): void;

	incrementThumb(index: number, stepSize?: number): void;

	decrementThumb(index: number, stepSize?: number): void;

	setThumbValueToMin(index: number): void;

	setThumbValueToMax(index: number): void;

	readonly step: Accessor<number>;

	readonly pageSize: Accessor<number>;

	readonly orientation: Accessor<"horizontal" | "vertical">;

	readonly isDisabled: Accessor<boolean>;

	setValues: (next: number[] | ((prev: number[]) => number[])) => void;

	resetValues: () => void;
}

interface StateOpts {
	value: Accessor<number[] | undefined>;
	defaultValue: Accessor<number[] | undefined>;
	orientation?: Accessor<"horizontal" | "vertical">;
	isDisabled?: Accessor<boolean>;
	isReadOnly?: Accessor<boolean>;
	onChangeEnd?: (value: number[]) => void;
	onChange?: (value: number[]) => void;
	minValue?: Accessor<number>;
	maxValue?: Accessor<number>;
	step?: Accessor<number>;
	numberFormatter: Accessor<Intl.NumberFormat>;
	minStepsBetweenThumbs?: Accessor<number>;
}

export function createSliderState(props: StateOpts): SliderState {
	let dirty = false;
	let keyboardUpdatePending = false;
	let pendingBlurCommit = false;
	const [keyboardTick, setKeyboardTick] = createSignal(0);
	const isReadOnly = props.isReadOnly ?? (() => false);

	const mergedProps: StateOpts = merge(
		{
			minValue: () => 0,
			maxValue: () => 100,
			step: () => 1,
			minStepsBetweenThumbs: () => 0,
			orientation: () => "horizontal",
			isDisabled: () => false,
		},
		props,
	);

	const pageSize = createMemo(() => {
		let calcPageSize = (mergedProps.maxValue!() - mergedProps.minValue!()) / 10;
		calcPageSize = snapValueToStep(
			calcPageSize,
			0,
			calcPageSize + mergedProps.step!(),
			mergedProps.step!(),
		);
		return Math.max(calcPageSize, mergedProps.step!());
	});

	const defaultValue = createMemo(() => {
		return mergedProps.defaultValue() ?? [mergedProps.minValue!()];
	});

	const [unclampedValues, setValues] = createControllableArraySignal<number>({
		value: () => mergedProps.value(),
		defaultValue,
		onChange: (values) => mergedProps.onChange?.(values),
	});

	const clampToBounds = (values: number[]) => {
		return values.map((value) =>
			clamp(value, mergedProps.minValue!(), mergedProps.maxValue!()),
		);
	};

	// The bounds can change while a thumb is dragged, which leaves the stored
	// values outside of them until the next update.
	const values = () => clampToBounds(unclampedValues());

	// Per-thumb flags, written by index. A missing entry reads as `false`, so
	// the arrays start empty instead of being sized from `values()`.
	const [isDragging, setIsDragging] = createSignal<boolean[]>([]);
	const [isEditables, setEditables] = createSignal<boolean[]>([]);
	const [focusedIndex, setFocusedIndex] = createSignal<number | undefined>(
		undefined,
	);

	// Wait until the flush triggered by a keyboard change finishes before reporting
	// a blur that happened during `onChange` or prior to flush, so `onChangeEnd`
	// always receives the committed `values()`.
	createEffect(
		() => keyboardTick(),
		() => {
			keyboardUpdatePending = false;
			if (pendingBlurCommit) {
				pendingBlurCommit = false;
				untrack(() => mergedProps.onChangeEnd?.(values()));
			}
		},
	);

	// The effect above is disposed with the slider, so a blur that is still
	// waiting for that flush would otherwise never report `onChangeEnd`.
	onCleanup(() => {
		if (!pendingBlurCommit) return;
		pendingBlurCommit = false;
		untrack(() => mergedProps.onChangeEnd?.(values()));
	});

	const resetValues = () => {
		setValues(defaultValue());
	};

	const getValuePercent = (value: number) => {
		return (
			(value - mergedProps.minValue!()) /
			(mergedProps.maxValue!() - mergedProps.minValue!())
		);
	};

	const getThumbMinValue = (index: number) => {
		return index === 0
			? props.minValue!()
			: values()[index - 1] + props.minStepsBetweenThumbs!() * props.step!();
	};

	const getThumbMaxValue = (index: number) => {
		return index === values().length - 1
			? props.maxValue!()
			: values()[index + 1] - props.minStepsBetweenThumbs!() * props.step!();
	};

	const isThumbEditable = (index: number) => {
		return isEditables()[index] ?? false;
	};

	const setThumbEditable = (index: number) => {
		setEditables((p) => {
			p[index] = true;
			return p;
		});
	};

	const updateValue = (index: number, value: number, markDirty = false) => {
		if (mergedProps.isDisabled!() || isReadOnly() || !isThumbEditable(index))
			return;

		const snappedValue = snapValueToStep(
			value,
			getThumbMinValue(index),
			getThumbMaxValue(index),
			mergedProps.step!(),
		);
		const nextValues = getNextSortedValues(values(), snappedValue, index);

		if (
			!hasMinStepsBetweenValues(
				nextValues,
				mergedProps.minStepsBetweenThumbs!() * mergedProps.step!(),
			)
		) {
			return;
		}

		if (values()[index] === snappedValue) {
			return;
		}

		if (markDirty) {
			dirty = true;
			keyboardUpdatePending = true;
			setKeyboardTick((n) => n + 1);
		}

		setValues((prev) => [
			...replaceIndex(clampToBounds(prev), index, snappedValue),
		]);
	};

	const updateDragging = (index: number, dragging: boolean) => {
		if (
			mergedProps.isDisabled!() ||
			!isThumbEditable(index) ||
			(dragging && isReadOnly())
		)
			return;

		const wasDragging = isDragging()[index] ?? false;
		// Read back the array being written: the signal still holds the
		// previous one until the next flush.
		const nextDragging = isDragging().slice();
		nextDragging[index] = dragging;
		setIsDragging(nextDragging);

		if (wasDragging && !nextDragging.some(Boolean)) {
			dirty = false;
			pendingBlurCommit = false;
			mergedProps.onChangeEnd?.(values());
		}
	};

	const getFormattedValue = (value: number) => {
		return mergedProps.numberFormatter().format(value);
	};

	const setThumbPercent = (index: number, percent: number) => {
		updateValue(index, getPercentValue(percent));
	};

	const getRoundedValue = (value: number) => {
		return (
			Math.round((value - mergedProps.minValue!()) / mergedProps.step!()) *
				mergedProps.step!() +
			mergedProps.minValue!()
		);
	};

	const getPercentValue = (percent: number) => {
		const val =
			percent * (mergedProps.maxValue!() - mergedProps.minValue!()) +
			mergedProps.minValue!();
		return clamp(
			getRoundedValue(val),
			mergedProps.minValue!(),
			mergedProps.maxValue!(),
		);
	};

	const snapThumbValue = (index: number, value: number) => {
		if (isReadOnly()) return;

		dirty = true;
		const nextValue = values()[index] + value;
		const nextValues = getNextSortedValues(values(), nextValue, index);
		if (
			hasMinStepsBetweenValues(
				nextValues,
				mergedProps.minStepsBetweenThumbs!() * mergedProps.step!(),
			)
		) {
			updateValue(
				index,
				snapValueToStep(
					nextValue,
					mergedProps.minValue!(),
					mergedProps.maxValue!(),
					mergedProps.step!(),
				),
				true,
			);
		}
	};

	const incrementThumb = (index: number, stepSize = 1) => {
		snapThumbValue(index, Math.max(stepSize, props.step!()));
	};

	const decrementThumb = (index: number, stepSize = 1) => {
		snapThumbValue(index, -Math.max(stepSize, props.step!()));
	};

	const setThumbValueToMin = (index: number) => {
		updateValue(index, getThumbMinValue(index), true);
	};

	const setThumbValueToMax = (index: number) => {
		updateValue(index, getThumbMaxValue(index), true);
	};

	return {
		values,
		getThumbValue: (index) => values()[index],
		setThumbValue: (index, value) => {
			updateValue(index, value);
		},
		setThumbPercent,
		isThumbDragging: (index) => isDragging()[index] ?? false,
		setThumbDragging: updateDragging,
		focusedThumb: focusedIndex,
		setFocusedThumb: (index: number | undefined) => {
			if (index === undefined && dirty) {
				dirty = false;
				if (keyboardUpdatePending) {
					pendingBlurCommit = true;
				} else {
					mergedProps.onChangeEnd?.(values());
				}
			}
			setFocusedIndex(index);
		},
		getThumbPercent: (index) => getValuePercent(values()[index]),
		getValuePercent,
		getThumbValueLabel: (index) => getFormattedValue(values()[index]),
		getFormattedValue,
		getThumbMinValue,
		getThumbMaxValue,
		getPercentValue,
		isThumbEditable,
		setThumbEditable,
		incrementThumb,
		decrementThumb,
		setThumbValueToMin,
		setThumbValueToMax,
		step: mergedProps.step!,
		pageSize,
		orientation: mergedProps.orientation!,
		isDisabled: mergedProps.isDisabled!,
		setValues,
		resetValues,
	};
}

function replaceIndex<T>(array: T[], index: number, value: T) {
	if (array[index] === value) {
		return array;
	}

	return [...array.slice(0, index), value, ...array.slice(index + 1)];
}
