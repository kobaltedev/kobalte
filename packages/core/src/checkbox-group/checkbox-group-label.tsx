import type { ValidComponent } from "@solidjs/web";
import type { Component } from "solid-js";

import { FormControlLabel } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";

export interface CheckboxGroupLabelOptions {}

export interface CheckboxGroupLabelCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface CheckboxGroupLabelRenderProps
	extends CheckboxGroupLabelCommonProps {}

export type CheckboxGroupLabelProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CheckboxGroupLabelOptions &
	Partial<CheckboxGroupLabelCommonProps<ElementOf<T>>>;

/**
 * The label that gives the user information on the checkbox group.
 */
export function CheckboxGroupLabel<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, CheckboxGroupLabelProps<T>>,
) {
	return (
		<FormControlLabel<Component<CheckboxGroupLabelRenderProps>>
			as="span"
			{...(props as CheckboxGroupLabelProps)}
		/>
	);
}
