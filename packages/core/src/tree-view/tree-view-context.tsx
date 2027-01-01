import { type Accessor, createContext, useContext } from "solid-js";

import type { TreeCheckedState, TreeCollection } from "../primitives/index.ts";
import type { SelectionManager, SelectionMode } from "../selection/index.ts";
import type { TreeVisibleCollection } from "./tree-view-visible-collection.ts";

export interface TreeViewNodeState<T = any> {
	/** The value of the node. */
	value: string;

	/** The source node. */
	node: T;

	/** The index of the node at each level, starting from the root's children. */
	indexPath: number[];

	/** The values of the ancestors of the node, followed by the node itself. */
	valuePath: string[];

	/** The 1-based depth of the node. */
	depth: number;

	/** Whether the node has children, loaded or not. */
	isBranch: boolean;

	/** Whether the node is disabled. */
	disabled: boolean;

	/** Whether the node is selected. */
	selected: boolean;

	/** Whether the node is the focused node of the tree. */
	focused: boolean;

	/** Whether the node is an expanded branch. */
	expanded: boolean;

	/** Whether the children of the node are loading. */
	loading: boolean;

	/** The checked state of the node, `false` when the tree is not checkable. */
	checked: TreeCheckedState;
}

export interface TreeViewContextValue<T = any> {
	/** The current collection, including lazily loaded children. */
	collection: Accessor<TreeCollection<T>>;

	/** The visible nodes in depth-first pre-order. */
	visibleCollection: Accessor<TreeVisibleCollection<T>>;

	/** The selection and focus manager of the tree. */
	selectionManager: Accessor<SelectionManager>;

	selectionMode: Accessor<SelectionMode>;
	checkable: Accessor<boolean>;
	expandOnClick: Accessor<boolean>;
	typeahead: Accessor<boolean>;
	forceMount: Accessor<boolean>;
	labelId: Accessor<string | undefined>;

	/** Returns whether a branch is expanded. */
	isExpanded: (value: string) => boolean;

	/** Expands the given branches, loading their children if needed. */
	expand: (...values: string[]) => void;

	/** Collapses a branch. Moves focus to it if the focused node is inside. */
	collapse: (value: string) => void;

	/** Expands or collapses a branch. */
	toggleExpanded: (value: string) => void;

	/** Expands every non-disabled branch among the siblings of a node, including itself. */
	expandSiblings: (value: string) => void;

	/** Returns whether the children of a branch are loading. */
	isLoading: (value: string) => boolean;

	/** Returns the checked state of a node. */
	getCheckedState: (value: string) => TreeCheckedState;

	/** Toggles the checked state of a node and its descendants. */
	toggleChecked: (value: string) => void;

	/** Returns the state of a node, or `undefined` if it isn't in the collection. */
	getNodeState: (node: T) => TreeViewNodeState<T> | undefined;

	/** Focuses a visible node. */
	focusNode: (value: string) => void;

	/** Whether a typeahead search is in progress, so Space belongs to the search. */
	isTypeAheadActive: () => boolean;

	/** @internal Registers the typeahead state of `TreeView.Tree`. */
	registerTypeAhead: (isActive: () => boolean) => () => void;

	registerLabelId: (id: string) => () => void;
	generateId: (part: string) => string;
}

export const TreeViewContext = createContext<TreeViewContextValue>();

export function useTreeViewContext<T = any>(): TreeViewContextValue<T> {
	const context = useContext(TreeViewContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useTreeViewContext` must be used within a `TreeView` component",
		);
	}

	return context as TreeViewContextValue<T>;
}
