/*
 * Portions of this file are based on code from cmdk.
 * MIT Licensed, Copyright (c) 2022 Paco Coursey.
 *
 * Credits to the cmdk team:
 * https://github.com/pacocoursey/cmdk/blob/main/cmdk/src/index.tsx
 */

import { callHandler, visuallyHiddenStyles } from "@kobalte/utils";
import { isDev, type JSX, type ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	createStore,
	createUniqueId,
	flush,
	merge,
	omit,
	onSettled,
	type Ref,
	Show,
	untrack,
} from "solid-js";
import { createFilter } from "../i18n/index.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createControllableSignal } from "../primitives/index.ts";
import {
	COMMAND_INTL_TRANSLATIONS,
	type CommandIntlTranslations,
} from "./command.intl.ts";
import {
	CommandContext,
	type CommandContextValue,
	type CommandItemEntry,
} from "./command-context.tsx";
import { type CommandFilter, createCommandFilter } from "./command-score.ts";

interface ScoredCommandItem {
	id: string;
	value: string | undefined;
	groupId: string | undefined;
	forceMount: boolean;
	disabled: boolean;
	score: number;
	visible: boolean;
}

export const COMMAND_ITEM_SELECTOR = "[data-kb-command-item]";
export const COMMAND_GROUP_SELECTOR = "[data-kb-command-group]";
const VALID_ITEM_SELECTOR = `${COMMAND_ITEM_SELECTOR}:not([aria-disabled="true"])`;
const SELECTED_ITEM_SELECTOR = `${VALID_ITEM_SELECTOR}[aria-selected="true"]`;
const HIDDEN_GROUP_SELECTOR = `${COMMAND_GROUP_SELECTOR}[hidden]`;
const GROUP_ITEMS_SELECTOR = "[data-kb-command-group-items]";

export interface CommandRootOptions {
	/**
	 * Accessible label for the command menu, rendered visually hidden and used to label the input.
	 * Without it, give `Command.Input` an `aria-label` or `aria-labelledby`.
	 */
	label?: string;

	/** The localized strings of the component. */
	translations?: CommandIntlTranslations;

	/**
	 * Whether items are filtered and sorted against the search query.
	 * Set to `false` when filtering on the server: you then render only the matching items yourself.
	 * @defaultValue true
	 */
	shouldFilter?: boolean;

	/**
	 * Scores how well an item matches the search query: a number between 0 and 1,
	 * where 1 is the best match and 0 hides the item.
	 * Defaults to a locale-aware filter built on `createFilter`.
	 */
	filter?: CommandFilter;

	/** The controlled value of the highlighted item. */
	value?: string;

	/** The value of the highlighted item when initially rendered. */
	defaultValue?: string;

	/** Event handler called when the highlighted item changes. */
	onValueChange?: (value: string) => void;

	/** The controlled search query. */
	search?: string;

	/** The search query when initially rendered. */
	defaultSearch?: string;

	/** Event handler called when the search query changes. */
	onSearchChange?: (search: string) => void;

	/**
	 * Whether keyboard navigation wraps around from the last item to the first and back.
	 * @defaultValue false
	 */
	loop?: boolean;

	/**
	 * Whether moving the pointer over an item should not highlight it.
	 * @defaultValue false
	 */
	disablePointerSelection?: boolean;

	/**
	 * Whether the ctrl+n/j/p/k shortcuts move the highlighted item.
	 * @defaultValue true
	 */
	vimBindings?: boolean;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate ids for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;
}

export interface CommandRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	children: JSX.Element;
}

export interface CommandRootRenderProps extends CommandRootCommonProps {
	tabindex: -1;
}

export type CommandRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CommandRootOptions & Partial<CommandRootCommonProps<ElementOf<T>>>;

/**
 * A command menu: a search input over a list of items that are filtered and sorted as the user types.
 */
