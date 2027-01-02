/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/main/packages/%40react-aria/meter/src/useMeter.ts
 */

import { clamp } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	createSignal,
	createUniqueId,
	merge,
	omit,
	untrack,
} from "solid-js";

import { createNumberFormatter } from "../i18n/create-number-formatter.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createRegisterId } from "../primitives/create-register-id/index.ts";
import {
	MeterContext,
	type MeterContextValue,
	type MeterDataSet,
} from "./meter-context.tsx";

const EMPTY_DATASET: MeterDataSet = {};

interface GetValueLabelParams {
	value: number;
	min: number;
	max: number;
}
export interface MeterRootOptions {
	/**
	 * The meter value.
	 * @default 0
	 */
	value?: number;

	/**
	 * The minimum meter value.
	 * @default 0
	 */
	minValue?: number;

	/**
	 * The maximum meter value.
	 * @default 100
	 */
	maxValue?: number;

	/**
	 * A function to get the accessible label text representing the current value in a human-readable format.
	 * If not provided, the value label will be read as a percentage of the max value.
	 */
	getValueLabel?: (params: GetValueLabelParams) => string;

	/**
	 * A function to get the content displayed by `ValueLabel`, which can be JSX.
	 * The accessible text still comes from `getValueLabel`.
	 * If not provided, `ValueLabel` displays the text from `getValueLabel`.
	 */
	getDisplayLabel?: (params: GetValueLabelParams) => JSX.Element;
}

export interface MeterRootCommonProps<_T extends HTMLElement = HTMLElement> {
	id: string;
	role: string;
	"aria-valuenow": number | undefined;
	"aria-valuemin": number;
	"aria-valuemax": number;
	"aria-valuetext": string | undefined;
	"aria-labelledby": string | undefined;
}

export interface MeterRootRenderProps
	extends MeterRootCommonProps,
		MeterDataSet {}

export type MeterRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = MeterRootOptions & Partial<MeterRootCommonProps<ElementOf<T>>>;

/**
 * Meter displays numeric value that varies within a defined range.
 */
export function MeterRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, MeterRootProps<T>>,
) {
	const defaultId = `meter-${createUniqueId()}`;

	const mergedProps = merge(
		{
			id: defaultId,
			value: 0,
			minValue: 0,
			maxValue: 100,
			role: "meter",
			indeterminate: false,
		},
		props as MeterRootProps,
	);

	const others = omit(
		mergedProps,
		"value",
		"minValue",
		"maxValue",
		"getValueLabel",
		"getDisplayLabel",
		"role",
		"aria-valuetext",
		"aria-labelledby",
		"aria-valuemax",
		"aria-valuemin",
		"aria-valuenow",
		"indeterminate",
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

	const valueLabelParams = (): GetValueLabelParams => ({
		value: value(),
		min: mergedProps.minValue!,
		max: mergedProps.maxValue!,
	});

	const valueLabel = () => {
		if (mergedProps.indeterminate) {
			return undefined;
		}
		if (mergedProps.getValueLabel) {
			return mergedProps.getValueLabel(valueLabelParams());
		}

		return defaultFormatter().format(valuePercent());
	};

	const displayLabel = () => {
		if (mergedProps.indeterminate) {
			return undefined;
		}

		const formatter = mergedProps.getDisplayLabel;
		return formatter ? formatter(valueLabelParams()) : valueLabel();
	};

	const meterFillWidth = () => {
		return `${valuePercent() * 100}%`;
	};

	const dataset: Accessor<MeterDataSet> = () => EMPTY_DATASET;
	const context: MeterContextValue = {
		dataset,
		value,
		valuePercent,
		valueLabel,
		displayLabel,
		labelId,
		meterFillWidth,
		generateId: (suffix: string) => `${untrack(() => others.id)}-${suffix}`,
		registerLabelId: createRegisterId(setLabelId),
	};

	return (
		<MeterContext value={context}>
			<Polymorphic<MeterRootRenderProps>
				as="div"
				role={mergedProps.role || "meter"}
				aria-valuenow={mergedProps.indeterminate ? undefined : value()}
				aria-valuemin={mergedProps.minValue}
				aria-valuemax={mergedProps.maxValue}
				aria-valuetext={valueLabel()}
				aria-labelledby={labelId()}
				{...others}
			/>
		</MeterContext>
	);
}
