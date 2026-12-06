/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/8f2f2acb3d5850382ebe631f055f88c704aa7d17/packages/@react-aria/selection/src/useTypeSelect.ts
 */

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
	 * The key a search starts from. Defaults to the focused key; a closed Select
	 * searches from its selected option, as it has no focused one.
	 */
	searchFromKey?: () => string | undefined;
}

/**
 * Handles typeahead interactions with collections.
 */
export function createTypeSelect(props: CreateTypeSelectProps) {
	const [search, setSearch] = createSignal("");
	const [timeoutId, setTimeoutId] = createSignal(-1);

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

		// With no search in progress, the Space bar selects the focused item and is
		// not part of a search, so the next letter starts a fresh one. During a
		// search it is part of the text, so do not let it reach selection.
		if (character === " ") {
			if (search().trim().length === 0) {
				return;
			}
			e.preventDefault();
			e.stopPropagation();
		}

		const newSearch = setSearch((prev) => prev + character);

		// Search from the focused item, wrapping to the top of the list. A first
		// letter starts after the focused item, to move on to the next match; a
		// longer search starts at it, so focus stays while it still matches.
		const find = (text: string, includeFocused: boolean) => {
			const focusedKey = props.searchFromKey
				? props.searchFromKey()
				: manager.focusedKey();
			const fromKey =
				focusedKey != null && includeFocused
					? delegate.getKeyAbove?.(focusedKey)
					: focusedKey;
			return (
				(fromKey != null
					? delegate.getKeyForSearch!(text, fromKey)
					: undefined) ?? delegate.getKeyForSearch!(text)
			);
		};

		const isRepeat = isAllSameLetter(newSearch);
		let key = find(newSearch, !isRepeat);

		// If no key is found and the search is one letter repeated (e.g "aaa"),
		// cycle through the first-letter matches.
		if (key == null && isRepeat) {
			key = find(newSearch[0], false);
		}

		if (key != null) {
			manager.setFocusedKey(key);
			props.onTypeSelect?.(key);
		}

		clearTimeout(timeoutId());

		setTimeoutId(window.setTimeout(() => setSearch(""), 500));
	};

	return {
		typeSelectHandlers: {
			onKeyDown,
		},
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

function isAllSameLetter(search: string): boolean {
	return search.split("").every((letter) => letter === search[0]);
}
