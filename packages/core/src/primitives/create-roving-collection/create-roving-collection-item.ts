import { access, type MaybeAccessor } from "@solid-primitives/utils";
import { type Accessor, flush, untrack } from "solid-js";

import { createSelectableItem } from "../../selection/index.ts";
import { createDomCollectionItem } from "../create-dom-collection/index.ts";
import type { RovingCollection } from "./create-roving-collection.ts";

export interface CreateRovingCollectionItemProps {
	/** The group's roving collection state, as returned by `createRovingCollection`. */
	listState: RovingCollection["listState"];

	/** A unique key for the item within the group. */
	key: MaybeAccessor<string>;

	/** A string value for the item, used for features like typeahead. */
	textValue: MaybeAccessor<string>;

	/** Whether the item is disabled. */
	disabled?: MaybeAccessor<boolean | undefined>;
}

/**
 * Registers an item in a `createRovingCollection` group and wires up the
 * roving-tabindex/focus interactions for it.
 */
export function createRovingCollectionItem<T extends HTMLElement>(
	props: CreateRovingCollectionItemProps,
	ref: Accessor<T | undefined>,
) {
	const key = () => access(props.key);
	const isDisabled = () => access(props.disabled) ?? false;

	createDomCollectionItem({
		getItem: () => ({
			ref,
			type: "item",
			key: key(),
			textValue: access(props.textValue),
			disabled: isDisabled(),
		}),
	});

	const selectableItem = createSelectableItem(
		{
			key,
			selectionManager: () => props.listState().selectionManager(),
			disabled: isDisabled,
		},
		ref,
	);

	// Solid 2.0 batches signal writes, so without a flush the group's
	// `focusin` handler (which runs right after this `focus` event) would
	// still read `focusedKey() == null`, assume the user tabbed in, and move
	// focus to the first item. Commit the focused key before that runs, so a
	// pointer or programmatic focus on any item keeps focus where it landed.
	const onFocus = (e: FocusEvent) => {
		const manager = props.listState().selectionManager();
		const needsFlush = untrack(
			() =>
				!isDisabled() && e.target === ref() && manager.focusedKey() !== key(),
		);

		selectableItem.onFocus(e);

		if (needsFlush) {
			flush();
		}
	};

	return { ...selectableItem, onFocus };
}
