import { composeEventHandlers } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createTreeViewNode } from "./create-tree-view-node.ts";
import { useTreeViewContext } from "./tree-view-context.tsx";
import {
	TreeViewNodeContext,
	type TreeViewNodeContextValue,
	type TreeViewNodeDataSet,
} from "./tree-view-node-context.tsx";

export interface TreeViewItemOptions<TNode = any> {
	/** The node of the collection to render. */
	node: TNode;
}

export interface TreeViewItemCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	style: JSX.CSSProperties | string;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface TreeViewItemRenderProps
	extends TreeViewItemCommonProps,
		TreeViewNodeDataSet {
	role: "treeitem";
	tabindex: number | undefined;
	"aria-level": number;
	"aria-setsize": number | undefined;
	"aria-posinset": number | undefined;
	"aria-selected": "true" | "false" | undefined;
	"aria-checked": "true" | "false" | "mixed" | undefined;
	"aria-disabled": "true" | undefined;
	"data-key": string | undefined;
}

export type TreeViewItemProps<
	TNode = any,
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewItemOptions<TNode> & Partial<TreeViewItemCommonProps<ElementOf<T>>>;

/**
 * A leaf node of the tree, i.e. a node without children.
 */
export function TreeViewItem<TNode = any, T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TreeViewItemProps<TNode, T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const context = useTreeViewContext<TNode>();

	const defaultId = `${context.generateId("item")}-${createUniqueId()}`;

	const mergedProps = merge(
		{ id: defaultId },
		props as TreeViewItemProps<TNode>,
	);

	const others = omit(
		mergedProps,
		"id",
		"ref",
		"node",
		"style",
		"onPointerDown",
		"onPointerUp",
		"onClick",
		"onKeyDown",
		"onMouseDown",
		"onFocus",
	);

	const treeNode = createTreeViewNode<TNode>(
		{ node: () => mergedProps.node, isBranch: false },
		ref,
	);

	const childNodes = createMemo(() => {
		const collection = context.collection();
		const node = collection.getNode(treeNode.value());

		return node !== undefined ? collection.getNodeChildren(node) : [];
	});

	const nodeContext: TreeViewNodeContextValue<TNode> = {
		value: treeNode.value,
		node: () => mergedProps.node,
		isBranch: () => false,
		state: treeNode.state,
		childNodes,
		controlId: () => undefined,
		dataset: treeNode.dataset,
	};

	return (
		<TreeViewNodeContext value={nodeContext}>
			<Polymorphic<TreeViewItemRenderProps>
				as="div"
				ref={[setRef, untrack(() => mergedProps.ref)]}
				id={mergedProps.id ?? defaultId}
				style={combineStyle(treeNode.style(), mergedProps.style)}
				{...treeNode.ariaProps()}
				onPointerDown={composeEventHandlers([
					mergedProps.onPointerDown,
					treeNode.onPointerDown,
				])}
				onPointerUp={composeEventHandlers([
					mergedProps.onPointerUp,
					treeNode.onPointerUp,
				])}
				onClick={composeEventHandlers([mergedProps.onClick, treeNode.onClick])}
				onKeyDown={composeEventHandlers([
					mergedProps.onKeyDown,
					treeNode.onKeyDown,
				])}
				onMouseDown={composeEventHandlers([
					mergedProps.onMouseDown,
					treeNode.onMouseDown,
				])}
				onFocus={composeEventHandlers([mergedProps.onFocus, treeNode.onFocus])}
				{...treeNode.dataset()}
				{...others}
			/>
		</TreeViewNodeContext>
	);
}
