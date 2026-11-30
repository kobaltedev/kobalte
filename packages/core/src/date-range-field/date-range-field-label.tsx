import type { ValidComponent } from "@solidjs/web";
import type { Component } from "solid-js";
import { FormControlLabel } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";

export interface DateRangeFieldLabelOptions {}

export interface DateRangeFieldLabelCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface DateRangeFieldLabelRenderProps
	extends DateRangeFieldLabelCommonProps {}

export type DateRangeFieldLabelProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = DateRangeFieldLabelOptions &
	Partial<DateRangeFieldLabelCommonProps<ElementOf<T>>>;

/** The label of the whole range. Each input adds "Start date" / "End date" to it. */
export function DateRangeFieldLabel<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, DateRangeFieldLabelProps<T>>,
) {
	return (
		<FormControlLabel<Component<DateRangeFieldLabelRenderProps>>
			as="span"
			{...(props as DateRangeFieldLabelProps)}
		/>
	);
}
