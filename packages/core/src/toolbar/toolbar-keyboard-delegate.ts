import type { Orientation } from "@kobalte/utils";
import type { Accessor } from "solid-js";

import type { Direction } from "../i18n/index.tsx";
import type { Collection, CollectionNode } from "../primitives/index.ts";
import { TabsKeyboardDelegate } from "../tabs/tabs-keyboard-delegate.ts";

/**
 * A `TabsKeyboardDelegate` that can optionally stop at the first/last item
 * instead of wrapping around.
 */
export class ToolbarKeyboardDelegate extends TabsKeyboardDelegate {
	private items: Accessor<Collection<CollectionNode>>;
	private loop: Accessor<boolean>;

	constructor(
		collection: Accessor<Collection<CollectionNode>>,
		direction: Accessor<Direction>,
		orientation: Accessor<Orientation>,
		loop: Accessor<boolean>,
	) {
		super(collection, direction, orientation);
		this.items = collection;
		this.loop = loop;
	}

	private indexOf(key: string) {
		return this.items().getItem(key)?.index ?? -1;
	}

	override getNextKey(key: string) {
		const nextKey = super.getNextKey(key);

		if (
			!this.loop() &&
			nextKey != null &&
			this.indexOf(nextKey) <= this.indexOf(key)
		) {
			return undefined;
		}

		return nextKey;
	}

	override getPreviousKey(key: string) {
		const previousKey = super.getPreviousKey(key);

		if (
			!this.loop() &&
			previousKey != null &&
			this.indexOf(previousKey) >= this.indexOf(key)
		) {
			return undefined;
		}

		return previousKey;
	}
}
