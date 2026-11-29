import type { Orientation } from "@kobalte/utils";
import type { Accessor } from "solid-js";

import type { Direction } from "../i18n/index.tsx";
import type { Collection, CollectionNode } from "../primitives/index.ts";
import { TabsKeyboardDelegate } from "../tabs/tabs-keyboard-delegate.ts";

/**
 * Keyboard delegate for `Chip.Group`.
 *
 * - Multiple selection (checkbox semantics): arrow keys along the group's
 *   `orientation` move focus, like a toolbar.
 * - Single selection (radio semantics): every arrow key moves focus, as the
 *   WAI-ARIA radio group pattern requires (Down/Right = next, Up/Left = previous,
 *   with Left/Right flipped in RTL).
 */
export class ChipGroupKeyboardDelegate extends TabsKeyboardDelegate {
	private isRadio: Accessor<boolean>;
	private dir: Accessor<Direction>;

	constructor(
		collection: Accessor<Collection<CollectionNode>>,
		direction: Accessor<Direction>,
		orientation: Accessor<Orientation>,
		isRadio: Accessor<boolean>,
	) {
		super(collection, direction, orientation);
		this.isRadio = isRadio;
		this.dir = direction;
	}

	override getKeyAbove(key: string) {
		return this.isRadio() ? this.getPreviousKey(key) : super.getKeyAbove(key);
	}

	override getKeyBelow(key: string) {
		return this.isRadio() ? this.getNextKey(key) : super.getKeyBelow(key);
	}

	override getKeyLeftOf(key: string) {
		if (!this.isRadio()) {
			return super.getKeyLeftOf(key);
		}

		return this.dir() === "rtl"
			? this.getNextKey(key)
			: this.getPreviousKey(key);
	}

	override getKeyRightOf(key: string) {
		if (!this.isRadio()) {
			return super.getKeyRightOf(key);
		}

		return this.dir() === "rtl"
			? this.getPreviousKey(key)
			: this.getNextKey(key);
	}
}
