import type { RangeValue, ValidationState } from "@kobalte/utils";
import { type Accessor, createContext, useContext } from "solid-js";
import type {
	RangeDraft,
	RangeSide,
} from "../date-range-field/create-range-field-state.ts";
import type { TimeFieldContextValue } from "../time-field/time-field-context.tsx";
import type { Time } from "../time-field/types.ts";
import type { ResolvedTimeGranularity } from "../time-field/utils.ts";
import type { TimeRangeFieldIntlTranslations } from "./time-range-field.intl.ts";
import type { TimeRangeValidity } from "./utils.ts";

export type { RangeSide } from "../date-range-field/create-range-field-state.ts";

export interface TimeRangeFieldContextValue {
	/** The committed range: set only when both sides are complete. */
	value: Accessor<RangeValue<Time> | null | undefined>;

	/** The value of each side, which may be partly entered. */
	draft: Accessor<RangeDraft<Time>>;

	/** The `TimeField` context of one side. */
	side: (type: RangeSide) => TimeFieldContextValue;

	/** Which checks the committed range fails. */
	validity: Accessor<TimeRangeValidity>;

	validationState: Accessor<ValidationState | undefined>;

	/** The formatted range, e.g. "9:00 – 17:30". */
	formattedValue: Accessor<string | undefined>;

	/**
	 * The ids that name the root when it has no Label part: its `aria-labelledby`, or its own
	 * id when it is named with `aria-label`. The inputs reference them so the segments carry
	 * the field's name.
	 */
	rootLabelledBy: Accessor<string | undefined>;

	translations: Accessor<TimeRangeFieldIntlTranslations>;
	granularity: Accessor<ResolvedTimeGranularity>;
	startName: Accessor<string | undefined>;
	endName: Accessor<string | undefined>;
	isDisabled: Accessor<boolean>;

	/** Whether a side has every unit the granularity enables. */
	isSideComplete: (type: RangeSide) => boolean;

	/** Sets one side's value, e.g. from browser autofill of a hidden input. */
	setSide: (side: RangeSide, value: Time | undefined) => void;

	generateId: (part: string) => string;
	registerValueDescriptionId: (id: string) => () => void;
}

export const TimeRangeFieldContext =
	createContext<TimeRangeFieldContextValue>();

export function useTimeRangeFieldContext() {
	const context = useContext(TimeRangeFieldContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useTimeRangeFieldContext` must be used within a `TimeRangeField` component",
		);
	}

	return context;
}
