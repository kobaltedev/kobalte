/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/bfce84fee12a027d9cbc38b43e1747e3e4b4b169/packages/@react-stately/list/src/useListState.ts
 */

import { access } from "@solid-primitives/utils";
import { type Accessor, createSignal } from "solid-js";

import {
	type Collection,
	type CollectionBase,
	type CollectionNode,
	createCollection,
} from "../primitives/index.ts";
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
	const [focusedKey, setFocusedKey] = createSignal<string | undefined>(
		(prev) => {
			const items = collection();
			return prev != null && items.getItem(prev) ? prev : undefined;
		},
	);

	// Injected so the selection state owns no focused key signal of its own;
	// this derived one is the single source of truth.
	const selectionState = createMultipleSelectionState(props, {
		focusedKey: [
			focusedKey,
			(key?: string) => {
				setFocusedKey(key);
			},
		],
	});

	const selectionManager = new SelectionManager(collection, selectionState);

	return {
		collection,
		selectionManager: () => selectionManager,
	};
}
