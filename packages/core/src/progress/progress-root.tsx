/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/1ddcde7b4fef9af7f08e11bb78d71fe60bbcc64b/packages/@react-aria/progress/src/useProgressBar.ts
 */

import { clamp } from "@kobalte/utils";
import type { ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	type Component,
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	omit,
	untrack,
} from "solid-js";

import { createNumberFormatter } from "../i18n/create-number-formatter.ts";
import {
	Meter,
	type MeterRootCommonProps,
	type MeterRootOptions,
	type MeterRootRenderProps,
} from "../meter/index.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { createRegisterId } from "../primitives/create-register-id/index.ts";
import {
	ProgressContext,
	type ProgressContextValue,
	type ProgressDataSet,
} from "./progress-context.tsx";

export interface ProgressRootOptions
	extends Omit<MeterRootOptions, "indeterminate"> {
	/** Whether the progress is in an indeterminate state. */
	indeterminate?: boolean;
}

export interface ProgressRootCommonProps<_T extends HTMLElement = HTMLElement>
	extends MeterRootCommonProps {}

export interface ProgressRootRenderProps
	extends Omit<MeterRootRenderProps, "role">,
		ProgressRootCommonProps,
		ProgressDataSet {
	role: "progressbar";
}
export type ProgressRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ProgressRootOptions & Partial<ProgressRootCommonProps<ElementOf<T>>>;

/**
 * Progress show either determinate or indeterminate progress of an operation over time.
 */
export function ProgressRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ProgressRootProps<T>>,
) {
	const defaultId = `progress-${createUniqueId()}`;

	const mergedProps = merge(
		{
			id: defaultId,
			value: 0,
			minValue: 0,
			maxValue: 100,
		},
		props as ProgressRootProps,
	);

	const others = omit(
		mergedProps,
		"value",
		"minValue",
		"maxValue",
		"indeterminate",
		"getValueLabel",
	);

	const [labelId, setLabelId] = createSignal<string | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultFormatter = createNumberFormatter(() => ({ style: "percent" }));

	const value = () => {
		return clamp(
			mergedProps.value!,
			mergedProps.minValue!,
			mergedProps.maxValue!,
		);
	};

	const valuePercent = () => {
		const minValue = mergedProps.minValue!;
		const maxValue = mergedProps.maxValue!;

		if (minValue === maxValue) {
			return 1;
		}

		return (value() - minValue) / (maxValue - minValue);
	};

	const valueLabel = () => {
		if (mergedProps.indeterminate) {
			return undefined;
		}

		if (mergedProps.getValueLabel) {
			return mergedProps.getValueLabel({
				value: value(),
				min: mergedProps.minValue!,
				max: mergedProps.maxValue!,
			});
		}

		return defaultFormatter().format(valuePercent());
	};

	const progressFillWidth = () => {
		return mergedProps.indeterminate ? undefined : `${valuePercent() * 100}%`;
	};

	const dataset: Accessor<ProgressDataSet> = createMemo(() => {
		let dataProgress: ProgressDataSet["data-progress"];

		if (!mergedProps.indeterminate) {
			dataProgress = valuePercent() === 1 ? "complete" : "loading";
		}

		return {
			"data-progress": dataProgress,
			"data-indeterminate": mergedProps.indeterminate ? "" : undefined,
		};
	});

	const context: ProgressContextValue = {
		dataset,
		value,
		valuePercent,
		valueLabel,
		labelId,
		progressFillWidth,
		generateId: (suffix: string) => `${untrack(() => others.id)}-${suffix}`,
		registerLabelId: createRegisterId(setLabelId),
	};

	return (
		<ProgressContext value={context}>
			<Meter<
				Component<Omit<ProgressRootRenderProps, keyof MeterRootRenderProps>>
			>
				role="progressbar"
				indeterminate={mergedProps.indeterminate || false}
				{...dataset()}
				{...mergedProps}
			/>
		</ProgressContext>
	);
}
