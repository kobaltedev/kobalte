/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/8f2f2acb3d5850382ebe631f055f88c704aa7d17/packages/@react-aria/selection/src/useTypeSelect.ts
 */

import { access, type MaybeAccessor } from "@solid-primitives/utils";
import { onCleanup } from "solid-js";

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
	let search = "";
	let timeoutId = -1;

	onCleanup(() => {
		clearTimeout(timeoutId);
	});

	const onKeyDown = (e: KeyboardEvent) => {
		if (access(props.isDisabled) || e.defaultPrevented) {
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

		// With no search in progress, Space selects the focused item (or opens a
		// closed trigger) and must not start a search that poisons the next letter.
		// During an active search, Space is part of the search text and must not
		// reach selection or scroll the page.
		if (character === " ") {
			if (search.trim().length === 0) {
				return;
			}
			e.preventDefault();
			e.stopPropagation();
		}

		search += character;

		// Search from the current key, wrapping to the top of the list. A single
		// letter (or repeated same letter like "aaa") starts after the current key
		// to cycle through matches; a longer multi-letter search starts at the
		// current key so focus stays while it still matches.
		const find = (text: string, includeCurrent: boolean) => {
			const currentKey = props.searchFromKey
				? props.searchFromKey()
				: manager.focusedKey();
			const fromKey =
				currentKey != null && includeCurrent
					? delegate.getKeyAbove?.(currentKey)
					: currentKey;

			return (
				(fromKey != null
					? delegate.getKeyForSearch!(text, fromKey)
					: undefined) ?? delegate.getKeyForSearch!(text)
			);
		};

		const key = isAllSameLetter(search)
			? find(search[0], false)
			: find(search, true);

		if (key != null) {
			manager.setFocusedKey(key);
			props.onTypeSelect?.(key);
		}

		clearTimeout(timeoutId);

		timeoutId = window.setTimeout(() => {
			search = "";
		}, 500);
	};

	return {
		typeSelectHandlers: {
			onKeyDown,
		},

		/**
		 * Whether a search is in progress, i.e. a Space pressed now is part of the search.
		 */
		isTypeAheadActive: () => search.trim().length > 0,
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
