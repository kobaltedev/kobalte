import type { JSX, ValidComponent } from "@solidjs/web";
import { type Accessor, omit, type Ref, untrack } from "solid-js";
import type { FormControlDataSet } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { TimeFieldContext } from "../time-field/time-field-context.tsx";
import { TimeFieldInput } from "../time-field/time-field-input.tsx";
import type { SegmentType } from "../time-field/types.ts";
import type { RangeSide } from "./time-range-field-context.tsx";
import { useTimeRangeFieldContext } from "./time-range-field-context.tsx";

export interface TimeRangeFieldInputOptions {
	/** Which side of the range this input edits. */
	type: RangeSide;

	children?: (segment: Accessor<SegmentType>) => JSX.Element;
}

export interface TimeRangeFieldInputCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;

	/** Defaults to the `startTime` / `endTime` translation ("Start time" / "End time"). */
	"aria-label"?: string;
}

export interface TimeRangeFieldInputRenderProps
	extends TimeRangeFieldInputCommonProps,
		FormControlDataSet {
	role: "group";
	"data-type": RangeSide;
	"data-placeholder-shown": "" | undefined;
	"data-range-field-input": "";
	children: JSX.Element;
}

export type TimeRangeFieldInputProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TimeRangeFieldInputOptions &
	Partial<TimeRangeFieldInputCommonProps<ElementOf<T>>>;

/**
 * The segments of one side of the range. Renders a `TimeField.Input` with that side's
 * `TimeField` context, so `TimeRangeField.Segment` is the same component as `TimeField.Segment`.
 */
export function TimeRangeFieldInput<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TimeRangeFieldInputProps<T>>,
) {
	const context = useTimeRangeFieldContext();

	const others = omit(
		props as TimeRangeFieldInputProps,
		"type",
		"aria-label",
		"aria-labelledby",
	);

	const defaultLabel = () =>
		props.type === "end"
			? context.translations().endTime
			: context.translations().startTime;

	return (
		<TimeFieldContext value={context.side(untrack(() => props.type))}>
			<TimeFieldInput
				{...others}
				role="group"
				data-range-field-input=""
				data-type={props.type}
				data-placeholder-shown={
					context.isSideComplete(props.type) ? undefined : ""
				}
				aria-label={props["aria-label"] ?? defaultLabel()}
				aria-labelledby={props["aria-labelledby"] ?? context.rootLabelledBy()}
			/>
		</TimeFieldContext>
	);
}
