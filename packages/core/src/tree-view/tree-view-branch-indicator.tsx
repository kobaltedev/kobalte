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

export interface TreeViewBranchIndicatorOptions {}

export interface TreeViewBranchIndicatorCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface TreeViewBranchIndicatorRenderProps
	extends TreeViewBranchIndicatorCommonProps,
		TreeViewNodeDataSet {
	"aria-hidden": "true";
}

export type TreeViewBranchIndicatorProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewBranchIndicatorOptions &
	Partial<TreeViewBranchIndicatorCommonProps<ElementOf<T>>>;

/**
 * A visual indicator of the expanded state of a `TreeView.Branch`, e.g. a chevron.
 * Style it with `data-expanded`, `data-closed` and `data-loading`.
 */
export function TreeViewBranchIndicator<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TreeViewBranchIndicatorProps<T>>,
) {
	const nodeContext = useTreeViewNodeContext();

	return (
		<Polymorphic<TreeViewBranchIndicatorRenderProps>
			as="div"
			aria-hidden="true"
			{...nodeContext.dataset()}
			{...(props as TreeViewBranchIndicatorProps)}
		/>
	);
}
