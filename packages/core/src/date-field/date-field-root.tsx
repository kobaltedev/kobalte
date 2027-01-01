/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/99ca82e87ba2d7fdd54f5b49326fd242320b4b51/packages/@react-stately/datepicker/src/useDateFieldState.ts
 * https://github.com/adobe/react-spectrum/blob/99ca82e87ba2d7fdd54f5b49326fd242320b4b51/packages/@react-aria/datepicker/src/useDateField.ts
 *
 * Reworked for native `Date` values — no calendar-system (`createCalendar`) or explicit
 * time-zone concept, so the historical calendar-conversion/timezone-tracking logic is gone.
 */

import type { ValidationState } from "@kobalte/utils";
import { createControllableSignal } from "@solid-primitives/controlled-signal";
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
import { compareDates } from "../calendar/date-math.ts";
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
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import { createDateFieldContextValue } from "./create-date-field-context.ts";
import { createDateFieldState } from "./create-date-field-state.ts";
import {
	DATE_FIELD_INTL_MESSAGES,
	type DateFieldIntlTranslations,
} from "./date-field.intl.ts";
import {
	DateFieldContext,
	type DateFieldContextValue,
} from "./date-field-context.tsx";
import { DateFieldValueDescription } from "./date-field-value-description.tsx";
import type {
	DateFieldGranularity,
	DateFieldHourCycle,
	DateFieldMaxGranularity,
	DateValue,
} from "./types.ts";

export interface DateFieldRootOptions {
	/** The current value (controlled). */
	value?: DateValue;

	/** The default value (uncontrolled). */
	defaultValue?: DateValue;

	/** Handler that is called when the value changes. */
	onChange?: (value: DateValue) => void;

	/**
	 * A placeholder date that influences the format of the placeholder shown when no value is selected.
	 * Defaults to today's date at midnight.
	 */
	placeholderValue?: DateValue;

	/** The minimum allowed date that a user may select. */
	minValue?: DateValue;

	/** The maximum allowed date that a user may select. */
	maxValue?: DateValue;

	/**
	 * Whether to display the time in 12 or 24-hour format.
	 * By default, this is determined by the user's locale.
	 */
	hourCycle?: DateFieldHourCycle;

	/**
	 * Determines the smallest unit that is displayed in the date field.
	 * Defaults to `"day"`.
	 */
	granularity?: DateFieldGranularity;

	/** Determines the largest unit that is displayed in the date field. Defaults to `"year"`. */
	maxGranularity?: DateFieldMaxGranularity;

	/**
	 * Whether to always show leading zeros in the day/month/hour fields.
	 * By default, this is determined by the user's locale.
	 */
	shouldForceLeadingZeros?: boolean;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * The name of the date field.
	 * Submitted with its owning form as part of a name/value pair.
	 */
	name?: string;

	/** Whether the date field should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the date field is required. */
	required?: boolean;

	/** Whether the date field is disabled. */
	disabled?: boolean;

	/** Whether the date field is read only. */
	readOnly?: boolean;

	/** The localized strings of the component. */
	translations?: DateFieldIntlTranslations;
}

export interface DateFieldRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
	"aria-label"?: string;
	children: JSX.Element;
}

export interface DateFieldRootRenderProps
	extends DateFieldRootCommonProps,
		FormControlDataSet {
	role: "group";
	"aria-invalid": "true" | undefined;
	"aria-required": "true" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-readonly": "true" | undefined;
}

export type DateFieldRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = DateFieldRootOptions & Partial<DateFieldRootCommonProps<ElementOf<T>>>;

