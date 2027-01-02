import type { JSX, ValidComponent } from "@solidjs/web";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { type MeterDataSet, useMeterContext } from "./meter-context.tsx";

export interface MeterValueLabelOptions {}

export interface MeterValueLabelCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface MeterValueLabelRenderProps
	extends MeterValueLabelCommonProps,
		MeterDataSet {
	children: JSX.Element;
}

export type MeterValueLabelProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = MeterValueLabelOptions & Partial<MeterValueLabelCommonProps<ElementOf<T>>>;

/**
 * The display label representing the current value.
 */
export function MeterValueLabel<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, MeterValueLabelProps<T>>,
) {
	const context = useMeterContext();

	return (
		<Polymorphic<MeterValueLabelRenderProps>
			as="div"
			{...context.dataset()}
			{...(props as MeterValueLabelProps)}
		>
			{context.displayLabel()}
		</Polymorphic>
	);
}
