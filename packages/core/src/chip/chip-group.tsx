import { composeEventHandlers, type Orientation } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createEffect, createSignal, merge, omit, type Ref } from "solid-js";

import { useLocale } from "../i18n/index.tsx";
import { createListState } from "../list/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createDomCollection } from "../primitives/create-dom-collection/index.ts";
import type { CollectionItemWithRef } from "../primitives/index.ts";
import { createSelectableCollection } from "../selection/index.ts";
import {
	ChipGroupContext,
	type ChipGroupContextValue,
} from "./chip-group-context.tsx";
import { ChipGroupKeyboardDelegate } from "./chip-group-keyboard-delegate.ts";

export interface ChipGroupSingleOptions {
	/** The controlled value (the checked chip's `value`) of the chip group. */
	value?: string | null;

	/**
	 * The value of the chip group when initially rendered.
	 * Useful when you do not need to control the value.
	 */
	defaultValue?: string;

	/** Event handler called when the value changes. */
	onChange?: (value: string | null) => void;

	/**
	 * Whether more than one chip can be checked.
	 * When `false` (default) the group is a `radiogroup` and its chips are `radio`s.
	 */
	multiple?: false;
}

export interface ChipGroupMultipleOptions {
	/** The controlled value (the checked chips' `value`s) of the chip group. */
	value?: string[];

	/**
	 * The value of the chip group when initially rendered.
	 * Useful when you do not need to control the value.
	 */
	defaultValue?: string[];

	/** Event handler called when the value changes. */
	onChange?: (value: string[]) => void;

	/**
	 * Whether more than one chip can be checked.
	 * When `true` the group is a `group` and its chips are `checkbox`es.
	 */
	multiple: true;
}

export type ChipGroupOptions = (
	| ChipGroupSingleOptions
	| ChipGroupMultipleOptions
) & {
	/** Whether the whole chip group is disabled. */
	disabled?: boolean;

	/** The axis the chips are laid out along, used for arrow key navigation. */
	orientation?: Orientation;
};

export interface ChipGroupCommonProps<T extends HTMLElement = HTMLElement> {
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocusIn: JSX.EventHandlerUnion<T, FocusEvent>;
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface ChipGroupRenderProps extends ChipGroupCommonProps {
	role: "group" | "radiogroup";
	tabindex: number | undefined;
	"aria-disabled": "true" | undefined;
	"data-orientation": Orientation;
	"data-disabled": "" | undefined;
}

export type ChipGroupProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ChipGroupOptions & Partial<ChipGroupCommonProps<ElementOf<T>>>;

const MODIFIER_KEYS = new Set(["shiftKey", "ctrlKey", "metaKey", "altKey"]);

/**
 * Returns a view of a keyboard event with its modifier keys reported as
 * released. Chip groups have no range (Shift) or "move without selecting"
 * (Ctrl/Alt) selection: a chip changes state only on Space or a click.
 */
function withoutModifiers<E extends KeyboardEvent>(e: E): E {
	// The proxy target is a plain object: the event may carry non-configurable
	// own properties (proxy invariants would then forbid returning bound methods).
	return new Proxy({} as E, {
		get(_, prop) {
			if (typeof prop === "string" && MODIFIER_KEYS.has(prop)) {
				return false;
			}

			const value = Reflect.get(e, prop, e);

			return typeof value === "function" ? value.bind(e) : value;
		},
	});
}

const NAVIGATION_KEYS = new Set([
	"ArrowUp",
	"ArrowDown",
	"ArrowLeft",
	"ArrowRight",
	"Home",
	"End",
	"PageUp",
	"PageDown",
]);

/**
 * A set of checkable chips.
 *
 * - Single selection (default): a `radiogroup` of `radio` chips. Arrow keys move
 *   focus and check the focused chip; a checked chip cannot be unchecked by
 *   clicking it again.
 * - Multiple selection (`multiple`): a `group` of `checkbox` chips. Arrow keys
 *   move focus; <kbd>Space</kbd> toggles the focused chip.
 *
 * In both modes the group is a single tab stop (roving tabindex).
 */
export function ChipGroup<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ChipGroupProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const mergedProps = merge(
		{ orientation: "horizontal" } as const,
		props as ChipGroupProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"value",
		"defaultValue",
		"onChange",
		"multiple",
		"disabled",
		"orientation",
		"onKeyDown",
		"onMouseDown",
		"onFocusIn",
		"onFocusOut",
	);

	const isMultiple = () => mergedProps.multiple === true;
	const isDisabled = () => mergedProps.disabled ?? false;
	const orientation = () => mergedProps.orientation ?? "horizontal";

	const toKeys = (value: string | string[] | null | undefined) => {
		if (value === undefined) {
			return undefined;
		}

		if (value === null) {
			return [];
		}

		return Array.isArray(value) ? value : [value];
	};

	const [items, setItems] = createSignal<CollectionItemWithRef[]>([]);

	const { DomCollectionProvider } = createDomCollection({
		items,
		onItemsChange: setItems,
	});

