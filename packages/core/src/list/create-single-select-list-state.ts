/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/8f2f2acb3d5850382ebe631f055f88c704aa7d17/packages/@react-stately/list/src/useSingleSelectListState.ts
 */

import { access } from "@solid-primitives/utils";
import {
	type Accessor,
	createEffect,
	createMemo,
	createSignal,
	merge,
	omit,
	untrack,
} from "solid-js";

import {
	type Collection,
	type CollectionBase,
	type CollectionNode,
	createControllableSignal,
} from "../primitives/index.ts";
import type { SingleSelection } from "../selection/index.ts";
import {
	type CreateListStateProps,
	createListCollection,
	createListState,
	type ListState,
} from "./create-list-state.ts";

export interface CreateSingleSelectListStateProps
	extends CollectionBase,
		Omit<SingleSelection, "disallowEmptySelection"> {
	/** Filter function to generate a filtered list of nodes. */
	filter?: (nodes: Iterable<CollectionNode>) => Iterable<CollectionNode>;

	/**
	 * Whether the focused key follows the selected key: it starts on the
	 * selected key and moves with it while the list does not have focus.
	 */
	focusFollowsSelection?: boolean;

	/**
	 * The key to select when no key is selected or the selected key is not in
	 * the collection. `selectedKey` returns it in the same flush, and
	 * `onSelectionChange` is called with it.
	 */
	fallbackKey?: (collection: Collection<CollectionNode>) => string | undefined;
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
	const [rawSelectedKey, setRawSelectedKey] = createControllableSignal<string>({
		value: () => access(props.selectedKey),
		defaultValue: () => access(props.defaultSelectedKey),
		onChange: (value) => props.onSelectionChange?.(value),
	});

	const collection = createListCollection(props);

	// Bumped on every explicit selection. The fallback is never written to the
	// raw key, so selecting the key the raw signal still holds (e.g. a
	// `defaultValue` tab that was removed and came back) does not change the
	// raw key. The bump tells `selectedKey` the selection was made anyway.
	const [selectionCount, setSelectionCount] = createSignal(0);

	const setSelectedKey = (key: string) => {
		if (props.fallbackKey) {
			setSelectionCount((count) => count + 1);
		}
		setRawSelectedKey(key);
	};

	// The effective selected key. With a `fallbackKey`, a missing or unknown
	// key resolves to the fallback here, so every reader sees it in the same
	// flush instead of after an effect corrects the selection.
	let lastRawKey: string | undefined;
	let lastSelectionCount = 0;
	const selectedKey = createMemo<string | undefined>((prev) => {
		const key = rawSelectedKey();
		if (!props.fallbackKey) {
			return key;
		}

		const items = collection();
		const count = selectionCount();
		const rawChanged = key !== lastRawKey || count !== lastSelectionCount;
		lastRawKey = key;
		lastSelectionCount = count;

		// While the selected key does not change and nothing is selected, keep
		// the current key as long as its item is there, so a fallback holds
		// like a selection would (e.g. a removed tab coming back does not take
		// the selection back).
		if (!rawChanged && prev != null && items.getItem(prev)) {
			return prev;
		}

		if (key != null && items.getItem(key)) {
			return key;
		}

		return props.fallbackKey(items);
	});

	if (props.fallbackKey) {
		// Report the fallback to `onSelectionChange`. The selection itself is
		// not written back: `selectedKey` already resolves to the fallback, and
		// writing it would make this effect a relay of its own input. The raw
		// key is tracked too, so a controlled value that changes to an unknown
		// key is reported even when its fallback is the key already selected.
		createEffect(
			() => ({ key: selectedKey(), raw: rawSelectedKey() }),
			({ key, raw }) => {
				// The callback prop is read untracked on purpose: it is called,
				// not tracked.
				if (key != null && key !== raw) {
					untrack(() => props.onSelectionChange?.(key));
				}
			},
		);
	}

	const selectedKeys = createMemo(() => {
		const selection = selectedKey();
		return selection != null ? [selection] : [];
	});

	const defaultCreateListStateProps = omit(
		props,
		"onSelectionChange",
		"focusFollowsSelection",
		"fallbackKey",
	);

	let isFocused: () => boolean = () => false;
	let lastSelectedKey: string | undefined;

	// Derives the focused key from the selected key in the focused key's own
	// computation: it takes the selected key when nothing is focused yet, or
	// when the selection changed while the list does not have focus.
	const resolveFocusedKey = (key: string | undefined) => {
		const selection = selectedKey();
		const changed = selection !== lastSelectedKey;
		lastSelectedKey = selection;
		return key == null || (changed && !untrack(isFocused)) ? selection : key;
	};

	const createListStateProps = merge(defaultCreateListStateProps, {
		selectionMode: "single",
		disallowEmptySelection: true,
		allowDuplicateSelectionEvents: true,
		selectedKeys,
		resolveFocusedKey: props.focusFollowsSelection
			? resolveFocusedKey
			: undefined,
		onSelectionChange: (keys: Set<string>) => {
			const key = (keys as Set<string>).values().next().value;
			if (key === undefined) {
				return;
			}

			// Always fire onSelectionChange, even if the key is the same
			// as the current key (createControllableSignal does not).
			if (key === rawSelectedKey()) {
				props.onSelectionChange?.(key);
			}

			setSelectedKey(key);
		},
	} as Partial<CreateListStateProps>);

	const { selectionManager } = createListState(
		createListStateProps,
		collection,
	);

	isFocused = () => selectionManager().isFocused();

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
