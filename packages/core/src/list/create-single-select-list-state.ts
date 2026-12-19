/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/8f2f2acb3d5850382ebe631f055f88c704aa7d17/packages/@react-stately/list/src/useSingleSelectListState.ts
 */

import { createControllableSignal } from "@solid-primitives/controlled-signal";
import { access } from "@solid-primitives/utils";
import { type Accessor, createMemo, merge, omit } from "solid-js";
import type {
	CollectionBase,
	CollectionNode,
} from "../primitives/create-collection/index.ts";
import type { SingleSelection } from "../selection/index.ts";
import {
	type CreateListStateProps,
	createListState,
	type ListState,
} from "./create-list-state.ts";

export interface CreateSingleSelectListStateProps
	extends CollectionBase,
		Omit<SingleSelection, "disallowEmptySelection"> {
	/** Filter function to generate a filtered list of nodes. */
	filter?: (nodes: Iterable<CollectionNode>) => Iterable<CollectionNode>;

	/** A key for the focused key to follow, see `CreateListStateProps`. */
	focusTarget?: CreateListStateProps["focusTarget"];
}

export interface SingleSelectListState extends ListState {
	/** The value of the currently selected item. */
	selectedItem: Accessor<CollectionNode | undefined>;

	/** The key for the currently selected item. */
	selectedKey: Accessor<string | undefined>;

	/** Sets the selected key. */
	setSelectedKey(key: string): void;
}

/**
 * Provides state management for list-like components with single selection.
 * Handles building a collection of items from props, and manages selection state.
 */
export function createSingleSelectListState(
	props: CreateSingleSelectListStateProps,
): SingleSelectListState {
	const [selectedKey, setSelectedKey] = createControllableSignal<string>({
		value: () => access(props.selectedKey),
		defaultValue: () => access(props.defaultSelectedKey),
		onChange: (value) => props.onSelectionChange?.(value),
	});

	const selectedKeys = createMemo(() => {
		const selection = selectedKey();
		return selection != null ? [selection] : [];
	});

	const defaultCreateListStateProps = omit(props, "onSelectionChange");

	const createListStateProps = merge(defaultCreateListStateProps, {
		selectionMode: "single",
		disallowEmptySelection: true,
		allowDuplicateSelectionEvents: true,
		selectedKeys,
		onSelectionChange: (keys: Set<string>) => {
			const key = (keys as Set<string>).values().next().value;
			if (key === undefined) {
				return;
			}

			// Always fire onSelectionChange, even if the key is the same
			// as the current key (createControllableSignal does not).
			if (key === selectedKey()) {
				props.onSelectionChange?.(key);
			}

			setSelectedKey(key);
		},
	} as Partial<CreateListStateProps>);

	const { collection, selectionManager } =
		createListState(createListStateProps);

	const selectedItem = createMemo(() => {
		const selection = selectedKey();
		return selection != null ? collection().getItem(selection) : undefined;
	});

	return {
		collection,
		selectionManager,
		selectedKey,
		setSelectedKey,
		selectedItem,
	};
}
