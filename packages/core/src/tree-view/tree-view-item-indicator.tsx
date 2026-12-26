import type { ValidComponent } from "@solidjs/web";
import { omit, Show } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	type TreeViewNodeDataSet,
	useTreeViewNodeContext,
} from "./tree-view-node-context.tsx";

export interface TreeViewItemIndicatorOptions {
	/**
	 * Used to force mounting when more control is needed.
	 * Useful when controlling animation with SolidJS animation libraries.
	 */
	forceMount?: boolean;
}

export interface TreeViewItemIndicatorCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface TreeViewItemIndicatorRenderProps
	extends TreeViewItemIndicatorCommonProps,
		TreeViewNodeDataSet {
	"aria-hidden": "true";
}

export type TreeViewItemIndicatorProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewItemIndicatorOptions &
	Partial<TreeViewItemIndicatorCommonProps<ElementOf<T>>>;

/**
 * The visual indicator rendered when the node is selected.
 * Used in a `TreeView.Item` or a `TreeView.BranchControl`.
 */
export function TreeViewItemIndicator<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TreeViewItemIndicatorProps<T>>,
) {
	const nodeContext = useTreeViewNodeContext();

	const others = omit(props as TreeViewItemIndicatorProps, "forceMount");

	return (
		<Show
			when={
				(props as TreeViewItemIndicatorProps).forceMount ||
				nodeContext.state().selected
			}
		>
			<Polymorphic<TreeViewItemIndicatorRenderProps>
				as="div"
				aria-hidden="true"
				{...nodeContext.dataset()}
				{...others}
			/>
		</Show>
	);
}
