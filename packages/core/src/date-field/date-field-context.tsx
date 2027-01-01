import type { NumberParser } from "@internationalized/number";
import type { FocusGroup } from "@solid-primitives/focus";
import { type Accessor, createContext, useContext } from "solid-js";
import type { Filter } from "../i18n/index.tsx";
import type { DateFieldIntlTranslations } from "./date-field.intl.ts";
import type {
	DateFieldGranularity,
	DateFieldOptions,
	DateSegment,
	DateValue,
	SegmentType,
} from "./types.ts";

export interface DateFieldContextValue {
	translations: Accessor<DateFieldIntlTranslations>;
	value: Accessor<DateValue | undefined>;
	setValue: (value: DateValue) => void;
	granularity: Accessor<DateFieldGranularity>;
	dateValue: Accessor<Date | undefined>;
	dateFormatterResolvedOptions: Accessor<Intl.ResolvedDateTimeFormatOptions>;
	segments: Accessor<DateSegment[]>;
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
	monthDateFormatter: Accessor<Intl.DateTimeFormat>;
	hourDateFormatter: Accessor<Intl.DateTimeFormat>;
	am: Accessor<string>;
	pm: Accessor<string>;

	increment(type: SegmentType): void;
	decrement(type: SegmentType): void;
	incrementPage(type: SegmentType): void;
	decrementPage(type: SegmentType): void;
	setSegment(type: SegmentType, value: number): void;
	clearSegment(type: SegmentType): void;
	formatValue(fieldOptions: DateFieldOptions): string;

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

export const DateFieldContext = createContext<DateFieldContextValue>();

export function useDateFieldContext() {
	const context = useContext(DateFieldContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useDateFieldContext` must be used within a `DateField` component",
		);
	}

	return context;
}
