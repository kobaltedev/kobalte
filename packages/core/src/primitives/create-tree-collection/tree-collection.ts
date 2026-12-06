import type {
	TreeCheckedState,
	TreeCollectionOptions,
	TreeDescendantOptions,
	TreeNodeEntry,
	TreeVisitResult,
} from "./types.ts";

type AnyNode = Record<string, any>;

const defaultNodeToValue = (node: unknown): string => {
	const n = node as AnyNode;
	return String(n.value ?? n.id);
};

const defaultNodeToChildren = (node: unknown) =>
	(node as AnyNode).children as any[] | undefined;

const defaultNodeToChildrenCount = (node: unknown) =>
	(node as AnyNode).childrenCount as number | undefined;

const defaultIsNodeDisabled = (node: unknown) => !!(node as AnyNode).disabled;

const defaultNodeWithChildren = <T>(node: T, children: T[]): T =>
	({ ...(node as AnyNode), children }) as T;

interface CheckedCounts {
	leaves: number;
	checked: number;
	enabledLeaves: number;
	enabledChecked: number;
}

/**
 * An immutable, non-reactive tree of nodes with O(1) lookups by value.
 *
 * Every update method returns a new collection with the same options and
 * rebuilds the whole index, so updates are O(n) in the number of nodes.
 */
export class TreeCollection<T> {
	readonly rootNode: T;

	/** The number of nodes in the tree, excluding the root node. */
	readonly size: number;

	private readonly options: TreeCollectionOptions<T>;
	private readonly entries: Map<string, TreeNodeEntry<T>>;
	private readonly ordered: TreeNodeEntry<T>[];
	private readonly rootChildValues: string[];

	constructor(options: TreeCollectionOptions<T>) {
		this.options = options;
		this.rootNode = options.rootNode;
		this.entries = new Map();
		this.ordered = [];

		const build = (
			parent: T,
			level: number,
			parentPath: number[],
			parentValue: string | undefined,
		): string[] => {
			const children = this.getNodeChildren(parent);
			const values: string[] = [];

			children.forEach((node, index) => {
				const value = this.nodeToValue(node);

				if (this.entries.has(value)) {
					throw new Error(
						`[kobalte]: TreeCollection: duplicate node value "${value}". Every node must have a unique value.`,
					);
				}

				const indexPath = [...parentPath, index];
				const nodeChildren = this.getNodeChildren(node);
				const childrenCount = this.getNodeChildrenCount(node) ?? 0;

				const entry: TreeNodeEntry<T> = {
					node,
					value,
					textValue: this.nodeToString(node),
					disabled: this.isNodeDisabled(node),
					level,
					index,
					setSize: children.length,
					indexPath,
					parentValue,
					isBranch: nodeChildren.length > 0 || childrenCount > 0,
					isLoaded: nodeChildren.length > 0 || childrenCount <= 0,
					childValues: [],
				};

				this.entries.set(value, entry);
				this.ordered.push(entry);
				values.push(value);

				entry.childValues = build(node, level + 1, indexPath, value);
			});

			return values;
		};

		this.rootChildValues = build(this.rootNode, 1, [], undefined);
		this.size = this.ordered.length;
	}

	/* -----------------------------------------------------------------------------
	 * Node accessors
	 * ---------------------------------------------------------------------------*/

	nodeToValue(node: T): string {
		return (this.options.nodeToValue ?? defaultNodeToValue)(node);
	}

	nodeToString(node: T): string {
		if (this.options.nodeToString) {
			return this.options.nodeToString(node);
		}

		const label = (node as AnyNode)?.label;
		return typeof label === "string" ? label : this.nodeToValue(node);
	}

	getNodeChildren(node: T): T[] {
		return (this.options.nodeToChildren ?? defaultNodeToChildren)(node) ?? [];
	}

	getNodeChildrenCount(node: T): number | undefined {
		return (this.options.nodeToChildrenCount ?? defaultNodeToChildrenCount)(
			node,
		);
	}