export function CommandRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CommandRootProps<T>>,
) {
	const defaultId = `command-${createUniqueId()}`;

	const mergedProps = merge(
		{ id: defaultId, translations: COMMAND_INTL_TRANSLATIONS },
		props as CommandRootProps,
	);

	const others = omit(
		mergedProps,
		"id",
		"ref",
		"children",
		"onKeyDown",
		"label",
		"translations",
		"shouldFilter",
		"filter",
		"value",
		"defaultValue",
		"onValueChange",
		"search",
		"defaultSearch",
		"onSearchChange",
		"loop",
		"disablePointerSelection",
		"vimBindings",
	);

	const generateId = (part: string) =>
		`${untrack(() => mergedProps.id) ?? defaultId}-${part}`;

	const [value, setValueState] = createControllableSignal<string>({
		value: () => mergedProps.value,
		defaultValue: () => mergedProps.defaultValue,
		onChange: (value) => mergedProps.onValueChange?.(value),
	});

	const [search, setSearchState] = createControllableSignal<string>({
		value: () => mergedProps.search,
		defaultValue: () => mergedProps.defaultSearch,
		onChange: (search) => mergedProps.onSearchChange?.(search),
	});

	const defaultFilter = createCommandFilter(
		createFilter({ sensitivity: "base" }),
	);

	const isFiltering = () =>
		(mergedProps.shouldFilter ?? true) && (search() ?? "") !== "";

	const score = (itemValue: string, keywords: string[]) => {
		if (!isFiltering()) {
			return 1;
		}

		if (!itemValue) {
			return 0;
		}

		const filter = mergedProps.filter ?? defaultFilter;

		return filter(itemValue, search() ?? "", keywords);
	};

	// Item registry. Items report themselves from an effect (client only), so it
	// stays empty during SSR; everything derived from it is gated on `isMounted`.
	const [items, setItems] = createStore<Record<string, CommandItemEntry>>({});
	const [groups, setGroups] = createStore<Record<string, true>>({});
	const selectHandlers = new Map<string, () => void>();

	const [isMounted, setIsMounted] = createSignal(false, { ownedWrite: true });
	onSettled(() => {
		setIsMounted(true);
	});

	const [listIdOverride, setListIdOverride] = createSignal<string>();
	const [inputIdOverride, setInputIdOverride] = createSignal<string>();
	const [listInnerRef, setListInnerRef] = createSignal<HTMLElement>();
	const [emptyStatus, setEmptyStatus] = createSignal<string>();
	const [loadingStatus, setLoadingStatus] = createSignal<string>();

	// Loading takes precedence: "no results" is not final while items load.
	const statusText = () => loadingStatus() ?? emptyStatus() ?? "";

	/**
	 * Registered items with their score for the current search. Scored here
	 * rather than read back from the items so the scores always match the
	 * search of the same update (the items score themselves for rendering
	 * with the same function).
	 */
	const entries = createMemo<ScoredCommandItem[]>(() =>
		Object.values(items).map((entry) => {
			const itemScore =
				entry.value === undefined ? 1 : score(entry.value, entry.keywords);

			return {
				id: entry.id,
				value: entry.value,
				groupId: entry.groupId,
				forceMount: entry.forceMount,
				disabled: entry.disabled,
				score: itemScore,
				visible: entry.forceMount || itemScore > 0,
			};
		}),
	);

	const filteredCount = createMemo(
		() =>
			entries().filter((entry) => !entry.forceMount && entry.visible).length,
	);

	if (isDev) {
		const warnedDuplicateValues = new Set<string>();
		createEffect(
			entries,
			(list) => {
				const seen = new Set<string>();
				for (const entry of list) {
					if (!entry.value) {
						continue;
					}
					if (
						seen.has(entry.value) &&
						!warnedDuplicateValues.has(entry.value)
					) {
						warnedDuplicateValues.add(entry.value);
						console.warn(
							`[kobalte]: Duplicate \`Command.Item\` value "${entry.value}". Pass a unique \`value\` prop to each item so keyboard navigation and selection can distinguish them.`,
						);
					}
					seen.add(entry.value);
				}
			},
			{ transparent: true },
		);
	}

	const visibleGroups = createMemo(() => {
		const set = new Set<string>();

		for (const entry of entries()) {
			// A mounted forceMount item keeps its group visible, like cmdk.
			if (entry.groupId && entry.visible) {
				set.add(entry.groupId);
			}
		}

		return set;
	});

	const selectedItemId = createMemo(() => {
		const current = value();

		if (!current) {
			return undefined;
		}

		return entries().find(
			(entry) => entry.visible && !entry.disabled && entry.value === current,
		)?.id;
	});

	/** Items inside a hidden group are not shown, so they cannot be highlighted. */
	const isInHiddenGroup = (item: HTMLElement) =>
		item.closest(HIDDEN_GROUP_SELECTOR) !== null;

	const getValidItems = (list = listInnerRef()) =>
		Array.from(
			list?.querySelectorAll<HTMLElement>(VALID_ITEM_SELECTOR) ?? [],
		).filter((item) => !isInHiddenGroup(item));

	const getSelectedItem = (list = listInnerRef()) =>
		Array.from(
			list?.querySelectorAll<HTMLElement>(SELECTED_ITEM_SELECTOR) ?? [],
		).find((item) => !isInHiddenGroup(item));

	const selectItem = (item: HTMLElement | undefined, scroll = true) => {
		if (!item) {
			return;
		}

		flush(() => setValueState(item.getAttribute("data-value") ?? ""));

		if (scroll) {
			if (item.parentElement?.firstElementChild === item) {
				// First item of a group: bring its heading into view as well.
				item
					.closest(COMMAND_GROUP_SELECTOR)
					?.querySelector("[data-kb-command-group-heading]")
					?.scrollIntoView?.({ block: "nearest" });
			}

			item.scrollIntoView?.({ block: "nearest" });
		}
	};

	const selectFirstItem = (list: HTMLElement) => {
		const first = getValidItems(list)[0];
		const next = first?.getAttribute("data-value") ?? "";

		// Deliberate one-off read: this runs from an effect callback, after the
		// DOM reflects the current search.
		if (next !== (untrack(value) ?? "")) {
			setValueState(next);
		}
	};

	/**
	 * Moves item elements so the DOM order follows the scores, like cmdk does:
	 * items are appended to their container by descending score, then groups
	 * by their best item score (so ungrouped items end up first).
	 */
	const sortDom = (list: HTMLElement, entryList: ScoredCommandItem[]) => {
		const scores = new Map(entryList.map((entry) => [entry.id, entry.score]));
		const groupScores = new Map<string, number>();

		for (const entry of entryList) {
			if (entry.groupId && entry.visible) {
				groupScores.set(
					entry.groupId,
					Math.max(groupScores.get(entry.groupId) ?? 0, entry.score),
				);
			}
		}

		const itemElements = Array.from(
			list.querySelectorAll<HTMLElement>(COMMAND_ITEM_SELECTOR),
		).sort((a, b) => (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0));

		for (const item of itemElements) {
			moveToEnd(list, item);
		}

		const groupElements = Array.from(
			list.querySelectorAll<HTMLElement>(COMMAND_GROUP_SELECTOR),
		).sort(
			(a, b) => (groupScores.get(b.id) ?? 0) - (groupScores.get(a.id) ?? 0),
		);

		for (const group of groupElements) {
			group.parentElement?.appendChild(group);
		}
	};

	/**
	 * Source order of the items and groups, by id. While not filtering every
	 * item renders and Solid keeps the DOM in source order, so the order is
	 * read from the DOM then. Elements that mount while the DOM is sorted are
	 * placed by Solid just before their next sibling in the source, so they
	 * are slotted in before that sibling (see `learnOrder`).
	 */
	let itemOrder: string[] = [];
	let groupOrder: string[] = [];

	const itemElementsOf = (list: HTMLElement) =>
		Array.from(list.querySelectorAll<HTMLElement>(COMMAND_ITEM_SELECTOR));

	const groupElementsOf = (list: HTMLElement) =>
		Array.from(list.querySelectorAll<HTMLElement>(COMMAND_GROUP_SELECTOR));

	/** The item that directly follows `item` in its container, if any. */
	const nextItemOf = (list: HTMLElement, item: HTMLElement) => {
		const sibling = topLevelChild(list, item)?.nextElementSibling;

		if (!sibling) {
			return undefined;
		}

		return sibling.matches(COMMAND_ITEM_SELECTOR)
			? sibling
			: (sibling.querySelector(COMMAND_ITEM_SELECTOR) ?? undefined);
	};

	/** The group that directly follows `group` in its parent, if any. */
	const nextGroupOf = (group: HTMLElement) => {
		const sibling = group.nextElementSibling;
		return sibling?.matches(COMMAND_GROUP_SELECTOR) ? sibling : undefined;
	};

	/** Adds the ids of `elements` missing from `order`, each before the element that follows it. */
	const learnOrder = (
		order: string[],
		elements: HTMLElement[],
		nextOf: (el: HTMLElement) => Element | undefined,
	) => {
		const known = new Set(order);

		// Last to first, so a run of new elements is anchored on the known one after it.
		for (const el of [...elements].reverse()) {
			if (known.has(el.id)) {
				continue;
			}

			const next = nextOf(el);
			const index = next ? order.indexOf(next.id) : -1;

			if (index === -1) {
				order.push(el.id);
			} else {
				order.splice(index, 0, el.id);
			}

			known.add(el.id);
		}
	};

	const snapshotOrder = (list: HTMLElement) => {
		itemOrder = itemElementsOf(list).map((el) => el.id);
		groupOrder = groupElementsOf(list).map((el) => el.id);
	};

	const learnNewElements = (list: HTMLElement) => {
		learnOrder(itemOrder, itemElementsOf(list), (el) => nextItemOf(list, el));
		learnOrder(groupOrder, groupElementsOf(list), nextGroupOf);
	};

	/** Puts items and groups back in their source order. */
	const restoreDom = (list: HTMLElement) => {
		const itemPositions = new Map(itemOrder.map((id, i) => [id, i]));
		const groupPositions = new Map(groupOrder.map((id, i) => [id, i]));
		const position = (positions: Map<string, number>, el: Element) =>
			positions.get(el.id) ?? Number.MAX_SAFE_INTEGER;

		const itemElements = itemElementsOf(list).sort(
			(a, b) => position(itemPositions, a) - position(itemPositions, b),
		);

		for (const item of itemElements) {
			moveToEnd(list, item);
		}

		const groupElements = groupElementsOf(list).sort(
			(a, b) => position(groupPositions, a) - position(groupPositions, b),
		);

		for (const group of groupElements) {
			group.parentElement?.appendChild(group);
		}
	};

	let hasSortedDom = false;

	// Keep the source order current when the items are only reordered (same
	// items, so the registry and the effect below do not change), e.g. before
	// a controlled `search` starts filtering.
	createEffect(listInnerRef, (list) => {
		if (!list || typeof MutationObserver === "undefined") {
			return;
		}

		const observer = new MutationObserver(() => {
			if (!hasSortedDom && !untrack(isFiltering)) {
				snapshotOrder(list);
			}
		});

		observer.observe(list, { childList: true, subtree: true });

		return () => observer.disconnect();
	});

	createEffect(
		() => ({
			list: listInnerRef(),
			search: search() ?? "",
			isFiltering: isFiltering(),
			entries: entries(),
			groupIds: Object.keys(groups),
			// Re-run when the highlighted value stops (or starts) matching an
			// item, so a value cleared or changed from outside falls back to
			// the first item.
			selectedItemId: selectedItemId(),
		}),
		(state, prev) => {
			const list = state.list;

			if (!list) {
				return;
			}

			if (state.isFiltering) {
				learnNewElements(list);
				sortDom(list, state.entries);
				hasSortedDom = true;
			} else {
				if (hasSortedDom) {
					learnNewElements(list);
					restoreDom(list);
					hasSortedDom = false;
				}

				// Every item renders while not filtering, in source order.
				snapshotOrder(list);
			}

			const searchChanged = prev !== undefined && prev.search !== state.search;

			if (searchChanged || !getSelectedItem(list)) {
				selectFirstItem(list);
			}
		},
	);

	const updateSelectedToIndex = (index: number) => {
		selectItem(getValidItems()[index]);
	};

	const updateSelectedByItem = (change: 1 | -1) => {
		const validItems = getValidItems();
		const selected = getSelectedItem();
		const index = selected ? validItems.indexOf(selected) : -1;
		let next = validItems[index + change];

		if (mergedProps.loop) {
			next =
				index + change < 0
					? validItems[validItems.length - 1]
					: index + change === validItems.length
						? validItems[0]
						: validItems[index + change];
		}

		selectItem(next);
	};

	const updateSelectedByGroup = (change: 1 | -1) => {
		const list = listInnerRef();
		const selected = getSelectedItem();
		const currentGroup = selected?.closest<HTMLElement>(COMMAND_GROUP_SELECTOR);

		if (list && currentGroup) {
			const groupElements = Array.from(
				list.querySelectorAll<HTMLElement>(
					`${COMMAND_GROUP_SELECTOR}:not([hidden])`,
				),
			);

			let index = groupElements.indexOf(currentGroup) + change;

			while (index >= 0 && index < groupElements.length) {
				const item =
					groupElements[index].querySelector<HTMLElement>(VALID_ITEM_SELECTOR);

				if (item) {
					selectItem(item);
					return;
				}

				index += change;
			}
		}

		updateSelectedByItem(change);
	};

	const last = () => updateSelectedToIndex(getValidItems().length - 1);

	const next = (e: KeyboardEvent) => {
		e.preventDefault();

		if (e.metaKey) {
			last();
		} else if (e.altKey) {
			updateSelectedByGroup(1);
		} else {
			updateSelectedByItem(1);
		}
	};

	const prev = (e: KeyboardEvent) => {
		e.preventDefault();

		if (e.metaKey) {
			updateSelectedToIndex(0);
		} else if (e.altKey) {
			updateSelectedByGroup(-1);
		} else {
			updateSelectedByItem(-1);
		}
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		callHandler(e, mergedProps.onKeyDown);

		// Ignore key presses while an IME composition is in progress.
		const isComposing = e.isComposing || e.keyCode === 229;

		if (e.defaultPrevented || isComposing) {
			return;
		}

		// Only handle keys pressed in the input, the listbox or the root itself:
		// a control nested in the command (a button in an item, a footer action)
		// keeps its own Enter and arrow key behaviour.
		const target = e.target as HTMLElement;

		if (
			target !== e.currentTarget &&
			target.id !== context.inputId() &&
			target.id !== context.listId()
		) {
			return;
		}

		const vimBindings = mergedProps.vimBindings ?? true;

		switch (e.key) {
			case "n":
			case "j":
				if (vimBindings && e.ctrlKey) {
					next(e);
				}
				break;
			case "ArrowDown":
				next(e);
				break;
			case "p":
			case "k":
				if (vimBindings && e.ctrlKey) {
					prev(e);
				}
				break;
			case "ArrowUp":
				prev(e);
				break;
			case "Home":
				e.preventDefault();
				updateSelectedToIndex(0);
				break;
			case "End":
				e.preventDefault();
				last();
				break;
			case "Enter": {
				const item = getSelectedItem();

				if (item) {
					e.preventDefault();
					selectHandlers.get(item.id)?.();
				}
				break;
			}
		}
	};

	const context: CommandContextValue = {
		search: () => search() ?? "",
		setSearch: (next) => {
			// Take the source order right before filtering starts, while every
			// item still renders in source order: a reorder alone does not change
			// the registry, so the effect may not have taken it.
			const list = listInnerRef();

			if (list && !hasSortedDom && !untrack(isFiltering)) {
				snapshotOrder(list);
			}

			setSearchState(next);
		},
		value: () => value() ?? "",
		setValue: (next) => setValueState(next),
		isFiltering,
		filteredCount,
		isMounted,
		selectedItemId,
		disablePointerSelection: () => mergedProps.disablePointerSelection ?? false,
		label: () => mergedProps.label,
		translations: () => mergedProps.translations ?? COMMAND_INTL_TRANSLATIONS,
		score,
		isGroupVisible: (groupId) => visibleGroups().has(groupId),
		listId: () => listIdOverride() ?? generateId("list"),
		inputId: () => inputIdOverride() ?? generateId("input"),
		labelId: () => generateId("label"),
		upsertItem: (entry) => {
			setItems((draft) => {
				draft[entry.id] = entry;
			});
		},
		removeItem: (id) => {
			setItems((draft) => {
				delete draft[id];
			});
		},
		registerGroup: (id) => {
			setGroups((draft) => {
				draft[id] = true;
			});

			return () =>
				setGroups((draft) => {
					delete draft[id];
				});
		},
		registerSelectHandler: (id, handler) => {
			selectHandlers.set(id, handler);

			return () => {
				if (selectHandlers.get(id) === handler) {
					selectHandlers.delete(id);
				}
			};
		},
		registerListId: (id) => {
			setListIdOverride(id);
			return () => setListIdOverride(undefined);
		},
		registerInputId: (id) => {
			setInputIdOverride(id);
			return () => setInputIdOverride(undefined);
		},
		setListInnerRef: (el) => setListInnerRef(() => el),
		registerStatus: (kind, text) => {
			const setStatus = kind === "empty" ? setEmptyStatus : setLoadingStatus;

			setStatus(text);
			return () => setStatus(undefined);
		},
		generateId,
	};

	return (
		<CommandContext value={context}>
			<Polymorphic<CommandRootRenderProps>
				as="div"
				ref={untrack(() => mergedProps.ref)}
				id={mergedProps.id}
				tabindex={-1}
				onKeyDown={onKeyDown}
				{...others}
			>
				<Show when={mergedProps.label}>
					<label
						for={context.inputId()}
						id={context.labelId()}
						style={visuallyHiddenStyles}
					>
						{mergedProps.label}
					</label>
				</Show>
				<div
					role="status"
					aria-live="polite"
					aria-atomic="true"
					style={visuallyHiddenStyles}
				>
					{statusText()}
				</div>
				{mergedProps.children}
			</Polymorphic>
		</CommandContext>
	);
}

/** The direct child of the item's container (its group, or the list) that holds `item`. */
function topLevelChild(list: HTMLElement, item: HTMLElement) {
	const groupItems = item.closest<HTMLElement>(GROUP_ITEMS_SELECTOR);
	const container = groupItems && list.contains(groupItems) ? groupItems : list;

	let child: HTMLElement | null = item;

	while (child && child.parentElement !== container) {
		child = child.parentElement;
	}

	return child ?? undefined;
}

/** Appends `item` (or the direct child of its container that holds it) to the end of that container. */
function moveToEnd(list: HTMLElement, item: HTMLElement) {
	const child = topLevelChild(list, item);

	child?.parentElement?.appendChild(child);
}