	const listState = createListState({
		selectedKeys: () => toKeys(mergedProps.value),
		defaultSelectedKeys: () => toKeys(mergedProps.defaultValue),
		onSelectionChange: (keys) => {
			const value = Array.from(keys);

			if (mergedProps.multiple) {
				mergedProps.onChange?.(value);
			} else {
				// `null` means "no value", since `undefined` means uncontrolled.
				(mergedProps.onChange as ChipGroupSingleOptions["onChange"])?.(
					value[0] ?? null,
				);
			}
		},
		// Radio semantics: a checked radio can't be unchecked by activating it again.
		disallowEmptySelection: () => !isMultiple(),
		selectionMode: () => (isMultiple() ? "multiple" : "single"),
		dataSource: items,
	});

	const selectionManager = () => listState.selectionManager();

	const { direction } = useLocale();

	const delegate = new ChipGroupKeyboardDelegate(
		() => listState.collection(),
		direction,
		orientation,
		() => !isMultiple(),
	);

	// Radio groups check the chip that arrow keys move focus to, but not the one
	// that receives focus when tabbing into the group.
	let isNavigatingWithKeyboard = false;

	const selectableList = createSelectableCollection(
		{
			selectionManager,
			keyboardDelegate: () => delegate,
			disallowEmptySelection: () => !isMultiple(),
			disallowSelectAll: true,
			disallowTypeAhead: true,
			selectOnFocus: () => isNavigatingWithKeyboard && !isMultiple(),
		},
		ref,
	);

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		// Unlike a listbox, Escape must not clear checked chips.
		if (e.key === "Escape") {
			return;
		}

		isNavigatingWithKeyboard = NAVIGATION_KEYS.has(e.key);

		try {
			selectableList.onKeyDown(
				isNavigatingWithKeyboard ? withoutModifiers(e) : e,
			);
		} finally {
			isNavigatingWithKeyboard = false;
		}
	};

	// Keys of chips removed while they held keyboard focus.
	const focusRestoreKeys = new Set<string>();

	// The keys of the collection as of the last run, in order, to tell which
	// chips were removed and who their neighbours were.
	let previousKeys: string[] = [];

	// When chips are removed: drop their values from the selection (so a deleted
	// chip is not reported in later `onChange` calls), and move the roving tab
	// stop (and keyboard focus, if the removed chip had it) to a neighbour.
	createEffect(
		() => ({
			collection: listState.collection(),
			selectedKeys: selectionManager().selectedKeys(),
			focusedKey: selectionManager().focusedKey(),
		}),
		({ collection, selectedKeys, focusedKey }) => {
			const keys = Array.from(collection.getKeys());
			const before = previousKeys;
			previousKeys = keys;

			const removed = new Set(before.filter((k) => !collection.getItem(k)));

			if (removed.size === 0) {
				return;
			}

			const manager = selectionManager();

			const kept = Array.from(selectedKeys).filter((k) => !removed.has(k));

			if (kept.length !== selectedKeys.size) {
				manager.setSelectedKeys(kept);
			}

			// A removed chip that held keyboard focus when it was unmounted.
			const restoreKey = Array.from(removed).find((k) =>
				focusRestoreKeys.has(k),
			);

			for (const k of removed) {
				focusRestoreKeys.delete(k);
			}

			const removedFocusedKey =
				focusedKey != null && removed.has(focusedKey) ? focusedKey : restoreKey;

			if (removedFocusedKey == null) {
				return;
			}

			const isAvailable = (k: string) => {
				const item = collection.getItem(k);
				return item != null && !item.disabled;
			};

			const index = before.indexOf(removedFocusedKey);
			const sibling =
				before.slice(index + 1).find(isAvailable) ??
				before.slice(0, index).reverse().find(isAvailable);

			manager.setFocusedKey(sibling);

			if (restoreKey != null && sibling != null) {
				manager.setFocused(true);
			}
		},
	);

	// Radio semantics: while focus is outside the group, its tab stop is the
	// checked chip, even if focus last moved elsewhere or `value` changed.
	createEffect(
		() => {
			if (isMultiple() || selectionManager().isFocused()) {
				return undefined;
			}

			const selected = selectionManager().firstSelectedKey();
			const item =
				selected != null ? listState.collection().getItem(selected) : undefined;

			return item != null && !item.disabled ? selected : undefined;
		},
		(selected) => {
			if (selected != null) {
				selectionManager().setFocusedKey(selected);
			}
		},
	);

	const context: ChipGroupContextValue = {
		isMultiple,
		isDisabled,
		orientation,
		listState: () => listState,
		restoreFocusAfterRemoval: (key) => {
			focusRestoreKeys.add(key);
		},
	};

	return (
		<DomCollectionProvider>
			<ChipGroupContext value={context}>
				<Polymorphic<ChipGroupRenderProps>
					as="div"
					ref={[setRef, mergedProps.ref]}
					role={isMultiple() ? "group" : "radiogroup"}
					tabindex={isDisabled() ? undefined : selectableList.tabIndex()}
					aria-disabled={isDisabled() ? "true" : undefined}
					data-orientation={orientation()}
					data-disabled={isDisabled() ? "" : undefined}
					onKeyDown={composeEventHandlers([mergedProps.onKeyDown, onKeyDown])}
					onMouseDown={composeEventHandlers([
						mergedProps.onMouseDown,
						selectableList.onMouseDown,
					])}
					onFocusIn={composeEventHandlers([
						mergedProps.onFocusIn,
						selectableList.onFocusIn,
					])}
					onFocusOut={composeEventHandlers([
						mergedProps.onFocusOut,
						selectableList.onFocusOut,
					])}
					{...others}
				/>
			</ChipGroupContext>
		</DomCollectionProvider>
	);
}
