import type { JSX, ValidComponent } from "@solidjs/web";
import { type Accessor, omit, type Ref, untrack } from "solid-js";
import { DateFieldContext } from "../date-field/date-field-context.tsx";
import { DateFieldInput } from "../date-field/date-field-input.tsx";
import type { DateSegment } from "../date-field/types.ts";
import type { FormControlDataSet } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import type { RangeSide } from "./create-range-field-state.ts";
import { useDateRangeFieldContext } from "./date-range-field-context.tsx";

export interface DateRangeFieldInputOptions {
	/** Which side of the range this input edits. */
	type: RangeSide;

	children?: (segment: Accessor<DateSegment>) => JSX.Element;
}

export interface DateRangeFieldInputCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;

	/** Defaults to the `startDate` / `endDate` translation ("Start date" / "End date"). */
	"aria-label"?: string;
}

export interface DateRangeFieldInputRenderProps
	extends DateRangeFieldInputCommonProps,
		FormControlDataSet {
	role: "group";
	"data-type": RangeSide;
	"data-placeholder-shown": "" | undefined;
	"data-range-field-input": "";
	children: JSX.Element;
}

export type DateRangeFieldInputProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = DateRangeFieldInputOptions &
	Partial<DateRangeFieldInputCommonProps<ElementOf<T>>>;

/**
 * The segments of one side of the range. Renders a `DateField.Input` with that side's
 * `DateField` context, so `DateRangeField.Segment` is the same component as `DateField.Segment`.
 */
export function DateRangeFieldInput<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, DateRangeFieldInputProps<T>>,
) {
	const context = useDateRangeFieldContext();

	const others = omit(
		props as DateRangeFieldInputProps,
		"type",
		"aria-label",
		"aria-labelledby",
	);

	const defaultLabel = () =>
		props.type === "end"
			? context.translations().endDate
			: context.translations().startDate;

	return (
		<DateFieldContext value={context.side(untrack(() => props.type))}>
			<DateFieldInput
				{...others}
				role="group"
				data-range-field-input=""
				data-type={props.type}
				data-placeholder-shown={
					context.draft()[props.type] == null ? "" : undefined
				}
				aria-label={props["aria-label"] ?? defaultLabel()}
				aria-labelledby={props["aria-labelledby"] ?? context.rootLabelledBy()}
			/>
		</DateFieldContext>
	);
}
