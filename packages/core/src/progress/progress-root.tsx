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
		},
		props as ProgressRootProps,
	);

	// `merge` treats an explicit `undefined` as an override, so guard each
	// numeric prop with `??` instead of relying on merge defaults.
	const minValue = () => mergedProps.minValue ?? 0;
	const maxValue = () => mergedProps.maxValue ?? 100;
	const indeterminate = () => mergedProps.indeterminate ?? false;

	const others = omit(
		mergedProps,
		"value",
		"minValue",
		"maxValue",
		"indeterminate",
		"getValueLabel",
		"getDisplayLabel",
	);

	const [labelId, setLabelId] = createSignal<string | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultFormatter = createNumberFormatter(() => ({ style: "percent" }));

	const value = () => {
		return clamp(mergedProps.value ?? 0, minValue(), maxValue());
	};

	const valuePercent = () => {
		const min = minValue();
		const max = maxValue();

		if (min === max) {
			return 1;
		}

		return (value() - min) / (max - min);
	};

	const valueLabel = () => {
		if (indeterminate()) {
			return undefined;
		}

		if (mergedProps.getValueLabel) {
			return mergedProps.getValueLabel({
				value: value(),
				min: minValue(),
				max: maxValue(),
			});
		}

		return defaultFormatter().format(valuePercent());
	};

	const progressFillWidth = () => {
		return indeterminate() ? undefined : `${valuePercent() * 100}%`;
	};

	const dataset: Accessor<ProgressDataSet> = createMemo(() => {
		let dataProgress: ProgressDataSet["data-progress"];

		if (!indeterminate()) {
			dataProgress = valuePercent() === 1 ? "complete" : "loading";
		}

		return {
			"data-progress": dataProgress,
			"data-indeterminate": indeterminate() ? "" : undefined,
		};
	});

	const context: ProgressContextValue = {
		dataset,
		value,
		valuePercent,
		valueLabel,
		labelId,
		progressFillWidth,
		minValue,
		maxValue,
		indeterminate,
		generateId: (suffix: string) => `${untrack(() => others.id)}-${suffix}`,
		registerLabelId: createRegisterId(setLabelId),
	};

	return (
		<ProgressContext value={context}>
			<Meter<
				Component<
					Omit<ProgressRootRenderProps, keyof MeterRootRenderProps> & {
						// Meter supports `indeterminate` at runtime but doesn't expose it in its options.
						indeterminate: boolean;
					}
				>
			>
				role="progressbar"
				{...dataset()}
				{...others}
				value={value()}
				minValue={minValue()}
				maxValue={maxValue()}
				indeterminate={indeterminate()}
				getValueLabel={mergedProps.getValueLabel}
				getDisplayLabel={mergedProps.getDisplayLabel}
			/>
		</ProgressContext>
	);
}
