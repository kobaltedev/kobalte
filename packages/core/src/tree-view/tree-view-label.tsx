import type { ValidComponent } from "@solidjs/web";
import { createEffect, merge, omit } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useTreeViewContext } from "./tree-view-context.tsx";

export interface TreeViewLabelOptions {}

export interface TreeViewLabelCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	id: string;
}

export interface TreeViewLabelRenderProps extends TreeViewLabelCommonProps {}

export type TreeViewLabelProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewLabelOptions & Partial<TreeViewLabelCommonProps<ElementOf<T>>>;

/**
 * The label of the tree, it labels the `TreeView.Tree` element.
 */
export function TreeViewLabel<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, TreeViewLabelProps<T>>,
) {
	const context = useTreeViewContext();

	const defaultId = context.generateId("label");

	const mergedProps = merge({ id: defaultId }, props as TreeViewLabelProps);

	const others = omit(mergedProps, "id");

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => mergedProps.id ?? defaultId;

	createEffect(id, (id) => context.registerLabelId(id));

	return (
		<Polymorphic<TreeViewLabelRenderProps> as="span" id={id()} {...others} />
	);
}
