import type { Accessor, FlowComponent } from "solid-js";

import { createListState, type ListState } from "../../list/index.ts";
import type { CollectionItemWithRef } from "../create-collection/index.ts";
import { createDomCollection } from "../create-dom-collection/index.ts";

export interface RovingCollection {
	/** Registers the dom collection provider for this group's items. */
	DomCollectionProvider: FlowComponent;

	/** The list state driving which item (if any) currently has roving focus. */
	listState: Accessor<ListState>;

	/** Moves roving focus to the item registered under `key`. */
	focusItemAt: (key: string) => void;

	/**
	 * Moves roving focus to the last registered item, in DOM order.
	 * Returns `false` (and does nothing) when no item is registered.
	 */
	focusLastItem: () => boolean;
}

/**
 * Provides a dom collection and roving-tabindex list state for a group of
 * focusable items that aren't a selection list (e.g. removable chips) —
 * only one item is ever focused, never "selected".
 */
export function createRovingCollection(): RovingCollection {
	const { DomCollectionProvider, items } =
		createDomCollection<CollectionItemWithRef>();

	const listState = createListState({
		dataSource: items,
		selectionMode: () => "none",
		disallowEmptySelection: () => false,
	});

	const focusItemAt = (key: string) => {
		const manager = listState.selectionManager();

		// The focused key outlives DOM focus (it decides which item stays
		// tabbable), so moving back to the item that already holds it writes
		// nothing, and the item's focus effect never re-runs. Focus it here.
		if (manager.isFocused() && manager.focusedKey() === key) {
			const el = items()
				.find((item) => item.key === key)
				?.ref();

			if (el instanceof HTMLElement) {
				el.focus({ preventScroll: true });
			}
			return;
		}

		manager.setFocused(true);
		manager.setFocusedKey(key);
	};

	const focusLastItem = () => {
		const last = items().at(-1);

		if (last == null) {
			return false;
		}

		focusItemAt(last.key);
		return true;
	};

	return {
		DomCollectionProvider,
		listState: () => listState,
		focusItemAt,
		focusLastItem,
	};
}
