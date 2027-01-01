import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	flush,
	merge,
	omit,
	onCleanup,
	untrack,
} from "solid-js";

import { useLocale } from "../i18n/index.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	createControllableSignal,
	createRegisterId,
	type TreeCheckedState,
	type TreeCollection,
} from "../primitives/index.ts";
import {
	createMultipleSelectionState,
	type SelectionBehavior,
	SelectionManager,
	type SelectionMode,
} from "../selection/index.ts";
import {
	TreeViewContext,
	type TreeViewContextValue,
	type TreeViewNodeState,
} from "./tree-view-context.tsx";
import { TreeVisibleCollection } from "./tree-view-visible-collection.ts";

export interface TreeViewLoadChildrenDetails<T> {
	/** The branch node whose children should be loaded. */
	node: T;

	/** The value of the branch node. */
	value: string;

	/** The values of the ancestors of the branch, followed by the branch itself. */
	valuePath: string[];

	/** The index path of the branch. */
	indexPath: number[];

	/**
	 * Aborted when the tree unmounts while the load is pending, or when a new `collection`
	 * prop, other than one received from `onLoadChildrenComplete`, replaces the tree.
	 */
	signal: AbortSignal;
}

export interface TreeViewLoadChildrenCompleteDetails<T> {
	/** The value of the branch whose children were loaded. */
	value: string;

	/** The loaded children. */
	children: T[];

	/** The new collection, including the loaded children. */
	collection: TreeCollection<T>;
}

export interface TreeViewRootOptions<T = any> {
	/** The tree collection, created with `createTreeCollection`. */
	collection: TreeCollection<T>;

	/**
	 * The type of selection that is allowed in the tree.
	 * @defaultValue "single"
	 */
	selectionMode?: SelectionMode;

	/**
	 * How multiple selection should behave in the tree.
	 * @defaultValue "toggle"
	 */
	selectionBehavior?: SelectionBehavior;

	/** Whether the tree allows empty selection. */
	disallowEmptySelection?: boolean;

	/** The controlled selected values. */
	selectedValue?: string[];

	/** The selected values when initially rendered. */
	defaultSelectedValue?: string[];

	/** Event handler called when the selected values change. */
	onSelectedValueChange?: (value: string[]) => void;

	/** The controlled expanded branch values. */
	expandedValue?: string[];

	/** The expanded branch values when initially rendered. */
	defaultExpandedValue?: string[];

	/** Event handler called when the expanded branch values change. */
	onExpandedValueChange?: (value: string[]) => void;

	/** Whether the nodes have a checkbox state, exposed with `aria-checked`. */
	checkable?: boolean;

	/** The controlled checked leaf values. */
	checkedValue?: string[];

	/** The checked leaf values when initially rendered. */
	defaultCheckedValue?: string[];

	/** Event handler called when the checked leaf values change. */
	onCheckedValueChange?: (value: string[]) => void;

	/**
	 * Whether clicking a branch (or pressing Enter on it) toggles its expansion.
	 * @defaultValue true
	 */
	expandOnClick?: boolean;

	/**
	 * Whether typing a character focuses the next visible node starting with it.
	 * @defaultValue true
	 */
	typeahead?: boolean;

	/**
	 * Loads the children of a lazy branch, i.e. a branch with a `childrenCount` but no children,
	 * the first time it is expanded.
	 */
	loadChildren?: (details: TreeViewLoadChildrenDetails<T>) => Promise<T[]>;

	/** Event handler called when the children of a lazy branch are loaded. */
	onLoadChildrenComplete?: (
		details: TreeViewLoadChildrenCompleteDetails<T>,
	) => void;

	/** Event handler called when `loadChildren` rejects. */
	onLoadChildrenError?: (
		error: unknown,
		details: { value: string; node: T },
	) => void;

	/**
	 * Used to force mounting the content of every branch when more control is needed.
	 * Useful when controlling animation with SolidJS animation libraries.
	 */
	forceMount?: boolean;
}

export interface TreeViewRootCommonProps<_T extends HTMLElement = HTMLElement> {
	id: string;
}

export interface TreeViewRootRenderProps extends TreeViewRootCommonProps {
	dir: "ltr" | "rtl" | undefined;
	children?: JSX.Element;
}

export type TreeViewRootProps<
	TNode = any,
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TreeViewRootOptions<TNode> & Partial<TreeViewRootCommonProps<ElementOf<T>>>;

/**
 * A tree view displays a hierarchical list of items that can be expanded,
 * collapsed, selected and checked.
 */
