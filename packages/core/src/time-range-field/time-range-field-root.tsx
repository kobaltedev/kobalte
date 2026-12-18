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
import {
	createRangeFieldState,
	type RangeSide,
} from "../date-range-field/create-range-field-state.ts";
import { isRangeSegment } from "../date-range-field/date-range-field-root.tsx";
import { isRangeInvalid } from "../date-range-field/utils.ts";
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
	createTimeFieldContextValue,
	createTimeFieldState,
} from "../time-field/create-time-field-state.ts";
import type { TimeFieldContextValue } from "../time-field/time-field-context.tsx";
import type {
	Time,
	TimeFieldGranularity,
	TimeFieldHourCycle,
} from "../time-field/types.ts";
import { isTimeComplete, resolveTimeGranularity } from "../time-field/utils.ts";
import {
	TIME_RANGE_FIELD_INTL_MESSAGES,
	type TimeRangeFieldIntlTranslations,
} from "./time-range-field.intl.ts";
import {
	TimeRangeFieldContext,
	type TimeRangeFieldContextValue,
} from "./time-range-field-context.tsx";
import { TimeRangeFieldValueDescription } from "./time-range-field-value-description.tsx";
import { getTimeRangeValidity } from "./utils.ts";

export interface TimeRangeFieldRootOptions {
	/** The current range (controlled). `null` keeps the field controlled and empty. */
	value?: RangeValue<Time> | null;

	/** The default range (uncontrolled). */
	defaultValue?: RangeValue<Time> | null;

	/**
	 * Handler that is called with a complete range, or with `null` when a complete range
	 * becomes incomplete. It is never called with half a range.
	 */
	onChange?: (value: RangeValue<Time> | null) => void;

	/**
	 * Whether to display the time in 12 or 24-hour format.
	 * By default, this is determined by the user's locale.
	 */
	hourCycle?: TimeFieldHourCycle;

	/** The smallest unit displayed on both sides. Defaults to `"minute"`. */
	granularity?: TimeFieldGranularity;

	/** Whether to always show leading zeros in the hour field. Defaults to `false`. */
	forceLeadingZeros?: boolean;

	/** A placeholder time shown on both sides when no value is selected. */
	placeholder?: Time;

	/** The minimum allowed time that a user may select. */
	min?: Time;

	/** The maximum allowed time that a user may select. */
	max?: Time;

	/** The name of the start time's hidden input, submitted with its owning form. */
	startName?: string;

	/** The name of the end time's hidden input, submitted with its owning form. */
	endName?: string;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * Whether the field should display its "valid" or "invalid" visual styling.
	 * Overrides the state computed from `min`, `max` and the order of the times.
	 */
	validationState?: ValidationState;

	/** Whether the field is required. */
	required?: boolean;

	/** Whether the field is disabled. */
	disabled?: boolean;

	/** Whether the field is read only. */
	readOnly?: boolean;

	/** The localized strings of the component. */
	translations?: TimeRangeFieldIntlTranslations;
}

export interface TimeRangeFieldRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
	"aria-label"?: string;
	children: JSX.Element;
}

export interface TimeRangeFieldRootRenderProps
	extends TimeRangeFieldRootCommonProps,
		FormControlDataSet {
	role: "group";
	"aria-invalid": "true" | undefined;
	"aria-required": "true" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-readonly": "true" | undefined;
}

export type TimeRangeFieldRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TimeRangeFieldRootOptions &
	Partial<TimeRangeFieldRootCommonProps<ElementOf<T>>>;

const OWN_PROPS = [
	"ref",
	"translations",
	"min",
	"max",
	"placeholder",
	"hourCycle",
	"granularity",
	"forceLeadingZeros",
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

export function TimeRangeFieldRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TimeRangeFieldRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement>();

	const defaultId = `time-range-field-${createUniqueId()}`;

	const mergedProps = merge(
		{ id: defaultId },
		props as TimeRangeFieldRootProps,
	);

	const formControlProps = omit(mergedProps, ...OWN_PROPS);
	// `name` is not an option (a range submits `startName`/`endName`), but keep it off the root.
	const others = omit(
		mergedProps as typeof mergedProps & { name?: string },
		...OWN_PROPS,
		...FORM_CONTROL_PROP_NAMES,
	);

	const translations = () =>
		mergedProps.translations ?? TIME_RANGE_FIELD_INTL_MESSAGES;
	const granularity = createMemo(() =>
		resolveTimeGranularity(mergedProps.granularity),
	);
	const id = () => access(mergedProps.id) ?? defaultId;

	const isComplete = (value: Time | undefined): value is Time =>
		isTimeComplete(value, untrack(granularity));

	const state = createRangeFieldState<Time>({
		value: () => mergedProps.value,
		defaultValue: () => mergedProps.defaultValue,
		onChange: (value) => mergedProps.onChange?.(value),
		isComplete,
	});

	const validity = createMemo(() =>
		getTimeRangeValidity(state.range(), {
			min: mergedProps.min,
			max: mergedProps.max,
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
		const sideState = createTimeFieldState({
			value: () => state.draft()[side],
			setValue: (value) => state.setSide(side, value),
			granularity: () => mergedProps.granularity,
			hourCycle: () => mergedProps.hourCycle,
			forceLeadingZeros: () => mergedProps.forceLeadingZeros,
			placeholder: () => mergedProps.placeholder,
			translations,
		});

		return createTimeFieldContextValue(sideState, {
			focusManager,
			ariaDescribedBy: () => ariaDescribedBy(),
			hasValueDescription: false,
			isDisabled,
			generateId: (part) => `${untrack(id)}-${side}-${part}`,
		});
	};

	const sides = { start: createSide("start"), end: createSide("end") };

	createFormResetListener(ref, () => state.reset());

	const formattedValue = createMemo(() => {
		if (!state.range()) return undefined;

		return `${sides.start.formattedValue()} – ${sides.end.formattedValue()}`;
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

	const context: TimeRangeFieldContextValue = {
		value: state.range,
		draft: state.draft,
		side: (type): TimeFieldContextValue => sides[type],
		validity,
		validationState,
		formattedValue,
		translations,
		granularity,
		startName: () => mergedProps.startName,
		endName: () => mergedProps.endName,
		isDisabled,
		isSideComplete: (type) =>
			isTimeComplete(state.draft()[type], granularity()),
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
			<TimeRangeFieldContext value={context}>
				<Polymorphic<TimeRangeFieldRootRenderProps>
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
					<TimeRangeFieldValueDescription />
				</Polymorphic>
			</TimeRangeFieldContext>
		</FormControlContext>
	);
}