	isNodeDisabled(node: T): boolean {
		return (this.options.isNodeDisabled ?? defaultIsNodeDisabled)(node);
	}

	/** Whether the node has children, loaded or not. */
	isBranchNode(node: T): boolean {
		return (
			this.getNodeChildren(node).length > 0 ||
			(this.getNodeChildrenCount(node) ?? 0) > 0
		);
	}

	/* -----------------------------------------------------------------------------
	 * Queries
	 * ---------------------------------------------------------------------------*/

	has(value: string): boolean {
		return this.entries.has(value);
	}

	getEntry(value: string): TreeNodeEntry<T> | undefined {
		return this.entries.get(value);
	}

	getNode(value: string): T | undefined {
		return this.entries.get(value)?.node;
	}

	/** Returns the node at `indexPath`. An empty path returns the root node. */
	at(indexPath: number[]): T | undefined {
		let node: T | undefined = this.rootNode;

		for (const index of indexPath) {
			if (node === undefined) {
				return undefined;
			}

			node = this.getNodeChildren(node)[index];
		}

		return node;
	}

	getIndexPath(value: string): number[] | undefined {
		const entry = this.entries.get(value);
		return entry ? [...entry.indexPath] : undefined;
	}

	/** Returns the values of the ancestors of the node, followed by the node itself. */
	getValuePath(value: string): string[] {
		const path: string[] = [];
		let entry = this.entries.get(value);

		while (entry) {
			path.unshift(entry.value);
			entry =
				entry.parentValue !== undefined
					? this.entries.get(entry.parentValue)
					: undefined;
		}

		return path;
	}

	getParentValue(value: string): string | undefined {
		return this.entries.get(value)?.parentValue;
	}

	/** Returns the values of the children of a node, or of the top-level nodes when `value` is omitted. */
	getChildValues(value?: string): string[] {
		if (value === undefined) {
			return [...this.rootChildValues];
		}

		return [...(this.entries.get(value)?.childValues ?? [])];
	}

	/** Returns the values of the siblings of a node, including the node itself. */
	getSiblingValues(value: string): string[] {
		const entry = this.entries.get(value);

		if (!entry) {
			return [];
		}

		return this.getChildValues(entry.parentValue);
	}

	/** Returns the values of the descendants of a node in depth-first pre-order, excluding the node itself. */
	getDescendantValues(
		value: string,
		options: TreeDescendantOptions = {},
	): string[] {
		const result: string[] = [];

		const walk = (childValues: string[]) => {
			for (const childValue of childValues) {
				const entry = this.entries.get(childValue)!;

				if (options.skipDisabled && entry.disabled) {
					continue;
				}

				const isLeaf = entry.childValues.length === 0;

				if (!options.leavesOnly || isLeaf) {
					result.push(childValue);
				}

				walk(entry.childValues);
			}
		};

		walk(this.entries.get(value)?.childValues ?? []);

		return result;
	}

	/** Returns the values of every branch node, loaded or not. */
	getBranchValues(): string[] {
		return this.ordered.filter((e) => e.isBranch).map((e) => e.value);
	}

	/** Returns the values of every node without loaded children. */
	getLeafValues(): string[] {
		return this.ordered
			.filter((e) => e.childValues.length === 0)
			.map((e) => e.value);
	}

	/** Returns every node entry in depth-first pre-order. */
	flatten(): TreeNodeEntry<T>[] {
		return [...this.ordered];
	}

	/**
	 * Visits every node entry in depth-first pre-order.
	 * Return `"skip"` to skip the descendants of a node, or `"stop"` to stop visiting.
	 */
	visit(fn: (entry: TreeNodeEntry<T>) => TreeVisitResult) {
		const walk = (childValues: string[]): boolean => {
			for (const childValue of childValues) {
				const entry = this.entries.get(childValue)!;
				const result = fn(entry);

				if (result === "stop") {
					return false;
				}

				if (result !== "skip" && !walk(entry.childValues)) {
					return false;
				}
			}

			return true;
		};

		walk(this.rootChildValues);
	}

