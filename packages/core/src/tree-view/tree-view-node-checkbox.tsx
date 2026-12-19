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

export interface TreeViewNodeCheckboxOptions {}

export interface TreeViewNodeCheckboxCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface TreeViewNodeCheckboxRenderProps
	extends TreeViewNodeCheckboxCommonProps,
		TreeViewNodeDataSet {
	"aria-hidden": "true";
	"data-state": "checked" | "unchecked" | "indeterminate";
}

export type TreeViewNodeCheckboxProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewNodeCheckboxOptions &
	Partial<TreeViewNodeCheckboxCommonProps<ElementOf<T>>>;

/**
 * A visual checkbox for a node of a `checkable` tree. Clicking it toggles the checked
 * state of the node without selecting it. The treeitem carries `aria-checked`,
 * so the checkbox itself is hidden from assistive technologies.
 */
export function TreeViewNodeCheckbox<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, TreeViewNodeCheckboxProps<T>>,
) {
	const context = useTreeViewContext();
	const nodeContext = useTreeViewNodeContext();

	const others = omit(
		props as TreeViewNodeCheckboxProps,
		"onPointerDown",
		"onClick",
	);

	const dataState = () => {
		const checked = nodeContext.state().checked;

		return checked === "indeterminate"
			? "indeterminate"
			: checked
				? "checked"
				: "unchecked";
	};

	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, (props as TreeViewNodeCheckboxProps).onPointerDown);

		// Don't let the row select the node.
		e.stopPropagation();
	};

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, (props as TreeViewNodeCheckboxProps).onClick);

		e.stopPropagation();

		if (nodeContext.state().disabled) {
			return;
		}

		context.toggleChecked(nodeContext.value());
		context.focusNode(nodeContext.value());
	};

	return (
		<Polymorphic<TreeViewNodeCheckboxRenderProps>
			as="span"
			aria-hidden="true"
			data-state={dataState()}
			onPointerDown={onPointerDown}
			onClick={onClick}
			{...nodeContext.dataset()}
			{...others}
		/>
	);
}
