import type { JSX, ValidComponent } from "@solidjs/web";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { type SliderDataSet, useSliderContext } from "./slider-context.tsx";

export interface SliderValueLabelOptions {}

export interface SliderValueLabelCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface SliderValueLabelRenderProps
	extends SliderValueLabelCommonProps,
		SliderDataSet {
	children: JSX.Element;
}

export type SliderValueLabelProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = SliderValueLabelOptions &
	Partial<SliderValueLabelCommonProps<ElementOf<T>>>;

/**
 * The display label representing the current value.
 */
export function SliderValueLabel<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, SliderValueLabelProps<T>>,
) {
	const context = useSliderContext();

	return (
		<Polymorphic<SliderValueLabelRenderProps>
			as="div"
			{...context.dataset()}
			{...(props as SliderValueLabelProps)}
		>
			{context.displayLabel()}
		</Polymorphic>
	);
}
