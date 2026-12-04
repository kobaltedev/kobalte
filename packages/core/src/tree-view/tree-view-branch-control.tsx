import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createEffect, omit } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	type TreeViewNodeDataSet,
	useTreeViewNodeContext,
} from "./tree-view-node-context.tsx";

export interface TreeViewBranchControlOptions {}

export interface TreeViewBranchControlCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface TreeViewBranchControlRenderProps
	extends TreeViewBranchControlCommonProps,
		TreeViewNodeDataSet {}

export type TreeViewBranchControlProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewBranchControlOptions &
	Partial<TreeViewBranchControlCommonProps<ElementOf<T>>>;

/**
 * The row of a `TreeView.Branch`, clicking it selects the branch and toggles its expansion.
 * It labels the branch, so it usually contains a `TreeView.ItemText`.
 */
export function TreeViewBranchControl<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TreeViewBranchControlProps<T>>,
) {
	const nodeContext = useTreeViewNodeContext();

	const mergedProps = props as TreeViewBranchControlProps;

	const others = omit(
		mergedProps,
		"id",
		"onPointerDown",
		"onPointerUp",
		"onClick",
		"onMouseDown",
	);

	const id = () =>
		(mergedProps.id ??
			nodeContext.defaultControlId?.() ??
			nodeContext.controlId())!;

	// The branch is labelled by this element: report the final id, custom or not.
	createEffect(id, (id) => nodeContext.registerControlId?.(id));

	const handlers = nodeContext.controlHandlers;

	return (
		<Polymorphic<TreeViewBranchControlRenderProps>
			as="div"
			id={id()}
			onPointerDown={composeEventHandlers([
				mergedProps.onPointerDown,
				handlers?.onPointerDown,
			])}
			onPointerUp={composeEventHandlers([
				mergedProps.onPointerUp,
				handlers?.onPointerUp,
			])}
			onClick={composeEventHandlers([mergedProps.onClick, handlers?.onClick])}
			onMouseDown={composeEventHandlers([
				mergedProps.onMouseDown,
				handlers?.onMouseDown,
			])}
			{...nodeContext.dataset()}
			{...others}
		/>
	);
}
