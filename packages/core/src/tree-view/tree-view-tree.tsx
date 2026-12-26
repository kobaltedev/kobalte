import { callHandler, composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createSignal,
	merge,
	omit,
	onCleanup,
	type Ref,
	untrack,
} from "solid-js";

import { getElementDirection } from "../i18n/get-element-direction.ts";
import { createCollator, useLocale } from "../i18n/index.tsx";
import { ListKeyboardDelegate } from "../list/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createSelectableCollection } from "../selection/index.ts";
import { useTreeViewContext } from "./tree-view-context.tsx";

export interface TreeViewTreeOptions {}

export interface TreeViewTreeCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	"aria-labelledby": string | undefined;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocusIn: JSX.EventHandlerUnion<T, FocusEvent>;
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface TreeViewTreeRenderProps extends TreeViewTreeCommonProps {
	role: "tree";
	tabindex: number | undefined;
	"aria-multiselectable": "true" | undefined;
}

export type TreeViewTreeProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewTreeOptions & Partial<TreeViewTreeCommonProps<ElementOf<T>>>;

function isEditableTarget(target: EventTarget | null) {
	if (!(target instanceof HTMLElement)) {
		return false;
	}

	return (
		target.isContentEditable ||
		target.tagName === "INPUT" ||
		target.tagName === "TEXTAREA" ||
		target.tagName === "SELECT"
	);
}

/**
 * The tree element, contains the top-level `TreeView.Item` and `TreeView.Branch` nodes.
 * Handles keyboard navigation and focus management.
 */
export function TreeViewTree<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TreeViewTreeProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const context = useTreeViewContext();

	const defaultId = context.generateId("tree");

	const mergedProps = merge({ id: defaultId }, props as TreeViewTreeProps);

	const others = omit(
		mergedProps,
		"id",
		"ref",
		"aria-labelledby",
		"onKeyDown",
		"onMouseDown",
		"onFocusIn",
		"onFocusOut",
	);

	const { direction: localeDirection } = useLocale();

	const collator = createCollator({ usage: "search", sensitivity: "base" });

	const delegate = new ListKeyboardDelegate(
		context.visibleCollection,
		ref,
		collator,
	);

	const selectableCollection = createSelectableCollection(
		{
			selectionManager: () => context.selectionManager(),
			keyboardDelegate: delegate,
			disallowTypeAhead: () => !context.typeahead(),
			disallowEmptySelection: () =>
				context.selectionManager().disallowEmptySelection(),
		},
		ref,
	);

	// Lets the nodes leave Space to the typeahead while a search is in progress.
	onCleanup(
		context.registerTypeAhead(() => selectableCollection.isTypeAheadActive()),
	);

	// Moves focus like the arrow keys handled by `createSelectableCollection` do,
	// selecting the node when selection follows focus.
	const navigateTo = (value: string) => {
		const manager = context.selectionManager();

		context.focusNode(value);

		if (manager.selectionBehavior() === "replace") {
			manager.replaceSelection(value);
		}
	};

	const focusFirstChild = (value: string) => {
		const collection = context.collection();
		const firstChild = collection
			.getChildValues(value)
			.find((child) => !collection.getEntry(child)?.disabled);

		if (firstChild !== undefined) {
			navigateTo(firstChild);
		}
	};

	/**
	 * Handles the tree-specific keys. Returns `true` if the event was handled.
	 */
	const handleTreeKey = (e: KeyboardEvent) => {
		const manager = context.selectionManager();
		const focusedKey = manager.focusedKey();

		if (focusedKey == null) {
			return false;
		}

		const collection = context.collection();
		const entry = collection.getEntry(focusedKey);

		if (!entry) {
			return false;
		}

		// Arrow keys follow the visual layout, so a `dir` attribute on the tree
		// or an ancestor wins over the locale's direction.
		const isRTL = getElementDirection(ref(), localeDirection()) === "rtl";
		const expandKey = isRTL ? "ArrowLeft" : "ArrowRight";
		const collapseKey = isRTL ? "ArrowRight" : "ArrowLeft";

		switch (e.key) {
			case expandKey: {
				e.preventDefault();

				if (!entry.isBranch || entry.disabled) {
					return true;
				}

				if (context.isExpanded(focusedKey)) {
					focusFirstChild(focusedKey);
				} else {
					context.expand(focusedKey);
				}

				return true;
			}
			case collapseKey: {
				e.preventDefault();

				if (
					entry.isBranch &&
					!entry.disabled &&
					context.isExpanded(focusedKey)
				) {
					context.collapse(focusedKey);
				} else if (
					entry.parentValue !== undefined &&
					!collection.getEntry(entry.parentValue)?.disabled
				) {
					navigateTo(entry.parentValue);
				}

				return true;
			}
			case "*": {
				e.preventDefault();
				context.expandSiblings(focusedKey);

				return true;
			}
		}

		return false;
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		callHandler(e, mergedProps.onKeyDown);

		if (
			e.defaultPrevented ||
			e.isComposing ||
			isEditableTarget(e.target) ||
			!e.currentTarget.contains(e.target as Node)
		) {
			return;
		}

		if (handleTreeKey(e)) {
			return;
		}

		callHandler(e, selectableCollection.onKeyDown);
	};

	return (
		<Polymorphic<TreeViewTreeRenderProps>
			as="div"
			ref={[setRef, untrack(() => mergedProps.ref)]}
			id={mergedProps.id ?? defaultId}
			role="tree"
			tabindex={selectableCollection.tabIndex()}
			aria-labelledby={mergedProps["aria-labelledby"] ?? context.labelId()}
			aria-multiselectable={
				context.selectionMode() === "multiple" ? "true" : undefined
			}
			onKeyDown={onKeyDown}
			onMouseDown={composeEventHandlers([
				mergedProps.onMouseDown,
				selectableCollection.onMouseDown,
			])}
			onFocusIn={composeEventHandlers([
				mergedProps.onFocusIn,
				selectableCollection.onFocusIn,
			])}
			onFocusOut={composeEventHandlers([
				mergedProps.onFocusOut,
				selectableCollection.onFocusOut,
			])}
			{...others}
		/>
	);
}
