/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/8f2f2acb3d5850382ebe631f055f88c704aa7d17/packages/@react-aria/selection/src/useTypeSelect.ts
 */

import { createEventListener } from "@solid-primitives/event-listener";
import { access, type MaybeAccessor } from "@solid-primitives/utils";
import { createSignal } from "solid-js";

import type { KeyboardDelegate, MultipleSelectionManager } from "./types.ts";

interface CreateTypeSelectProps {
	/** Whether the type to select should be disabled. */
	isDisabled?: MaybeAccessor<boolean | undefined>;

	/** A delegate that returns collection item keys with respect to visual layout. */
	keyboardDelegate: MaybeAccessor<KeyboardDelegate>;

	/** An interface for reading and updating multiple selection state. */
	selectionManager: MaybeAccessor<MultipleSelectionManager>;

	/** Called when an item is focused by typing. */
	onTypeSelect?: (key: string) => void;

	/**
	 * The element that receives the typeahead key events.
	 * When provided, a Space typed during a search is handled in the capture phase,
	 * so it extends the search instead of reaching the focused item or trigger.
	 */
	ref?: MaybeAccessor<HTMLElement | undefined>;
}

/**
 * Handles typeahead interactions with collections.
 */
export function createTypeSelect(props: CreateTypeSelectProps) {
	// The search is read back on every keystroke, so it lives in plain variables that are
	// always current. The signal mirrors it for `isTypeAheadActive`.
	const [search, setSearch] = createSignal("");
	let currentSearch = "";
	let timeoutId = -1;

	// The key that was focused when the current search started.
	let startKey: string | undefined;

	const updateSearch = (value: string) => {
		currentSearch = value;
		setSearch(value);
	};

	const onKeyDown = (e: KeyboardEvent) => {
		if (access(props.isDisabled)) {
			return;
		}

		const delegate = access(props.keyboardDelegate);
		const manager = access(props.selectionManager);

		if (!delegate.getKeyForSearch) {
			return;
		}

		const character = getStringForKey(e.key);
		if (!character || e.ctrlKey || e.metaKey) {
			return;
		}

		const previousSearch = currentSearch;

		// A Space only belongs to the search while one is in progress.
		// Otherwise it is left to the focused item or trigger (select, toggle, open).
		if (character === " ") {
			if (previousSearch.length === 0) {
				return;
			}

			e.preventDefault();
			e.stopPropagation();
		}

		// Remember where the search started, so each keystroke searches from the same place
		// instead of from the item the previous keystroke focused.
		// Typing the same character repeatedly cycles through items starting with that character,
		// matching native browser behavior.
		if (previousSearch === "" || previousSearch === character) {
			startKey = manager.focusedKey();
		}

		const newSearch =
			previousSearch === character ? character : previousSearch + character;
		updateSearch(newSearch);

		// Use the delegate to find a key to focus.
		// Prioritize items after the item that was focused when the search started,
		// falling back to searching the whole list.
		const key =
			delegate.getKeyForSearch(newSearch, startKey) ??
			delegate.getKeyForSearch(newSearch);

		if (key != null) {
			manager.setFocusedKey(key);
			props.onTypeSelect?.(key);
		}

		clearTimeout(timeoutId);

		timeoutId = window.setTimeout(() => {
			updateSearch("");
			startKey = undefined;
		}, 500);
	};

	// Items and triggers handle Space in their own keydown handlers, which run before
	// a bubbling handler on the collection. Handling a Space typed during a search in the
	// capture phase keeps it from selecting the focused item or opening a select.
	const onKeyDownCapture = (e: KeyboardEvent) => {
		if (e.key === " " && currentSearch.length > 0) {
			onKeyDown(e);
		}
	};

	createEventListener(
		() => access(props.ref),
		"keydown",
		onKeyDownCapture,
		true,
	);

	return {
		typeSelectHandlers: {
			onKeyDown,
		},

		/**
		 * Whether a search is in progress, i.e. a Space pressed now is part of the search.
		 */
		isTypeAheadActive: () => search().trim().length > 0,
	};
}

function getStringForKey(key: string): string {
	// If the key is of length 1, it is an ASCII value.
	// Otherwise, if there are no ASCII characters in the key name,
	// it is a Unicode character.
	// See https://www.w3.org/TR/uievents-key/
	if (key.length === 1 || !/^[A-Z]/i.test(key)) {
		return key;
	}

	return "";
}
