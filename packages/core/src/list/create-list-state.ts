/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/bfce84fee12a027d9cbc38b43e1747e3e4b4b169/packages/@react-stately/list/src/useListState.ts
 */

import { access } from "@solid-primitives/utils";
import { type Accessor, createMemo, createSignal } from "solid-js";

import {
	type Collection,
	type CollectionBase,
	type CollectionNode,
	createCollection,
} from "../primitives/create-collection/index.ts";
import {
	type CreateMultipleSelectionStateProps,
	createMultipleSelectionState,
	SelectionManager,
} from "../selection/index.ts";
import { ListCollection } from "./list-collection.ts";

export interface CreateListStateProps
	extends CollectionBase,
		CreateMultipleSelectionStateProps {
	/** Filter function to generate a filtered list of nodes. */
	filter?: (nodes: Iterable<CollectionNode>) => Iterable<CollectionNode>;

	/**
	 * A key for the focused key to follow, derived by the caller (e.g. the
	 * selected key). The focused key takes `key` when it has none, and each
	 * time this returns a new object whose `follow` is true. `setFocusedKey`
	 * still wins until the next new object.
	 */
	focusTarget?: Accessor<FocusTarget | undefined>;
}

export interface FocusTarget {
	/** The key to focus. */
	key: string | undefined;

	/** Whether the focused key moves to `key` now, not only when it has none. */
	follow: boolean;
}

export interface ListState {
	/** A collection of items in the list. */
	collection: Accessor<Collection<CollectionNode>>;

	/** A selection manager to read and update multiple selection state. */
	selectionManager: Accessor<SelectionManager>;
}

/**
 * Provides state management for list-like components.
 * Handles building a collection of items from props, and manages multiple selection state.
 */
export function createListState(props: CreateListStateProps): ListState {
	const factory = (nodes: Iterable<CollectionNode>) => {
		return props.filter
			? new ListCollection(props.filter(nodes))
			: new ListCollection(nodes);
	};

	const collection = createCollection(
		{
			dataSource: () => access(props.dataSource),
			getKey: () => access(props.getKey),
			getTextValue: () => access(props.getTextValue),
			getDisabled: () => access(props.getDisabled),
			getSectionChildren: () => access(props.getSectionChildren),
			factory,
		},
		[() => props.filter],
	);

	// The focused key is derived from the collection: when the collection
	// changes, a key whose item has left it resets to `undefined`. The reset
	// sticks (the key does not come back with its item) because each
	// recomputation starts from the current value, including one set through
	// `setFocusedKey`.
	//
	// With a `focusTarget`, the same computation applies it. The signal keeps
	// the last target it applied next to the key, so a new target is told
	// apart from a collection change without any outside state.
	const [focus, setFocus] = createSignal<FocusState>(
		(prev) => {
			const items = collection();
			const target = props.focusTarget?.();
			const kept =
				prev?.key != null && items.getItem(prev.key) ? prev.key : undefined;
			const moved = target != null && target !== prev?.target && target.follow;
			return { key: moved || kept == null ? target?.key : kept, target };
		},
		{ equals: (a, b) => a.key === b.key && a.target === b.target },
	);

	const focusedKey = createMemo(() => focus().key);

	// Injected so the selection state owns no focused key signal of its own;
	// this derived one is the single source of truth.
	const selectionState = createMultipleSelectionState(props, {
		focusedKey: [
			focusedKey,
			(key?: string) => {
				setFocus((prev) => ({ key, target: prev.target }));
			},
		],
	});

	const selectionManager = new SelectionManager(collection, selectionState);

	return {
		collection,
		selectionManager: () => selectionManager,
	};
}

interface FocusState {
	key: string | undefined;
	target: FocusTarget | undefined;
}
