import { isServer, type ValidComponent } from "@solidjs/web";
import { createEffect, merge, omit, untrack, useContext } from "solid-js";

import {
	type FormControlDataSet,
	useFormControlContext,
} from "../form-control/index.ts";
import { Polymorphic, type PolymorphicProps } from "../polymorphic/index.tsx";
import { FieldsetLegendContext } from "./fieldset-context.tsx";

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
	const fieldsetLegendContext = useContext(FieldsetLegendContext);

	const defaultId = untrack(() => context.generateId("legend"));

	const mergedProps = merge({ id: defaultId }, props as FieldsetLegendProps);

	const others = omit(mergedProps, "id");

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => mergedProps.id ?? defaultId;

	if (!isServer && fieldsetLegendContext) {
		untrack(() => fieldsetLegendContext.registerLegend(id()));
	}

	createEffect(
		() => id(),
		(legendId) => fieldsetLegendContext?.registerLegend(legendId),
	);

	return (
		<Polymorphic<FieldsetLegendRenderProps>
			as="legend"
			id={id()}
			{...context.dataset()}
			{...others}
		/>
	);
}
