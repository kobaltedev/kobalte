import type { ValidComponent } from "@solidjs/web";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	type TreeViewNodeDataSet,
	useTreeViewNodeContext,
} from "./tree-view-node-context.tsx";

export interface TreeViewItemTextOptions {}

export interface TreeViewItemTextCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface TreeViewItemTextRenderProps
	extends TreeViewItemTextCommonProps,
		TreeViewNodeDataSet {}

export type TreeViewItemTextProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewItemTextOptions &
	Partial<TreeViewItemTextCommonProps<ElementOf<T>>>;

/**
 * The text of a `TreeView.Item` or of a `TreeView.BranchControl`.
 */
export function TreeViewItemText<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, TreeViewItemTextProps<T>>,
) {
	const nodeContext = useTreeViewNodeContext();

	return (
		<Polymorphic<TreeViewItemTextRenderProps>
			as="span"
			{...nodeContext.dataset()}
			{...(props as TreeViewItemTextProps)}
		/>
	);
}
