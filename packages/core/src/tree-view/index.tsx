import {
	TreeViewBranch as Branch,
	type TreeViewBranchCommonProps,
	type TreeViewBranchOptions,
	type TreeViewBranchProps,
	type TreeViewBranchRenderProps,
} from "./tree-view-branch.tsx";
import {
	TreeViewBranchContent as BranchContent,
	type TreeViewBranchContentCommonProps,
	type TreeViewBranchContentOptions,
	type TreeViewBranchContentProps,
	type TreeViewBranchContentRenderProps,
} from "./tree-view-branch-content.tsx";
import {
	TreeViewBranchControl as BranchControl,
	type TreeViewBranchControlCommonProps,
	type TreeViewBranchControlOptions,
	type TreeViewBranchControlProps,
	type TreeViewBranchControlRenderProps,
} from "./tree-view-branch-control.tsx";
import {
	TreeViewBranchIndentGuide as BranchIndentGuide,
	type TreeViewBranchIndentGuideCommonProps,
	type TreeViewBranchIndentGuideOptions,
	type TreeViewBranchIndentGuideProps,
	type TreeViewBranchIndentGuideRenderProps,
} from "./tree-view-branch-indent-guide.tsx";
import {
	TreeViewBranchIndicator as BranchIndicator,
	type TreeViewBranchIndicatorCommonProps,
	type TreeViewBranchIndicatorOptions,
	type TreeViewBranchIndicatorProps,
	type TreeViewBranchIndicatorRenderProps,
} from "./tree-view-branch-indicator.tsx";
import {
	TreeViewBranchTrigger as BranchTrigger,
	type TreeViewBranchTriggerCommonProps,
	type TreeViewBranchTriggerOptions,
	type TreeViewBranchTriggerProps,
	type TreeViewBranchTriggerRenderProps,
} from "./tree-view-branch-trigger.tsx";
import {
	TreeViewItem as Item,
	type TreeViewItemCommonProps,
	type TreeViewItemOptions,
	type TreeViewItemProps,
	type TreeViewItemRenderProps,
} from "./tree-view-item.tsx";
import {
	TreeViewItemIndicator as ItemIndicator,
	type TreeViewItemIndicatorCommonProps,
	type TreeViewItemIndicatorOptions,
	type TreeViewItemIndicatorProps,
	type TreeViewItemIndicatorRenderProps,
} from "./tree-view-item-indicator.tsx";
import {
	TreeViewItemText as ItemText,
	type TreeViewItemTextCommonProps,
	type TreeViewItemTextOptions,
	type TreeViewItemTextProps,
	type TreeViewItemTextRenderProps,
} from "./tree-view-item-text.tsx";
import {
	TreeViewLabel as Label,
	type TreeViewLabelCommonProps,
	type TreeViewLabelOptions,
	type TreeViewLabelProps,
	type TreeViewLabelRenderProps,
} from "./tree-view-label.tsx";
import {
	TreeViewNodeCheckbox as NodeCheckbox,
	type TreeViewNodeCheckboxCommonProps,
	type TreeViewNodeCheckboxOptions,
	type TreeViewNodeCheckboxProps,
	type TreeViewNodeCheckboxRenderProps,
} from "./tree-view-node-checkbox.tsx";
import {
	TreeViewRoot as Root,
	type TreeViewLoadChildrenCompleteDetails,
	type TreeViewLoadChildrenDetails,
	type TreeViewRootCommonProps,
	type TreeViewRootOptions,
	type TreeViewRootProps,
	type TreeViewRootRenderProps,
} from "./tree-view-root.tsx";
import {
	TreeViewTree as Tree,
	type TreeViewTreeCommonProps,
	type TreeViewTreeOptions,
	type TreeViewTreeProps,
	type TreeViewTreeRenderProps,
} from "./tree-view-tree.tsx";

export type {
	TreeViewBranchCommonProps,
	TreeViewBranchContentCommonProps,
	TreeViewBranchContentOptions,
	TreeViewBranchContentProps,
	TreeViewBranchContentRenderProps,
	TreeViewBranchControlCommonProps,
	TreeViewBranchControlOptions,
	TreeViewBranchControlProps,
	TreeViewBranchControlRenderProps,
	TreeViewBranchIndentGuideCommonProps,
	TreeViewBranchIndentGuideOptions,
	TreeViewBranchIndentGuideProps,
	TreeViewBranchIndentGuideRenderProps,
	TreeViewBranchIndicatorCommonProps,
	TreeViewBranchIndicatorOptions,
	TreeViewBranchIndicatorProps,
	TreeViewBranchIndicatorRenderProps,
	TreeViewBranchOptions,
	TreeViewBranchProps,
	TreeViewBranchRenderProps,
	TreeViewBranchTriggerCommonProps,
	TreeViewBranchTriggerOptions,
	TreeViewBranchTriggerProps,
	TreeViewBranchTriggerRenderProps,
	TreeViewItemCommonProps,
	TreeViewItemIndicatorCommonProps,
	TreeViewItemIndicatorOptions,
	TreeViewItemIndicatorProps,
	TreeViewItemIndicatorRenderProps,
	TreeViewItemOptions,
	TreeViewItemProps,
	TreeViewItemRenderProps,
	TreeViewItemTextCommonProps,
	TreeViewItemTextOptions,
	TreeViewItemTextProps,
	TreeViewItemTextRenderProps,
	TreeViewLabelCommonProps,
	TreeViewLabelOptions,
	TreeViewLabelProps,
	TreeViewLabelRenderProps,
	TreeViewLoadChildrenCompleteDetails,
	TreeViewLoadChildrenDetails,
	TreeViewNodeCheckboxCommonProps,
	TreeViewNodeCheckboxOptions,
	TreeViewNodeCheckboxProps,
	TreeViewNodeCheckboxRenderProps,
	TreeViewRootCommonProps,
	TreeViewRootOptions,
	TreeViewRootProps,
	TreeViewRootRenderProps,
	TreeViewTreeCommonProps,
	TreeViewTreeOptions,
	TreeViewTreeProps,
	TreeViewTreeRenderProps,
};

export {
	Branch,
	BranchContent,
	BranchControl,
	BranchIndentGuide,
	BranchIndicator,
	BranchTrigger,
	Item,
	ItemIndicator,
	ItemText,
	Label,
	NodeCheckbox,
	Root,
	Tree,
};

export const TreeView = Object.assign(Root, {
	Label,
	Tree,
	Item,
	ItemText,
	ItemIndicator,
	Branch,
	BranchControl,
	BranchTrigger,
	BranchIndicator,
	BranchContent,
	BranchIndentGuide,
	NodeCheckbox,
});

export {
	createTreeCollection,
	type TreeCheckedState,
	TreeCollection,
	type TreeCollectionOptions,
	type TreeDescendantOptions,
	type TreeNodeEntry,
	type TreeVisitResult,
} from "../primitives/create-tree-collection/index.ts";
export {
	type TreeViewContextValue,
	type TreeViewNodeState,
	useTreeViewContext,
} from "./tree-view-context.tsx";
export {
	type TreeViewNodeContextValue,
	type TreeViewNodeDataSet,
	useTreeViewNodeContext,
} from "./tree-view-node-context.tsx";
export { TreeVisibleCollection } from "./tree-view-visible-collection.ts";
