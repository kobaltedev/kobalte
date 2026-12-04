import type { ValidComponent } from "@solidjs/web";
import type { Component } from "solid-js";
import { FormControlLabel } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";

export interface TimeRangeFieldLabelOptions {}

export interface TimeRangeFieldLabelCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface TimeRangeFieldLabelRenderProps
	extends TimeRangeFieldLabelCommonProps {}

export type TimeRangeFieldLabelProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TimeRangeFieldLabelOptions &
	Partial<TimeRangeFieldLabelCommonProps<ElementOf<T>>>;

/** The label of the whole range. Each input adds "Start time" / "End time" to it. */
export function TimeRangeFieldLabel<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, TimeRangeFieldLabelProps<T>>,
) {
	return (
		<FormControlLabel<Component<TimeRangeFieldLabelRenderProps>>
			as="span"
			{...(props as TimeRangeFieldLabelProps)}
		/>
	);
}