export function TreeViewRoot<TNode = any, T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TreeViewRootProps<TNode, T>>,
) {
	const defaultId = `treeview-${createUniqueId()}`;

	const mergedProps = merge(
		{ id: defaultId },
		props as TreeViewRootProps<TNode>,
	);

	const others = omit(
		mergedProps,
		"id",
		"collection",
		"selectionMode",
		"selectionBehavior",
		"disallowEmptySelection",
		"selectedValue",
		"defaultSelectedValue",
		"onSelectedValueChange",
		"expandedValue",
		"defaultExpandedValue",
		"onExpandedValueChange",
		"checkable",
		"checkedValue",
		"defaultCheckedValue",
		"onCheckedValueChange",
		"expandOnClick",
		"typeahead",
		"loadChildren",
		"onLoadChildrenComplete",
		"onLoadChildrenError",
		"forceMount",
	);

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => mergedProps.id ?? defaultId;

	const { direction } = useLocale();

	/* -----------------------------------------------------------------------------
	 * Collection
	 * ---------------------------------------------------------------------------*/

	// Memoized so a collection created inline in JSX is created once per change of its inputs.
	const collectionProp = createMemo(() => mergedProps.collection);

	// Lazy loading writes the loaded children here; a new `collection` prop resets it.
	const [collection, setCollection] = createSignal<TreeCollection<TNode>>(() =>
		collectionProp(),
	);

	/* -----------------------------------------------------------------------------
	 * Expansion
	 * ---------------------------------------------------------------------------*/

	const [expandedValue, setExpandedValue] = createControllableSignal<string[]>({
		value: () => mergedProps.expandedValue,
		defaultValue: () => mergedProps.defaultExpandedValue,
		onChange: (value) => mergedProps.onExpandedValueChange?.(value),
	});

	const expandedSet = createMemo(() => new Set(expandedValue() ?? []));

	const visibleCollection = createMemo(
		() => new TreeVisibleCollection(collection(), expandedSet()),
	);

	/* -----------------------------------------------------------------------------
	 * Selection and focus
	 * ---------------------------------------------------------------------------*/

	const selectionState = createMultipleSelectionState({
		selectionMode: () => mergedProps.selectionMode ?? "single",
		selectionBehavior: () => mergedProps.selectionBehavior ?? "toggle",
		disallowEmptySelection: () => mergedProps.disallowEmptySelection,
		selectedKeys: () => mergedProps.selectedValue,
		defaultSelectedKeys: () => mergedProps.defaultSelectedValue,
		onSelectionChange: (keys) => mergedProps.onSelectedValueChange?.([...keys]),
	});

	const selectionManager = new SelectionManager(
		visibleCollection,
		selectionState,
	);

	// The focused node is the only tab stop of the tree. When it gets hidden (a collapsed
	// ancestor, controlled or not) or removed (a new collection), move focus to its nearest
	// visible ancestor, or clear it so the tree itself is the tab stop again.
	createEffect(
		() => ({
			collection: collection(),
			visible: visibleCollection(),
			focusedKey: selectionManager.focusedKey(),
		}),
		({ collection: current, visible, focusedKey }, prev) => {
			if (focusedKey == null || visible.getItem(focusedKey)) {
				return;
			}

			const path = current.has(focusedKey)
				? current.getValuePath(focusedKey)
				: (prev?.collection.getValuePath(focusedKey) ?? []);

			const ancestor = path
				.slice(0, -1)
				.reverse()
				.find(
					(value) =>
						visible.getItem(value) != null &&
						!current.getEntry(value)?.disabled,
				);

			selectionState.setFocusedKey(ancestor);
		},
	);

	/* -----------------------------------------------------------------------------
	 * Checkboxes
	 * ---------------------------------------------------------------------------*/

	const [checkedValue, setCheckedValue] = createControllableSignal<string[]>({
		value: () => mergedProps.checkedValue,
		defaultValue: () => mergedProps.defaultCheckedValue,
		onChange: (value) => mergedProps.onCheckedValueChange?.(value),
	});

	const checkable = () => mergedProps.checkable ?? false;

	const checkedMap = createMemo(() =>
		checkable()
			? collection().getCheckedMap(checkedValue() ?? [])
			: new Map<string, TreeCheckedState>(),
	);

	const getCheckedState = (value: string) => checkedMap().get(value) ?? false;

	const toggleChecked = (value: string) => {
		if (!checkable()) {
			return;
		}

		setCheckedValue([
			...collection().toggleChecked(value, checkedValue() ?? []),
		]);
	};

	/* -----------------------------------------------------------------------------
	 * Lazy loading
	 * ---------------------------------------------------------------------------*/

	const pendingLoads = new Map<string, AbortController>();

	// Collections created by lazy loading. Passing one back as the `collection` prop (the
	// controlled pattern) keeps the other pending loads; any other collection cancels them.
	const loadedCollections = new WeakSet<TreeCollection<TNode>>();

	// Branches whose `loadChildren` resolved to no children: they stay "unloaded"
	// for the collection (`childrenCount` without children) but must not reload.
	const emptyLoadedNodes = new WeakSet<object>();

	// Branches whose state-driven load rejected while still in `expandedValue`, so
	// unrelated state updates do not retry in a loop until collapsed or explicitly expanded.
	const failedExpandedLoads = new Set<string>();

	const [loading, setLoading] = createSignal<ReadonlySet<string>>(new Set());

	const syncLoading = () => setLoading(new Set(pendingLoads.keys()));

	const abortPendingLoads = () => {
		for (const controller of pendingLoads.values()) {
			controller.abort();
		}

		pendingLoads.clear();
	};

	onCleanup(abortPendingLoads);

	createEffect(collectionProp, (current) => {
		if (loadedCollections.has(current)) {
			return;
		}

		failedExpandedLoads.clear();

		if (pendingLoads.size === 0) {
			return;
		}

		abortPendingLoads();
		syncLoading();
	});

	const needsLoad = (
		value: string,
		current: TreeCollection<TNode> = collection(),
		load = mergedProps.loadChildren,
	) => {
		const entry = current.getEntry(value);

		return (
			entry != null &&
			!entry.isLoaded &&
			load != null &&
			!(
				typeof entry.node === "object" &&
				entry.node !== null &&
				emptyLoadedNodes.has(entry.node)
			)
		);
	};

	const loadChildren = (
		value: string,
		current: TreeCollection<TNode> = collection(),
		load = mergedProps.loadChildren,
	) => {
		const entry = current.getEntry(value);

		if (!load || !entry || pendingLoads.has(value)) {
			return;
		}

		const controller = new AbortController();

		pendingLoads.set(value, controller);
		syncLoading();

		const finish = () => {
			if (pendingLoads.get(value) === controller) {
				pendingLoads.delete(value);
			}

			syncLoading();
		};

		new Promise<TNode[]>((resolve) =>
			resolve(
				load({
					node: entry.node,
					value,
					valuePath: current.getValuePath(value),
					indexPath: [...entry.indexPath],
					signal: controller.signal,
				}),
			),
		).then(
			(children) => {
				if (controller.signal.aborted) {
					return;
				}

				let next: TreeCollection<TNode> | undefined;

				flush(() => {
					finish();

					// Apply to the current collection, which may include other loads.
					const current = collection();
					const currentEntry = current.getEntry(value);

					if (!currentEntry || currentEntry.isLoaded) {
						return;
					}

					next = setCollection(current.setChildren(value, children ?? []));
					loadedCollections.add(next);

					const loadedNode = next.getNode(value);

					if (
						(children ?? []).length === 0 &&
						typeof loadedNode === "object" &&
						loadedNode !== null
					) {
						emptyLoadedNodes.add(loadedNode);
					}

					const expanded = expandedValue() ?? [];

					if (!expanded.includes(value)) {
						setExpandedValue([...expanded, value]);
					}

					// A checked unloaded branch is a leaf: hand its state to its loaded leaves.
					const checked = checkedValue() ?? [];

					if (checkable() && checked.includes(value)) {
						const leaves =
							next.getEntry(value)!.childValues.length > 0
								? next.getDescendantValues(value, {
										leavesOnly: true,
										skipDisabled: true,
									})
								: [value];

						setCheckedValue([
							...new Set([...checked.filter((v) => v !== value), ...leaves]),
						]);
					}
				});

				if (next) {
					mergedProps.onLoadChildrenComplete?.({
						value,
						children: children ?? [],
						collection: next,
					});
				}
			},
			(error) => {
				if (controller.signal.aborted) {
					return;
				}

				if (untrack(expandedSet).has(value)) {
					failedExpandedLoads.add(value);
				}

				flush(() => finish());

				mergedProps.onLoadChildrenError?.(error, { value, node: entry.node });
			},
		);
	};

	// Trigger lazy loading when an unloaded branch is expanded through state
	// (`defaultExpandedValue` or controlled `expandedValue`), as well as after
	// parent lazy loads resolve and reveal nested expanded branches.
	createEffect(
		() => ({
			expanded: expandedSet(),
			current: collection(),
			load: mergedProps.loadChildren,
		}),
		({ expanded, current, load }) => {
			for (const value of failedExpandedLoads) {
				if (!expanded.has(value)) {
					failedExpandedLoads.delete(value);
				}
			}

			if (!load) {
				return;
			}

			for (const value of expanded) {
				if (
					!failedExpandedLoads.has(value) &&
					needsLoad(value, current, load)
				) {
					loadChildren(value, current, load);
				}
			}
		},
	);

	/* -----------------------------------------------------------------------------
	 * Expansion actions
	 * ---------------------------------------------------------------------------*/

	const isExpanded = (value: string) => expandedSet().has(value);

	const expand = (...values: string[]) => {
		const current = collection();
		const expanded = expandedSet();
		const toExpand: string[] = [];

		for (const value of values) {
			const entry = current.getEntry(value);

			if (
				!entry?.isBranch ||
				entry.disabled ||
				expanded.has(value) ||
				toExpand.includes(value)
			) {
				continue;
			}

			if (needsLoad(value)) {
				failedExpandedLoads.delete(value);
				loadChildren(value);
				continue;
			}

			toExpand.push(value);
		}

		if (toExpand.length > 0) {
			setExpandedValue([...(expandedValue() ?? []), ...toExpand]);
		}
	};

	const collapse = (value: string) => {
		const entry = collection().getEntry(value);

		if (!entry || entry.disabled || !isExpanded(value)) {
			return;
		}

		// If this hides the focused node, the effect above moves focus to the branch.
		setExpandedValue((expandedValue() ?? []).filter((v) => v !== value));
	};

	const toggleExpanded = (value: string) => {
		if (isExpanded(value)) {
			collapse(value);
		} else {
			expand(value);
		}
	};

	const expandSiblings = (value: string) => {
		expand(...collection().getSiblingValues(value));
	};

	const isLoading = (value: string) => loading().has(value);

	/* -----------------------------------------------------------------------------
	 * Context
	 * ---------------------------------------------------------------------------*/

	const [labelId, setLabelId] = createSignal<string | undefined>(undefined, {
		ownedWrite: true,
	});

	const getNodeState = (node: TNode): TreeViewNodeState<TNode> | undefined => {
		const current = collection();
		const value = current.nodeToValue(node);
		const entry = current.getEntry(value);

		if (!entry) {
			return undefined;
		}

		return {
			value,
			node: entry.node,
			indexPath: [...entry.indexPath],
			valuePath: current.getValuePath(value),
			depth: entry.level,
			isBranch: entry.isBranch,
			disabled: entry.disabled,
			selected: selectionManager.isSelected(value),
			focused: selectionManager.focusedKey() === value,
			expanded: entry.isBranch && isExpanded(value),
			loading: isLoading(value),
			checked: getCheckedState(value),
		};
	};

	// Set by `TreeView.Tree`, which owns the typeahead. Read from event handlers only.
	let typeAheadActive: (() => boolean) | undefined;

	const registerTypeAhead = (isActive: () => boolean) => {
		typeAheadActive = isActive;

		return () => {
			if (typeAheadActive === isActive) {
				typeAheadActive = undefined;
			}
		};
	};

	const focusNode = (value: string) => {
		selectionManager.setFocused(true);
		selectionManager.setFocusedKey(value);
	};

	const context: TreeViewContextValue<TNode> = {
		collection,
		visibleCollection,
		selectionManager: () => selectionManager,
		selectionMode: () => selectionManager.selectionMode(),
		checkable,
		expandOnClick: () => mergedProps.expandOnClick ?? true,
		typeahead: () => mergedProps.typeahead ?? true,
		forceMount: () => mergedProps.forceMount ?? false,
		labelId,
		isExpanded,
		expand,
		collapse,
		toggleExpanded,
		expandSiblings,
		isLoading,
		getCheckedState,
		toggleChecked,
		getNodeState,
		focusNode,
		isTypeAheadActive: () => typeAheadActive?.() ?? false,
		registerTypeAhead,
		registerLabelId: createRegisterId(setLabelId),
		generateId: (part: string) => `${untrack(id)}-${part}`,
	};

	return (
		<TreeViewContext value={context}>
			<Polymorphic<TreeViewRootRenderProps>
				as="div"
				id={id()}
				dir={direction() === "rtl" ? "rtl" : undefined}
				{...others}
			/>
		</TreeViewContext>
	);
}
