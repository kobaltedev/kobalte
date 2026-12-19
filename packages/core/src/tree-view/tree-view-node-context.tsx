import type { JSX } from "@solidjs/web";
import { type Accessor, createContext, useContext } from "solid-js";

import type { TreeViewNodeState } from "./tree-view-context.tsx";

export interface TreeViewNodeDataSet {
	"data-value": string;
	"data-depth": number;
	"data-branch": string | undefined;
	"data-selected": string | undefined;
	"data-highlighted": string | undefined;
	"data-disabled": string | undefined;
	"data-expanded": string | undefined;
	"data-closed": string | undefined;
	"data-loading": string | undefined;
	"data-checked": string | undefined;
	"data-indeterminate": string | undefined;
}

/** @internal Pointer handlers a `Branch` hands to its `BranchControl`. */
export interface TreeViewBranchControlHandlers {
	onPointerDown: JSX.EventHandler<HTMLElement, PointerEvent>;
	onPointerUp: JSX.EventHandler<HTMLElement, PointerEvent>;
	onClick: JSX.EventHandler<HTMLElement, MouseEvent>;
	onMouseDown: JSX.EventHandler<HTMLElement, MouseEvent>;
}

export interface TreeViewNodeContextValue<T = any> {
	value: Accessor<string>;
	node: Accessor<T>;
	isBranch: Accessor<boolean>;
	state: Accessor<TreeViewNodeState<T>>;

	/**
	 * The children of the node in the current collection, including lazily loaded ones.
	 * Render these (keyed by value) to recurse into a branch.
	 */
	childNodes: Accessor<T[]>;

	/** The id of the `BranchControl` that labels the branch, `undefined` for items. */
	controlId: Accessor<string | undefined>;

	/** @internal The id a `BranchControl` gets when none is passed. */
	defaultControlId?: Accessor<string>;

	/** @internal Registers the id of the rendered `BranchControl`. */
	registerControlId?: (id: string) => () => void;

	dataset: Accessor<TreeViewNodeDataSet>;

	/** @internal */
	controlHandlers?: TreeViewBranchControlHandlers;
}

export const TreeViewNodeContext = createContext<TreeViewNodeContextValue>();

export function useTreeViewNodeContext<T = any>(): TreeViewNodeContextValue<T> {
	const context = useContext(TreeViewNodeContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useTreeViewNodeContext` must be used within a `TreeView.Item` or `TreeView.Branch` component",
		);
	}

	return context as TreeViewNodeContextValue<T>;
}
