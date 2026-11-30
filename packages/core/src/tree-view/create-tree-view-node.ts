import { callHandler } from "@kobalte/utils";
import type { JSX } from "@solidjs/web";
import { type Accessor, createMemo, flush } from "solid-js";

import { createSelectableItem } from "../selection/index.ts";
import {
	type TreeViewNodeState,
	useTreeViewContext,
} from "./tree-view-context.tsx";
import type { TreeViewNodeDataSet } from "./tree-view-node-context.tsx";

interface CreateTreeViewNodeProps<T> {
	/** The source node. */
	node: Accessor<T>;

	/** Whether the node is rendered with `TreeView.Branch`. */
	isBranch: boolean;
}

/**
 * Shared state, ARIA and interactions of a `TreeView.Item` or `TreeView.Branch`.
 * @internal
 */
export function createTreeViewNode<T>(
	props: CreateTreeViewNodeProps<T>,
	ref: Accessor<HTMLElement | undefined>,
) {
	const context = useTreeViewContext<T>();

	const value = createMemo(() =>
		context.collection().nodeToValue(props.node()),
	);

	const state = createMemo((): TreeViewNodeState<T> => {
		const nodeState = context.getNodeState(props.node());

		if (nodeState) {
			return nodeState;
		}

		// The node is not part of the collection (yet): render it inert.
		return {
			value: value(),
			node: props.node(),
			indexPath: [],
			valuePath: [value()],
			depth: 1,
			isBranch: props.isBranch,
			disabled: true,
			selected: false,
			focused: false,
			expanded: false,
			loading: false,
			checked: false,
		};
	});

	const entry = () => context.collection().getEntry(value());

	const selectableItem = createSelectableItem(
		{
			key: value,
			selectionManager: () => context.selectionManager(),
			disabled: () => state().disabled,
		},
		ref,
	);

	const dataset = createMemo(
		(): TreeViewNodeDataSet => ({
			"data-value": value(),
			"data-depth": state().depth,
			"data-branch": props.isBranch ? "" : undefined,
			"data-selected": state().selected ? "" : undefined,
			"data-highlighted": state().focused ? "" : undefined,
			"data-disabled": state().disabled ? "" : undefined,
			"data-expanded": props.isBranch && state().expanded ? "" : undefined,
			"data-closed": props.isBranch && !state().expanded ? "" : undefined,
			"data-loading": state().loading ? "" : undefined,
			"data-checked": state().checked === true ? "" : undefined,
			"data-indeterminate":
				state().checked === "indeterminate" ? "" : undefined,
		}),
	);

	const style = (): JSX.CSSProperties => ({
		"--kb-tree-view-depth": String(state().depth),
	});

	const ariaSelected = () => {
		if (
			context.selectionMode() === "none" ||
			context.checkable() ||
			state().disabled
		) {
			return undefined;
		}

		return state().selected ? ("true" as const) : ("false" as const);
	};

	const ariaChecked = () => {
		if (!context.checkable()) {
			return undefined;
		}

		const checked = state().checked;

		return checked === "indeterminate"
			? ("mixed" as const)
			: checked
				? ("true" as const)
				: ("false" as const);
	};

	const ariaProps = () => ({
		role: "treeitem" as const,
		"aria-level": state().depth,
		"aria-setsize": entry()?.setSize,
		"aria-posinset": entry() ? entry()!.index + 1 : undefined,
		"aria-selected": ariaSelected(),
		"aria-checked": ariaChecked(),
		"aria-disabled": state().disabled ? ("true" as const) : undefined,
		"aria-expanded": props.isBranch
			? state().expanded
				? ("true" as const)
				: ("false" as const)
			: undefined,
		"aria-busy": state().loading ? ("true" as const) : undefined,
		tabindex: selectableItem.tabIndex(),
		"data-key": selectableItem.dataKey(),
	});

	const toggleBranch = () => {
		if (props.isBranch && context.expandOnClick() && !state().disabled) {
			context.toggleExpanded(value());
		}
	};

	/* -----------------------------------------------------------------------------
	 * Handlers of the focusable treeitem element
	 * ---------------------------------------------------------------------------*/

	const onKeyDown: JSX.EventHandler<HTMLElement, KeyboardEvent> = (e) => {
		// Treeitems are nested: only handle keys pressed on this node, not on a descendant.
		if (e.target !== e.currentTarget || e.defaultPrevented) {
			return;
		}

		if (e.key === "Enter") {
			e.preventDefault();
			callHandler(e, selectableItem.onKeyDown);
			toggleBranch();
		} else if (e.key === " ") {
			// While a typeahead search is in progress, Space is part of the search:
			// leave it to the tree's handler.
			if (context.isTypeAheadActive()) {
				return;
			}

			e.preventDefault();

			if (context.checkable()) {
				if (!state().disabled) {
					context.toggleChecked(value());
				}
			} else {
				callHandler(e, selectableItem.onKeyDown);
			}
		}
	};

	const onFocus: JSX.EventHandler<HTMLElement, FocusEvent> = (e) => {
		// Flush so the tree's `focusin` handler, which runs right after, sees the focused key.
		flush(() => selectableItem.onFocus(e));
	};

	/* -----------------------------------------------------------------------------
	 * Pointer handlers of the row (the treeitem itself, or `BranchControl`)
	 * ---------------------------------------------------------------------------*/

	const onPointerDown: JSX.EventHandler<HTMLElement, PointerEvent> = (e) => {
		callHandler(e, selectableItem.onPointerDown);
	};

	const onPointerUp: JSX.EventHandler<HTMLElement, PointerEvent> = (e) => {
		callHandler(e, selectableItem.onPointerUp);
	};

	const onClick: JSX.EventHandler<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, selectableItem.onClick);

		if (state().disabled) {
			return;
		}

		context.focusNode(value());
		toggleBranch();
	};

	const onMouseDown: JSX.EventHandler<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, selectableItem.onMouseDown);
	};

	return {
		value,
		state,
		dataset,
		style,
		ariaProps,
		onKeyDown,
		onFocus,
		onPointerDown,
		onPointerUp,
		onClick,
		onMouseDown,
	};
}
