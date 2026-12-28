import type { NumberParser } from "@internationalized/number";
import type { FocusGroup } from "@solid-primitives/focus";
import { type Accessor, createContext, useContext } from "solid-js";
import type { Filter } from "../i18n/index.tsx";
import type { TimeFieldIntlTranslations } from "./time-field.intl.ts";
import type { SegmentType, Time, TimeFieldHourCycle } from "./types.ts";

export interface TimeFieldContextValue {
	translations: Accessor<TimeFieldIntlTranslations>;
	value: Accessor<Time | undefined>;
	setValue: (value: Time) => void;
	hourCycle: Accessor<TimeFieldHourCycle | undefined>;
	resolvedGranularity: Accessor<{
		hour: boolean;
		minute: boolean;
		second: boolean;
	}>;
	segments: Accessor<SegmentType[]>;
	forceLeadingZeros: Accessor<boolean>;
	placeholder: Accessor<Time | undefined>;
	formattedValue: Accessor<string | undefined>;
	isDisabled: Accessor<boolean>;
	focusManager: Accessor<FocusGroup>;
	ariaDescribedBy: Accessor<string | undefined>;
	inputRef: Accessor<HTMLElement | undefined>;
	setInputRef: (el: HTMLElement) => void;
	valueDescriptionId: Accessor<string | undefined>;
	generateId: (part: string) => string;

	numberParser: Accessor<NumberParser>;
	filter: Filter;

	fieldAriaLabel: Accessor<string | undefined>;
	fieldAriaLabelledBy: Accessor<string | undefined>;
	fieldAriaDescribedBy: Accessor<string | undefined>;
	registerFieldAria: (source: FieldAriaSource) => void;
}

/** Accessors for the field-level ARIA values, registered once by the Input. */
export interface FieldAriaSource {
	label: Accessor<string | undefined>;
	labelledBy: Accessor<string | undefined>;
	describedBy: Accessor<string | undefined>;
}

export const TimeFieldContext = createContext<TimeFieldContextValue>();

export function useTimeFieldContext() {
	const context = useContext(TimeFieldContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useTimeFieldContext` must be used within a `TimeField` component",
		);
	}

	return context;
}
