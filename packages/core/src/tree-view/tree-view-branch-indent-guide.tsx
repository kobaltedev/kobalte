import type { ValidComponent } from "@solidjs/web";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useTreeViewNodeContext } from "./tree-view-node-context.tsx";

export interface TreeViewBranchIndentGuideOptions {}

export interface TreeViewBranchIndentGuideCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface TreeViewBranchIndentGuideRenderProps
	extends TreeViewBranchIndentGuideCommonProps {
	"aria-hidden": "true";
	"data-depth": number;
}

export type TreeViewBranchIndentGuideProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewBranchIndentGuideOptions &
	Partial<TreeViewBranchIndentGuideCommonProps<ElementOf<T>>>;

/**
 * A decorative line along the children of a `TreeView.Branch`.
 * It should be rendered inside a `TreeView.BranchContent`.
 */
export function TreeViewBranchIndentGuide<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TreeViewBranchIndentGuideProps<T>>,
) {
	const nodeContext = useTreeViewNodeContext();

	return (
		<Polymorphic<TreeViewBranchIndentGuideRenderProps>
			as="div"
			aria-hidden="true"
			data-depth={nodeContext.state().depth}
			{...(props as TreeViewBranchIndentGuideProps)}
		/>
	);
}