	/** Returns the values of the visible nodes in depth-first pre-order, given the expanded branches. */
	getVisibleValues(expanded: ReadonlySet<string>): string[] {
		const result: string[] = [];

		this.visit((entry) => {
			result.push(entry.value);
			return expanded.has(entry.value) ? undefined : "skip";
		});

		return result;
	}

	/* -----------------------------------------------------------------------------
	 * Immutable updates
	 * ---------------------------------------------------------------------------*/

	private withRoot(rootNode: T): TreeCollection<T> {
		return new TreeCollection({ ...this.options, rootNode });
	}

	private nodeWithChildren(node: T, children: T[]): T {
		return (this.options.nodeWithChildren ?? defaultNodeWithChildren)(
			node,
			children,
		);
	}

	/** Rebuilds every ancestor of the node at `indexPath` after `fn` returned its replacement. */
	private updateAt(indexPath: number[], fn: (node: T) => T): T {
		const rebuild = (node: T, depth: number): T => {
			if (depth === indexPath.length) {
				return fn(node);
			}

			const children = this.getNodeChildren(node);
			const index = indexPath[depth];

			if (index < 0 || index >= children.length) {
				throw new Error(
					`[kobalte]: TreeCollection: invalid index path [${indexPath.join(", ")}].`,
				);
			}

			const nextChildren = [...children];
			nextChildren[index] = rebuild(children[index], depth + 1);

			return this.nodeWithChildren(node, nextChildren);
		};

		return rebuild(this.rootNode, 0);
	}

	private updateChildrenAt(
		parentPath: number[],
		fn: (children: T[]) => T[],
	): TreeCollection<T> {
		return this.withRoot(
			this.updateAt(parentPath, (parent) =>
				this.nodeWithChildren(parent, fn(this.getNodeChildren(parent))),
			),
		);
	}

	/** Returns a new collection with the node at `indexPath` replaced by `node`. */
	replace(indexPath: number[], node: T): TreeCollection<T> {
		return this.withRoot(this.updateAt(indexPath, () => node));
	}

	/** Returns a new collection where the node with `value` has `children` as its children. */
	setChildren(value: string, children: T[]): TreeCollection<T> {
		const entry = this.entries.get(value);

		if (!entry) {
			throw new Error(
				`[kobalte]: TreeCollection: no node with value "${value}".`,
			);
		}

		return this.withRoot(
			this.updateAt(entry.indexPath, (node) =>
				this.nodeWithChildren(node, children),
			),
		);
	}

	/** Returns a new collection with `nodes` inserted before the node at `indexPath`. */
	insertBefore(indexPath: number[], nodes: T[]): TreeCollection<T> {
		const parentPath = indexPath.slice(0, -1);
		const index = indexPath[indexPath.length - 1];

		return this.updateChildrenAt(parentPath, (children) => [
			...children.slice(0, index),
			...nodes,
			...children.slice(index),
		]);
	}

	/** Returns a new collection with `nodes` inserted after the node at `indexPath`. */
	insertAfter(indexPath: number[], nodes: T[]): TreeCollection<T> {
		const parentPath = indexPath.slice(0, -1);
		const index = indexPath[indexPath.length - 1] + 1;

		return this.updateChildrenAt(parentPath, (children) => [
			...children.slice(0, index),
			...nodes,
			...children.slice(index),
		]);
	}

	/** Returns a new collection without the nodes at `indexPaths`. */
	remove(indexPaths: number[][]): TreeCollection<T> {
		// Removing the last path first (in lexicographic order) keeps the other paths valid.
		const sorted = [...indexPaths].sort((a, b) => {
			for (let i = 0; i < Math.min(a.length, b.length); i++) {
				if (a[i] !== b[i]) {
					return b[i] - a[i];
				}
			}

			return b.length - a.length;
		});

		let rootNode = this.rootNode;

		for (const indexPath of sorted) {
			if (indexPath.length === 0) {
				continue;
			}

			const collection: TreeCollection<T> =
				rootNode === this.rootNode ? this : this.withRoot(rootNode);

			rootNode = collection.updateChildrenAt(
				indexPath.slice(0, -1),
				(children) =>
					children.filter((_, i) => i !== indexPath[indexPath.length - 1]),
			).rootNode;
		}

		return this.withRoot(rootNode);
	}

