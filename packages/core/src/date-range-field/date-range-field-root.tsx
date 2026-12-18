/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/main/packages/@react-stately/datepicker/src/useDateRangePickerState.ts
 * https://github.com/adobe/react-spectrum/blob/main/packages/@react-aria/datepicker/src/useDateRangePicker.ts
 */

import type { RangeValue, ValidationState } from "@kobalte/utils";
import { createFocusGroup } from "@solid-primitives/focus";
import { createFormResetListener } from "@solid-primitives/form";
import { access } from "@solid-primitives/utils";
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
import { createDateFieldContextValue } from "../date-field/create-date-field-context.ts";
import { createDateFieldState } from "../date-field/create-date-field-state.ts";
import type { DateFieldContextValue } from "../date-field/date-field-context.tsx";
import type {
	DateFieldGranularity,
	DateFieldHourCycle,
	DateFieldMaxGranularity,
	DateValue,
} from "../date-field/types.ts";
import {
	createFormControl,
	FORM_CONTROL_PROP_NAMES,
	FormControlContext,
	type FormControlDataSet,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	createRangeFieldState,
	type RangeSide,
} from "./create-range-field-state.ts";
import {
	DATE_RANGE_FIELD_INTL_MESSAGES,
	type DateRangeFieldIntlTranslations,
} from "./date-range-field.intl.ts";
import {
	DateRangeFieldContext,
	type DateRangeFieldContextValue,
} from "./date-range-field-context.tsx";
import { DateRangeFieldValueDescription } from "./date-range-field-value-description.tsx";
import { getDateRangeValidity, isRangeInvalid } from "./utils.ts";

export interface DateRangeFieldRootOptions {
	/** The current range (controlled). `null` keeps the field controlled and empty. */
	value?: RangeValue<DateValue> | null;

	/** The default range (uncontrolled). */
	defaultValue?: RangeValue<DateValue> | null;

	/**
	 * Handler that is called with a complete range, or with `null` when a complete range
	 * becomes incomplete. It is never called with half a range.
	 */
	onChange?: (value: RangeValue<DateValue> | null) => void;

	/**
	 * A placeholder date that influences the format of the placeholder shown when no value is selected.
	 * Shared by both sides. Defaults to today's date at midnight.
	 */
	placeholderValue?: DateValue;

	/** The minimum allowed date that a user may select. */
	minValue?: DateValue;

	/** The maximum allowed date that a user may select. */
	maxValue?: DateValue;

	/** Whether a date is unavailable. A range whose start or end is unavailable is invalid. */
	isDateUnavailable?: (date: DateValue) => boolean;

	/**
	 * Whether to display the time in 12 or 24-hour format.
	 * By default, this is determined by the user's locale.
	 */
	hourCycle?: DateFieldHourCycle;

	/** The smallest unit displayed on both sides. Defaults to `"day"`. */
	granularity?: DateFieldGranularity;

	/** The largest unit displayed on both sides. Defaults to `"year"`. */
	maxGranularity?: DateFieldMaxGranularity;

	/** Whether to always show leading zeros in the day/month/hour fields. */
	shouldForceLeadingZeros?: boolean;

	/** The name of the start date's hidden input, submitted with its owning form. */
	startName?: string;

	/** The name of the end date's hidden input, submitted with its owning form. */
	endName?: string;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * Whether the field should display its "valid" or "invalid" visual styling.
	 * Overrides the state computed from `minValue`, `maxValue`, `isDateUnavailable` and the order of the dates.
	 */
	validationState?: ValidationState;

	/** Whether the field is required. */
	required?: boolean;

	/** Whether the field is disabled. */
	disabled?: boolean;

	/** Whether the field is read only. */
	readOnly?: boolean;

	/** The localized strings of the component. */
	translations?: DateRangeFieldIntlTranslations;
}

export interface DateRangeFieldRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
	"aria-label"?: string;
	children: JSX.Element;
}

export interface DateRangeFieldRootRenderProps
	extends DateRangeFieldRootCommonProps,
		FormControlDataSet {
	role: "group";
	"aria-invalid": "true" | undefined;
	"aria-required": "true" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-readonly": "true" | undefined;
}

export type DateRangeFieldRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = DateRangeFieldRootOptions &
	Partial<DateRangeFieldRootCommonProps<ElementOf<T>>>;

const OWN_PROPS = [
	"ref",
	"translations",
	"minValue",
	"maxValue",
	"isDateUnavailable",
	"placeholderValue",
	"hourCycle",
	"granularity",
	"maxGranularity",
	"shouldForceLeadingZeros",
	"validationState",
	"value",
	"defaultValue",
	"onChange",
	"startName",
	"endName",
	"aria-labelledby",
	"aria-describedby",
	"children",
] as const;

/** Whether `el` is a segment inside one of the range inputs of `root`. */
export function isRangeSegment(root: HTMLElement | undefined, el: Element) {
	const input = el.closest("[data-range-field-input]");
	return input != null && input !== el && root?.contains(input) === true;
}

