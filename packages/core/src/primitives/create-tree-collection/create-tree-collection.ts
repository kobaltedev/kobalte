import { TreeCollection } from "./tree-collection.ts";
import type { TreeCollectionOptions } from "./types.ts";

/**
 * Creates an immutable tree collection from a root node.
 *
 * This is a plain, non-reactive and SSR-safe factory: wrap it in `createMemo`
 * or a signal to derive it from reactive data.
 */
export function createTreeCollection<T>(
	options: TreeCollectionOptions<T>,
): TreeCollection<T> {
	return new TreeCollection(options);
}
