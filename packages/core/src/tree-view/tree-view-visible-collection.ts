import type {
	Collection,
	CollectionNode,
	TreeCollection,
} from "../primitives/index.ts";

/**
 * A flat, read-only view of the visible nodes of a tree in depth-first pre-order,
 * i.e. the nodes whose ancestors are all expanded.
 *
 * It adapts a `TreeCollection` to the `Collection<CollectionNode>` interface used by
 * `SelectionManager` and `ListKeyboardDelegate`. `index` is the position of the node
 * in the visible list (used for range selection), `level` is its 1-based depth.
 */
export class TreeVisibleCollection<T = unknown>
	implements Collection<CollectionNode<T>>
{
	private readonly nodes: CollectionNode<T>[] = [];
	private readonly keyMap = new Map<string, CollectionNode<T>>();

	constructor(collection: TreeCollection<T>, expanded: ReadonlySet<string>) {
		let prev: CollectionNode<T> | undefined;

		collection.visit((entry) => {
			const node: CollectionNode<T> = {
				type: "item",
				key: entry.value,
				textValue: entry.textValue,
				disabled: entry.disabled,
				level: entry.level,
				index: this.nodes.length,
				rawValue: entry.node,
				prevKey: prev?.key,
				nextKey: undefined,
			};

			if (prev) {
				prev.nextKey = node.key;
			}

			this.nodes.push(node);
			this.keyMap.set(node.key, node);
			prev = node;

			return expanded.has(entry.value) ? undefined : "skip";
		});
	}

	*[Symbol.iterator]() {
		yield* this.nodes;
	}

	getSize() {
		return this.nodes.length;
	}

	getKeys() {
		return this.keyMap.keys();
	}

	getItem(key: string) {
		return this.keyMap.get(key);
	}

	at(idx: number) {
		return this.nodes[idx];
	}

	getKeyBefore(key: string) {
		return this.keyMap.get(key)?.prevKey;
	}

	getKeyAfter(key: string) {
		return this.keyMap.get(key)?.nextKey;
	}

	getFirstKey() {
		return this.nodes[0]?.key;
	}

	getLastKey() {
		return this.nodes[this.nodes.length - 1]?.key;
	}
}
