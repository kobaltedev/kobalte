import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { omit } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useTreeViewContext } from "./tree-view-context.tsx";
import {
	type TreeViewNodeDataSet,
	useTreeViewNodeContext,
} from "./tree-view-node-context.tsx";

export interface TreeViewBranchTriggerOptions {}

export interface TreeViewBranchTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface TreeViewBranchTriggerRenderProps
	extends TreeViewBranchTriggerCommonProps,
		TreeViewNodeDataSet {
	"aria-hidden": "true";
}

export type TreeViewBranchTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewBranchTriggerOptions &
	Partial<TreeViewBranchTriggerCommonProps<ElementOf<T>>>;

/**
 * Toggles the expansion of its `TreeView.Branch` without selecting it, e.g. a chevron.
 * It is hidden from assistive technologies: keyboard users expand with the arrow keys.
 */
export function TreeViewBranchTrigger<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TreeViewBranchTriggerProps<T>>,
) {
	const context = useTreeViewContext();
	const nodeContext = useTreeViewNodeContext();

	const others = omit(
		props as TreeViewBranchTriggerProps,
		"onPointerDown",
		"onClick",
	);

	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, (props as TreeViewBranchTriggerProps).onPointerDown);

		// Don't let the `BranchControl` select the branch.
		e.stopPropagation();
	};

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, (props as TreeViewBranchTriggerProps).onClick);

		e.stopPropagation();

		if (nodeContext.state().disabled) {
			return;
		}

		context.focusNode(nodeContext.value());
		context.toggleExpanded(nodeContext.value());
	};

	return (
		<Polymorphic<TreeViewBranchTriggerRenderProps>
			as="div"
			aria-hidden="true"
			onPointerDown={onPointerDown}
			onClick={onClick}
			{...nodeContext.dataset()}
			{...others}
		/>
	);
}
