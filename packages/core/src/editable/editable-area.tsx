import type { ValidComponent } from "@solidjs/web";
import { omit, type Ref, untrack } from "solid-js";

import {
	type FormControlDataSet,
	useFormControlContext,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useEditableContext } from "./editable-context.tsx";

export interface EditableAreaOptions {}

export interface EditableAreaCommonProps<T extends HTMLElement = HTMLElement> {
	ref: Ref<T>;
}

export interface EditableAreaRenderProps
	extends EditableAreaCommonProps,
		FormControlDataSet {
	"data-editing": string | undefined;
	"data-placeholder-shown": string | undefined;
}

export type EditableAreaProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = EditableAreaOptions & Partial<EditableAreaCommonProps<ElementOf<T>>>;

/**
 * The container of `Editable.Preview` and `Editable.Input`, useful to style
 * the area that switches between them.
 */
export function EditableArea<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, EditableAreaProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useEditableContext();

	const local = props as EditableAreaProps;
	const others = omit(local, "ref");

	return (
		<Polymorphic<EditableAreaRenderProps>
			as="div"
			ref={untrack(() => local.ref)}
			data-editing={context.isEditing() ? "" : undefined}
			data-placeholder-shown={context.isValueEmpty() ? "" : undefined}
			{...formControlContext.dataset()}
			{...others}
		/>
	);
}
