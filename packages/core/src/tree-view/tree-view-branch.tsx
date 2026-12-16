import { composeEventHandlers } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import * as Collapsible from "../collapsible/index.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { createRegisterId } from "../primitives/index.ts";
import { createTreeViewNode } from "./create-tree-view-node.ts";
import { useTreeViewContext } from "./tree-view-context.tsx";
import {
	TreeViewNodeContext,
	type TreeViewNodeContextValue,
	type TreeViewNodeDataSet,
} from "./tree-view-node-context.tsx";

export interface TreeViewBranchOptions<TNode = any> {
	/** The node of the collection to render. */
	node: TNode;

	/**
	 * Used to force mounting the content of the branch when more control is needed.
	 * Useful when controlling animation with SolidJS animation libraries.
	 */
	forceMount?: boolean;
}

export interface TreeViewBranchCommonProps<T extends HTMLElement = HTMLElement>
	extends Collapsible.CollapsibleRootCommonProps<T> {
	id: string;
	ref: Ref<T>;
	style: JSX.CSSProperties | string;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface TreeViewBranchRenderProps
	extends TreeViewBranchCommonProps,
		Omit<Collapsible.CollapsibleRootRenderProps, "id">,
		TreeViewNodeDataSet {
	role: "treeitem";
	tabindex: number | undefined;
	"aria-level": number;
	"aria-setsize": number | undefined;
	"aria-posinset": number | undefined;
	"aria-selected": "true" | "false" | undefined;
	"aria-checked": "true" | "false" | "mixed" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-expanded": "true" | "false" | undefined;
	"aria-busy": "true" | undefined;
	"aria-labelledby": string | undefined;
	"data-key": string | undefined;
}

export type TreeViewBranchProps<
	TNode = any,
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewBranchOptions<TNode> &
	Partial<TreeViewBranchCommonProps<ElementOf<T>>>;

/**
 * A node of the tree with children. Contains a `TreeView.BranchControl`
 * followed by a `TreeView.BranchContent`. It is the focusable treeitem.
 */
export function TreeViewBranch<TNode = any, T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TreeViewBranchProps<TNode, T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const context = useTreeViewContext<TNode>();

	const defaultId = `${context.generateId("branch")}-${createUniqueId()}`;

	const mergedProps = merge(
		{ id: defaultId },
		props as TreeViewBranchProps<TNode>,
	);

	const others = omit(
		mergedProps,
		"id",
		"ref",
		"node",
		"forceMount",
		"style",
		"onKeyDown",
		"onFocus",
	);

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => mergedProps.id ?? defaultId;

	const treeNode = createTreeViewNode<TNode>(
		{ node: () => mergedProps.node, isBranch: true },
		ref,
	);

	const childNodes = createMemo(() => {
		const collection = context.collection();
		const node = collection.getNode(treeNode.value());

		return node !== undefined ? collection.getNodeChildren(node) : [];
	});

	const defaultControlId = () => `${id()}-control`;

	// `BranchControl` registers its final id, which may be a custom one.
	// Starts at the default so the server render labels the branch too.
	const [controlId, setControlId] = createSignal<string | undefined>(
		() => defaultControlId(),
		{ ownedWrite: true },
	);

	const nodeContext: TreeViewNodeContextValue<TNode> = {
		value: treeNode.value,
		node: () => mergedProps.node,
		isBranch: () => true,
		state: treeNode.state,
		childNodes,
		controlId,
		defaultControlId,
		registerControlId: createRegisterId(setControlId),
		dataset: treeNode.dataset,
		controlHandlers: {
			onPointerDown: treeNode.onPointerDown,
			onPointerUp: treeNode.onPointerUp,
			onClick: treeNode.onClick,
			onMouseDown: treeNode.onMouseDown,
		},
	};

	return (
		<TreeViewNodeContext value={nodeContext}>
			<Collapsible.Root<
				Component<
					Omit<
						TreeViewBranchRenderProps,
						keyof Collapsible.CollapsibleRootRenderProps
					>
				>
			>
				ref={[setRef, untrack(() => mergedProps.ref)]}
				id={id()}
				open={treeNode.state().expanded}
				disabled={treeNode.state().disabled}
				forceMount={(mergedProps.forceMount ?? false) || context.forceMount()}
				style={combineStyle(treeNode.style(), mergedProps.style)}
				aria-labelledby={controlId()}
				{...treeNode.ariaProps()}
				onKeyDown={composeEventHandlers([
					mergedProps.onKeyDown,
					treeNode.onKeyDown,
				])}
				onFocus={composeEventHandlers([mergedProps.onFocus, treeNode.onFocus])}
				{...treeNode.dataset()}
				{...others}
			/>
		</TreeViewNodeContext>
	);
}
