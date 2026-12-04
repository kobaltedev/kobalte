export interface TreeCollectionOptions<T> {
	/** The invisible root node. Its children are the top-level (level 1) nodes. */
	rootNode: T;

	/**
	 * Returns the unique value of a node.
	 * @defaultValue `node.value ?? node.id`
	 */
	nodeToValue?: (node: T) => string;

	/**
	 * Returns the text of a node, used for typeahead.
	 * @defaultValue `node.label ?? nodeToValue(node)`
	 */
	nodeToString?: (node: T) => string;

	/**
	 * Returns the children of a node.
	 * @defaultValue `node.children`
	 */
	nodeToChildren?: (node: T) => T[] | undefined;

	/**
	 * Returns the number of children of a node whose children are not loaded yet (lazy branches).
	 * @defaultValue `node.childrenCount`
	 */
	nodeToChildrenCount?: (node: T) => number | undefined;

	/**
	 * Returns whether a node is disabled.
	 * @defaultValue `!!node.disabled`
	 */
	isNodeDisabled?: (node: T) => boolean;

	/**
	 * Returns a copy of `node` with `children` as its children, used by the immutable update methods.
	 * @defaultValue `{ ...node, children }`
	 */
	nodeWithChildren?: (node: T, children: T[]) => T;
}

export interface TreeNodeEntry<T> {
	/** The source node. */
	node: T;

	/** The unique value of the node. */
	value: string;

	/** The text of the node, used for typeahead. */
	textValue: string;

	/** Whether the node itself is disabled. */
	disabled: boolean;

	/** The 1-based depth of the node (`aria-level`). */
	level: number;

	/** The 0-based index of the node among its siblings (`aria-posinset` is `index + 1`). */
	index: number;

	/** The number of siblings of the node, including itself (`aria-setsize`). */
	setSize: number;

	/** The index of the node at each level, starting from the root's children. */
	indexPath: number[];

	/** The value of the parent node, `undefined` for top-level nodes. */
	parentValue: string | undefined;

	/** Whether the node has children, loaded or not. */
	isBranch: boolean;

	/** Whether the children of the node are available. `false` for a lazy branch that is not loaded yet. */
	isLoaded: boolean;

	/** The values of the loaded children of the node. */
	childValues: string[];
}

export type TreeCheckedState = boolean | "indeterminate";

export interface TreeDescendantOptions {
	/** Only return the leaves, i.e. nodes without loaded children. */
	leavesOnly?: boolean;

	/** Skip disabled nodes and their descendants. */
	skipDisabled?: boolean;
}

// biome-ignore lint/suspicious/noConfusingVoidType: visitors that return nothing are valid.
export type TreeVisitResult = void | "skip" | "stop";
