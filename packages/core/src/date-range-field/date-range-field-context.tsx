import type { RangeValue, ValidationState } from "@kobalte/utils";
import { type Accessor, createContext, useContext } from "solid-js";
import type { DateFieldContextValue } from "../date-field/date-field-context.tsx";
import type { DateFieldGranularity, DateValue } from "../date-field/types.ts";
import type { RangeDraft, RangeSide } from "./create-range-field-state.ts";
import type { DateRangeFieldIntlTranslations } from "./date-range-field.intl.ts";
import type { DateRangeValidity } from "./utils.ts";

export type { RangeSide } from "./create-range-field-state.ts";

export interface DateRangeFieldContextValue {
	/** The committed range: set only when both sides are complete. */
	value: Accessor<RangeValue<DateValue> | null | undefined>;

	/** The committed value of each side, including a side whose partner is still empty. */
	draft: Accessor<RangeDraft<DateValue>>;

	/** The `DateField` context of one side. */
	side: (type: RangeSide) => DateFieldContextValue;

	/** Which checks the committed range fails. */
	validity: Accessor<DateRangeValidity>;

	validationState: Accessor<ValidationState | undefined>;

	/** The formatted range, e.g. "1/1/2025 – 1/5/2025". */
	formattedValue: Accessor<string | undefined>;

	/**
	 * The ids that name the root when it has no Label part: its `aria-labelledby`, or its own
	 * id when it is named with `aria-label`. The inputs reference them so the segments carry
	 * the field's name.
	 */
	rootLabelledBy: Accessor<string | undefined>;

	translations: Accessor<DateRangeFieldIntlTranslations>;
	granularity: Accessor<DateFieldGranularity>;
	startName: Accessor<string | undefined>;
	endName: Accessor<string | undefined>;
	isDisabled: Accessor<boolean>;

	/** Sets one side's value, e.g. from browser autofill of a hidden input. */
	setSide: (side: RangeSide, value: DateValue | undefined) => void;

	generateId: (part: string) => string;
	registerValueDescriptionId: (id: string) => () => void;
}

export const DateRangeFieldContext =
	createContext<DateRangeFieldContextValue>();

export function useDateRangeFieldContext() {
	const context = useContext(DateRangeFieldContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useDateRangeFieldContext` must be used within a `DateRangeField` component",
		);
	}

	return context;
}
