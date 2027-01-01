import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import * as Collapsible from "../collapsible/index.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import {
	type TreeViewNodeDataSet,
	useTreeViewNodeContext,
} from "./tree-view-node-context.tsx";

export interface TreeViewBranchContentOptions {}

export interface TreeViewBranchContentCommonProps<
	T extends HTMLElement = HTMLElement,
> extends Collapsible.CollapsibleContentCommonProps<T> {
	style: JSX.CSSProperties | string;
}

export interface TreeViewBranchContentRenderProps
	extends TreeViewBranchContentCommonProps,
		Omit<Collapsible.CollapsibleContentRenderProps, "style">,
		TreeViewNodeDataSet {
	role: "group";
}

export type TreeViewBranchContentProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewBranchContentOptions &
	Partial<TreeViewBranchContentCommonProps<ElementOf<T>>>;

/**
 * Contains the child nodes of a `TreeView.Branch`, rendered when it is expanded.
 */
export function TreeViewBranchContent<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TreeViewBranchContentProps<T>>,
) {
	const nodeContext = useTreeViewNodeContext();

	const others = omit(props as TreeViewBranchContentProps, "style");

	return (
		<Collapsible.Content<
			Component<
				Omit<
					TreeViewBranchContentRenderProps,
					keyof Collapsible.CollapsibleContentRenderProps
				>
			>
		>
			role="group"
			style={combineStyle(
				{
					"--kb-tree-view-content-height":
						"var(--kb-collapsible-content-height)",
					"--kb-tree-view-content-width": "var(--kb-collapsible-content-width)",
				},
				(props as TreeViewBranchContentProps).style,
			)}
			{...nodeContext.dataset()}
			{...others}
		/>
	);
}
