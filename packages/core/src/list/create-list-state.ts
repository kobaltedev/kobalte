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

	/**
	 * Derives the focused key in the same computation that keeps it in sync
	 * with the collection. Receives the current focused key (or `undefined`
	 * when it is unset or its item left the collection) and returns the key
	 * to use. Lets a caller make the focused key follow other state without
	 * an effect that writes it.
	 */
	resolveFocusedKey?: (
		key: string | undefined,
		collection: Collection<CollectionNode>,
	) => string | undefined;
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
export function createListState(
	props: CreateListStateProps,
	collection: Accessor<Collection<CollectionNode>> = createListCollection(
		props,
	),
): ListState {
	// The focused key is derived from the collection: when the collection
	// changes, a key whose item has left it resets to `undefined`. The reset
	// sticks (the key does not come back with its item) because each
	// recomputation starts from the current value, including one set through
	// `setFocusedKey`.
	const [focusedKey, setFocusedKey] = createSignal<string | undefined>(
		(prev) => {
			const items = collection();
			const kept = prev != null && items.getItem(prev) ? prev : undefined;
			return props.resolveFocusedKey
				? props.resolveFocusedKey(kept, items)
				: kept;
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

/**
 * Builds the collection of a list from its props. `createListState` calls it
 * unless it is given a collection, so a caller can derive state from the
 * collection before the selection state is created.
 */
export function createListCollection(
	props: CollectionBase & Pick<CreateListStateProps, "filter">,
): Accessor<Collection<CollectionNode>> {
	const factory = (nodes: Iterable<CollectionNode>) => {
		return props.filter
			? new ListCollection(props.filter(nodes))
			: new ListCollection(nodes);
	};

	return createCollection(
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
}