export function DateRangeFieldRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, DateRangeFieldRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement>();

	const defaultId = `date-range-field-${createUniqueId()}`;

	const mergedProps = merge(
		{ id: defaultId },
		props as DateRangeFieldRootProps,
	);

	const formControlProps = omit(mergedProps, ...OWN_PROPS);
	// `name` is not an option (a range submits `startName`/`endName`), but keep it off the root.
	const others = omit(
		mergedProps as typeof mergedProps & { name?: string },
		...OWN_PROPS,
		...FORM_CONTROL_PROP_NAMES,
	);

	const translations = () =>
		mergedProps.translations ?? DATE_RANGE_FIELD_INTL_MESSAGES;
	const granularity = () => mergedProps.granularity ?? "day";
	const id = () => access(mergedProps.id) ?? defaultId;

	const state = createRangeFieldState<DateValue>({
		value: () => mergedProps.value,
		defaultValue: () => mergedProps.defaultValue,
		onChange: (value) => mergedProps.onChange?.(value),
		isComplete: (value): value is DateValue => value != null,
	});

	const validity = createMemo(() =>
		getDateRangeValidity(state.range(), {
			minValue: mergedProps.minValue,
			maxValue: mergedProps.maxValue,
			isDateUnavailable: mergedProps.isDateUnavailable,
		}),
	);

	const validationState = createMemo<ValidationState | undefined>(() => {
		if (mergedProps.validationState) {
			return mergedProps.validationState;
		}

		return isRangeInvalid(validity()) ? "invalid" : undefined;
	});

	const { formControlContext } = createFormControl(
		merge(formControlProps, {
			get validationState() {
				return validationState();
			},
		}),
	);

	const generateId = (part: string) => `${untrack(id)}-${part}`;
	const valueDescriptionDefaultId = generateId("value-description");

	const ariaLabelledBy = () =>
		formControlContext.getAriaLabelledBy(
			id(),
			mergedProps["aria-label"],
			mergedProps["aria-labelledby"],
		);

	const isDisabled = () => formControlContext.isDisabled() ?? false;

	// One focus group over both inputs, so moving past the last start segment lands on the
	// first end segment (and back). Segment navigation is driven manually by the segments.
	const focusManager = createFocusGroup(ref, () => ({
		keyboardNavigation: false,
		accept: (el: Element) => isRangeSegment(ref(), el),
	}));

	const createSide = (side: RangeSide) => {
		const sideState = createDateFieldState({
			value: () => state.draft()[side],
			setValue: (value) => state.setSide(side, value),
			placeholderValue: () => mergedProps.placeholderValue,
			granularity: () => mergedProps.granularity,
			maxGranularity: () => mergedProps.maxGranularity,
			hourCycle: () => mergedProps.hourCycle,
			shouldForceLeadingZeros: () => mergedProps.shouldForceLeadingZeros,
			translations,
			resetTrigger: state.seedGeneration,
		});

		const context = createDateFieldContextValue(sideState, {
			focusManager,
			ariaDescribedBy: () => ariaDescribedBy(),
			hasValueDescription: false,
			isDisabled,
			generateId: (part) => `${untrack(id)}-${side}-${part}`,
		});

		return { state: sideState, context };
	};

	const sides = { start: createSide("start"), end: createSide("end") };

	createFormResetListener(ref, () => {
		const defaultValue = untrack(() => mergedProps.defaultValue);
		state.reset();
		if (defaultValue == null) {
			sides.start.state.resetSegments();
			sides.end.state.resetSegments();
		}
	});

	const formattedValue = createMemo(() => {
		if (!state.range()) return undefined;

		const start = sides.start.context.formattedValue();
		const end = sides.end.context.formattedValue();

		return start && end ? `${start} – ${end}` : undefined;
	});

	// The hidden value description is rendered while there is a formatted range, so its id is
	// derived directly rather than registered from an effect one flush later.
	const valueDescriptionId = () =>
		formattedValue() !== undefined ? valueDescriptionDefaultId : undefined;

	const ariaDescribedBy = (): string | undefined =>
		[
			valueDescriptionId(),
			formControlContext.getAriaDescribedBy(mergedProps["aria-describedby"]),
		]
			.filter(Boolean)
			.join(" ") || undefined;

	const context: DateRangeFieldContextValue = {
		value: state.range,
		draft: state.draft,
		side: (type): DateFieldContextValue => sides[type].context,
		validity,
		validationState,
		formattedValue,
		translations,
		granularity,
		startName: () => mergedProps.startName,
		endName: () => mergedProps.endName,
		isDisabled,
		setSide: state.setSide,
		generateId,
		valueDescriptionId,
		rootLabelledBy: () =>
			mergedProps["aria-labelledby"] ??
			(mergedProps["aria-label"] != null ? id() : undefined),
	};

	// Flatten `others` into a plain object before spreading it (see `DateFieldRoot`).
	const plainOthers = createMemo(() => ({ ...others }));

	return (
		<FormControlContext value={formControlContext}>
			<DateRangeFieldContext value={context}>
				<Polymorphic<DateRangeFieldRootRenderProps>
					as="div"
					{...plainOthers()}
					{...formControlContext.dataset()}
					ref={[setRef, untrack(() => mergedProps.ref)]}
					role="group"
					id={id()}
					aria-invalid={
						formControlContext.validationState() === "invalid"
							? "true"
							: undefined
					}
					aria-required={formControlContext.isRequired() ? "true" : undefined}
					aria-disabled={formControlContext.isDisabled() ? "true" : undefined}
					aria-readonly={formControlContext.isReadOnly() ? "true" : undefined}
					aria-labelledby={ariaLabelledBy()}
					aria-describedby={ariaDescribedBy()}
				>
					{mergedProps.children}
					<DateRangeFieldValueDescription />
				</Polymorphic>
			</DateRangeFieldContext>
		</FormControlContext>
	);
}