export function DateFieldRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, DateFieldRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement>();

	const defaultId = `date-field-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{
			id: defaultId,
			maxGranularity: "year",
			shouldForceLeadingZeros: false,
			translations: DATE_FIELD_INTL_MESSAGES,
		} as const,
		props as DateFieldRootProps,
	);

	const formControlProps = omit(
		mergedProps,
		"ref",
		"translations",
		"minValue",
		"maxValue",
		"placeholderValue",
		"hourCycle",
		"granularity",
		"maxGranularity",
		"shouldForceLeadingZeros",
		"validationState",
		"value",
		"defaultValue",
		"onChange",
		"aria-labelledby",
		"aria-describedby",
		"children",
	);
	const others = omit(
		mergedProps,
		"ref",
		"translations",
		"minValue",
		"maxValue",
		"placeholderValue",
		"hourCycle",
		"granularity",
		"maxGranularity",
		"shouldForceLeadingZeros",
		"validationState",
		"value",
		"defaultValue",
		"onChange",
		"aria-labelledby",
		"aria-describedby",
		"children",
		...FORM_CONTROL_PROP_NAMES,
	);

	const [value, _setValue] = createControllableSignal<DateValue | undefined>({
		value: () => mergedProps.value,
		defaultValue: () => mergedProps.defaultValue,
		onChange: (value) => mergedProps.onChange?.(value!),
	});

	const state = createDateFieldState({
		value,
		setValue: _setValue,
		placeholderValue: () => mergedProps.placeholderValue,
		granularity: () => mergedProps.granularity,
		maxGranularity: () => mergedProps.maxGranularity,
		hourCycle: () => mergedProps.hourCycle,
		shouldForceLeadingZeros: () => mergedProps.shouldForceLeadingZeros,
		translations: () => mergedProps.translations!,
	});

	createFormResetListener(ref, () => {
		_setValue(mergedProps.defaultValue);
		// A partly entered value is not held by the value, so the write above cannot clear it.
		state.resetSegments();
	});

	const validationState = createMemo(() => {
		if (mergedProps.validationState) {
			return mergedProps.validationState;
		}

		const resolvedValue = value();

		if (!resolvedValue) {
			return undefined;
		}

		if (
			mergedProps.minValue &&
			compareDates(resolvedValue, mergedProps.minValue) < 0
		) {
			return "invalid";
		}

		if (
			mergedProps.maxValue &&
			compareDates(resolvedValue, mergedProps.maxValue) > 0
		) {
			return "invalid";
		}

		return undefined;
	});

	const { formControlContext } = createFormControl(
		merge(formControlProps, {
			get validationState() {
				return validationState();
			},
		}),
	);

	const ariaLabelledBy = () => {
		return formControlContext.getAriaLabelledBy(
			access(mergedProps.id),
			others["aria-label"],
			mergedProps["aria-labelledby"],
		);
	};

	const context: DateFieldContextValue = createDateFieldContextValue(state, {
		ariaDescribedBy: () =>
			formControlContext.getAriaDescribedBy(mergedProps["aria-describedby"]),
		isDisabled: () => formControlContext.isDisabled() ?? false,
		generateId: (suffix: string) =>
			`${untrack(() => access(mergedProps.id))}-${suffix}`,
	});
	const ariaDescribedBy = context.ariaDescribedBy;

	// Flatten `others` into a plain object before spreading it alongside this many other
	// named props on Polymorphic: `omit()`'s proxy leaks the underlying `merge()` source's
	// internal `$SOURCES` bookkeeping symbol on direct property access (a lookup Solid's own
	// prop-merging performs to flatten nested merges for performance) — bypassing `omit()`'s
	// own key-exclusion filter, which only guards enumeration and named-key `get()` calls, not
	// that symbol. A component call mixing many named props with a spread whose source hides
	// `$SOURCES` can flatten straight through it, resurfacing keys `others` was supposed to
	// exclude. A plain-object spread only copies what `ownKeys()` actually reports, so it can't leak.
	const plainOthers = createMemo(() => ({ ...others }));

	return (
		<FormControlContext value={formControlContext}>
			<DateFieldContext value={context}>
				<Polymorphic<DateFieldRootRenderProps>
					as="div"
					{...formControlContext.dataset()}
					{...plainOthers()}
					ref={[setRef, untrack(() => mergedProps.ref)]}
					role="group"
					id={access(mergedProps.id)!}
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
					<DateFieldValueDescription />
				</Polymorphic>
			</DateFieldContext>
		</FormControlContext>
	);
}
