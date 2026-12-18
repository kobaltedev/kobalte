import type { Accessor } from "solid-js";

import type { Direction } from "../i18n/utils.ts";
import type {
	Collection,
	CollectionNode,
} from "../primitives/create-collection/index.ts";
import type { KeyboardDelegate } from "../selection/index.ts";

export type ColorSwatchPickerLayout = "grid" | "stack";

/**
 * Keyboard navigation for a wrapping grid of swatches whose column count is
 * only known from the layout. Left and right move through the DOM order
 * (crossing rows, flipped in RTL); up and down move to the item in the
 * previous or next visual row whose horizontal center is closest, measured
 * with `getBoundingClientRect`. In the `stack` layout, up and down move
 * through the DOM order and left and right do nothing. Focus never wraps.
 */
export class GridKeyboardDelegate implements KeyboardDelegate {
	private collection: Accessor<Collection<CollectionNode>>;
	private direction: Accessor<Direction>;
	private layout: Accessor<ColorSwatchPickerLayout>;

	constructor(
		collection: Accessor<Collection<CollectionNode>>,
		direction: Accessor<Direction>,
		layout: Accessor<ColorSwatchPickerLayout>,
	) {
		this.collection = collection;
		this.direction = direction;
		this.layout = layout;

		// `createSelectableCollection` checks whether a method exists to decide
		// whether to handle a key, so left and right are instance properties
		// that only exist in the grid layout.
		this.getKeyLeftOf = (key) =>
			this.layout() === "grid"
				? this.direction() === "rtl"
					? this.getNextKey(key)
					: this.getPreviousKey(key)
				: undefined;
		this.getKeyRightOf = (key) =>
			this.layout() === "grid"
				? this.direction() === "rtl"
					? this.getPreviousKey(key)
					: this.getNextKey(key)
				: undefined;
	}

	getKeyLeftOf: (key: string) => string | undefined;

	getKeyRightOf: (key: string) => string | undefined;

	getKeyBelow(key: string) {
		return this.layout() === "grid"
			? this.getKeyInRow(key, 1)
			: this.getNextKey(key);
	}

	getKeyAbove(key: string) {
		return this.layout() === "grid"
			? this.getKeyInRow(key, -1)
			: this.getPreviousKey(key);
	}

	getFirstKey() {
		const key = this.collection().getFirstKey();
		return key != null && this.isDisabled(key) ? this.getNextKey(key) : key;
	}

	getLastKey() {
		const key = this.collection().getLastKey();
		return key != null && this.isDisabled(key) ? this.getPreviousKey(key) : key;
	}

	getNextKey(key: string) {
		let next = this.collection().getKeyAfter(key);

		while (next != null && this.isDisabled(next)) {
			next = this.collection().getKeyAfter(next);
		}

		return next;
	}

	getPreviousKey(key: string) {
		let previous = this.collection().getKeyBefore(key);

		while (previous != null && this.isDisabled(previous)) {
			previous = this.collection().getKeyBefore(previous);
		}

		return previous;
	}

	private isDisabled(key: string) {
		return this.collection().getItem(key)?.disabled ?? false;
	}

	private getRect(key: string) {
		const item = this.collection().getItem(key);
		const el = (
			item?.rawValue as { ref?: Accessor<Element | undefined> }
		)?.ref?.();

		return el?.getBoundingClientRect();
	}

	/** The closest enabled item in the next (1) or previous (-1) visual row. */
	private getKeyInRow(key: string, step: 1 | -1) {
		const rect = this.getRect(key);

		if (!rect) {
			return undefined;
		}

		const center = rect.left + rect.width / 2;
		const tolerance = Math.max(rect.height / 2, 1);

		const candidates: { key: string; top: number; center: number }[] = [];

		for (const node of this.collection()) {
			if (node.key === key || node.disabled) {
				continue;
			}

			const other = this.getRect(node.key);

			if (!other) {
				continue;
			}

			const offset = (other.top - rect.top) * step;

			if (offset > tolerance) {
				candidates.push({
					key: node.key,
					top: other.top,
					center: other.left + other.width / 2,
				});
			}
		}

		if (candidates.length === 0) {
			return undefined;
		}

		// The nearest row, then the closest center within it.
		const rowTop =
			step === 1
				? Math.min(...candidates.map((c) => c.top))
				: Math.max(...candidates.map((c) => c.top));

		let best: (typeof candidates)[number] | undefined;

		for (const candidate of candidates) {
			if (Math.abs(candidate.top - rowTop) > tolerance) {
				continue;
			}

			if (
				!best ||
				Math.abs(candidate.center - center) < Math.abs(best.center - center)
			) {
				best = candidate;
			}
		}

		return best?.key;
	}
}
