import type { ValidComponent } from "@solidjs/web";
import { merge, omit } from "solid-js";

import {
	type FormControlDataSet,
	useFormControlContext,
} from "../form-control/index.ts";
import { Polymorphic, type PolymorphicProps } from "../polymorphic/index.tsx";

export interface FieldsetLegendOptions {}

export interface FieldsetLegendCommonProps {
	id: string;
}

export interface FieldsetLegendRenderProps
	extends FieldsetLegendCommonProps,
		FormControlDataSet {}

export type FieldsetLegendProps = FieldsetLegendOptions &
	Partial<FieldsetLegendCommonProps>;

/**
 * The caption of the fieldset. Render it as the first child of `Fieldset.Root`
 * so the native `<legend>` labels the group.
 */
export function FieldsetLegend<T extends ValidComponent = "legend">(
	props: PolymorphicProps<T, FieldsetLegendProps>,
) {
	const context = useFormControlContext();

	const defaultId = context.generateId("legend");

	const mergedProps = merge({ id: defaultId }, props as FieldsetLegendProps);

	const others = omit(mergedProps, "id");

	return (
		<Polymorphic<FieldsetLegendRenderProps>
			as="legend"
			id={mergedProps.id ?? defaultId}
			{...context.dataset()}
			{...others}
		/>
	);
}