	/* -----------------------------------------------------------------------------
	 * Checkbox helpers
	 * ---------------------------------------------------------------------------*/

	private countChecked(
		entry: TreeNodeEntry<T>,
		checked: ReadonlySet<string>,
		map?: Map<string, TreeCheckedState>,
	): CheckedCounts {
		if (entry.childValues.length === 0) {
			const isChecked = checked.has(entry.value);

			map?.set(entry.value, isChecked);

			return {
				leaves: 1,
				checked: isChecked ? 1 : 0,
				enabledLeaves: entry.disabled ? 0 : 1,
				enabledChecked: !entry.disabled && isChecked ? 1 : 0,
			};
		}

		const counts: CheckedCounts = {
			leaves: 0,
			checked: 0,
			enabledLeaves: 0,
			enabledChecked: 0,
		};

		for (const childValue of entry.childValues) {
			const child = this.countChecked(
				this.entries.get(childValue)!,
				checked,
				map,
			);

			counts.leaves += child.leaves;
			counts.checked += child.checked;
			counts.enabledLeaves += child.enabledLeaves;
			counts.enabledChecked += child.enabledChecked;
		}

		map?.set(entry.value, checkedStateFromCounts(counts));

		// A disabled branch disables its whole subtree for its ancestors.
		if (entry.disabled) {
			return { ...counts, enabledLeaves: 0, enabledChecked: 0 };
		}

		return counts;
	}

	/**
	 * Returns the checked state of a node given the checked leaf values.
	 * A branch is checked when all its non-disabled leaves are checked,
	 * indeterminate when some leaves are checked, and unchecked otherwise.
	 */
	getCheckedState(value: string, checked: Iterable<string>): TreeCheckedState {
		const entry = this.entries.get(value);

		if (!entry) {
			return false;
		}

		const set = toSet(checked);

		if (entry.childValues.length === 0) {
			return set.has(value);
		}

		const map = new Map<string, TreeCheckedState>();
		this.countChecked(entry, set, map);

		return map.get(value) ?? false;
	}

	/** Returns the checked state of every node given the checked leaf values. */
	getCheckedMap(checked: Iterable<string>): Map<string, TreeCheckedState> {
		const set = toSet(checked);
		const map = new Map<string, TreeCheckedState>();

		for (const value of this.rootChildValues) {
			this.countChecked(this.entries.get(value)!, set, map);
		}

		return map;
	}

	/**
	 * Returns the checked leaf values after toggling a node.
	 * Toggling a branch checks or unchecks all its non-disabled leaves,
	 * disabled leaves keep their state and unknown values are preserved.
	 */
	toggleChecked(value: string, checked: Iterable<string>): Set<string> {
		const next = new Set(checked);
		const entry = this.entries.get(value);

		if (!entry || entry.disabled) {
			return next;
		}

		const shouldCheck = this.getCheckedState(value, next) !== true;

		const leaves =
			entry.childValues.length === 0
				? [value]
				: this.getDescendantValues(value, {
						leavesOnly: true,
						skipDisabled: true,
					});

		for (const leaf of leaves) {
			if (shouldCheck) {
				next.add(leaf);
			} else {
				next.delete(leaf);
			}
		}

		return next;
	}
}

function toSet(values: Iterable<string>): ReadonlySet<string> {
	return values instanceof Set ? values : new Set(values);
}

function checkedStateFromCounts(counts: CheckedCounts): TreeCheckedState {
	if (counts.enabledLeaves > 0) {
		if (counts.enabledChecked === counts.enabledLeaves) {
			return true;
		}
	} else if (counts.leaves > 0 && counts.checked === counts.leaves) {
		return true;
	}

	return counts.checked > 0 ? "indeterminate" : false;
}
