/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/8f2f2acb3d5850382ebe631f055f88c704aa7d17/packages/@react-aria/selection/src/useSelectableCollection.ts
 */

import { callHandler, type Orientation, scrollIntoView } from "@kobalte/utils";
import { createEventListener } from "@solid-primitives/event-listener";
import { getFocusableTreeWalker } from "@solid-primitives/focus";
import { access, type MaybeAccessor } from "@solid-primitives/utils";
import type { JSX } from "@solidjs/web";
import {
	type Accessor,
	createEffect,
	createMemo,
	flush,
	merge,
	onSettled,
	untrack,
} from "solid-js";

import { useLocale } from "../i18n/i18n-provider.tsx";
import { createTypeSelect } from "./create-type-select.ts";
import type {
	FocusStrategy,
	KeyboardDelegate,
	MultipleSelectionManager,
} from "./types.ts";
import { isCtrlKeyPressed, isNonContiguousSelectionModifier } from "./utils.ts";

interface CreateSelectableCollectionProps {
	/** An interface for reading and updating multiple selection state. */
	selectionManager: MaybeAccessor<MultipleSelectionManager>;

	/** A delegate object that implements behavior for keyboard focus movement. */
	keyboardDelegate: MaybeAccessor<KeyboardDelegate>;

	/** Whether the collection or one of its items should be automatically focused upon render. */
	autoFocus?: MaybeAccessor<boolean | FocusStrategy | undefined>;

	/** Whether the autofocus should run on next tick. */
	deferAutoFocus?: MaybeAccessor<boolean | undefined>;

	/** Whether focus should wrap around when the end/start is reached. */
	shouldFocusWrap?: MaybeAccessor<boolean | undefined>;

	/** Whether the collection allows empty selection. */
	disallowEmptySelection?: MaybeAccessor<boolean | undefined>;

	/** Whether the collection allows the user to select all items via keyboard shortcut. */
	disallowSelectAll?: MaybeAccessor<boolean | undefined>;

	/** Whether selection should occur automatically on focus. */
	selectOnFocus?: MaybeAccessor<boolean | undefined>;

	/** Whether typeahead is disabled. */
	disallowTypeAhead?: MaybeAccessor<boolean | undefined>;

	/** Whether the collection items should use virtual focus instead of being focused directly. */
	shouldUseVirtualFocus?: MaybeAccessor<boolean | undefined>;

	/** Whether navigation through tab key is enabled. */
	allowsTabNavigation?: MaybeAccessor<boolean | undefined>;

	/** Whether the collection items are contained in a virtual scroller. */
	isVirtualized?: MaybeAccessor<boolean | undefined>;

	/** When virtualized, the Virtualizer function used to scroll to the item of the key provided. */
	scrollToKey?: (key: string) => void;

	/** The orientation of the selectable collection interactions. */
	orientation?: MaybeAccessor<Orientation | undefined>;
}

/**
 * The focused key as of an event on the collection. When the event's target
 * is one of its items, that item is focused: its own `onFocus` has made it
 * the focused key, but Solid 2.0 batches that write, so until the next flush
 * `focusedKey()` still reads the key from before focus moved (often none).
 */
function focusedKeyOf(e: Event, manager: MultipleSelectionManager) {
	const target = e.target as HTMLElement;
	const targetKey =
		target !== e.currentTarget ? target.dataset?.key : undefined;

	return targetKey != null && !manager.isDisabled(targetKey)
		? targetKey
		: manager.focusedKey();
}

/**
 * Handles interactions with selectable collections.
 * @param props Props for the collection.
 * @param ref The ref attached to the element representing the collection.
 * @param scrollRef The ref attached to the scrollable body. Used to provide automatic scrolling on item focus for non-virtualized collections. If not provided, defaults to the collection ref.
 */
export function createSelectableCollection<
	T extends HTMLElement,
	U extends HTMLElement = T,
>(
	props: CreateSelectableCollectionProps,
	ref: Accessor<T | undefined>,
	scrollRef?: Accessor<U | undefined>,
) {
	const defaultProps: Partial<CreateSelectableCollectionProps> = {
		selectOnFocus: () =>
			access(props.selectionManager).selectionBehavior() === "replace",
	};

	const mergedProps = merge(defaultProps, props);

	const finalScrollRef = () => scrollRef?.() ?? ref();

	const { direction } = useLocale();

	// Set while `tryAutoFocus` synchronously focuses the collection itself
	// (no specific item), so `onFocusIn` below can recognize the resulting
	// native focus event as self-inflicted rather than a real user
	// tabbing-in, and skip its own "auto-focus first item" logic for it.
	let isSelfFocusing = false;

	// Store the scroll position, so we can restore it later.
	let scrollPos = { top: 0, left: 0 };
	createEventListener(
		() => (!access(mergedProps.isVirtualized) ? finalScrollRef() : undefined),
		"scroll",
		() => {
			const scrollEl = finalScrollRef();

			if (!scrollEl) {
				return;
			}

			scrollPos = {
				top: scrollEl.scrollTop,
				left: scrollEl.scrollLeft,
			};
		},
	);

	const { typeSelectHandlers, isTypeAheadActive } = createTypeSelect({
		isDisabled: () => access(mergedProps.disallowTypeAhead),
		keyboardDelegate: () => access(mergedProps.keyboardDelegate),
		selectionManager: () => access(mergedProps.selectionManager),
	});

	// Intercept Space during an active typeahead search in the capture phase,
	// before the focused item's own keydown handler selects it. Regular keys
	// stay in the bubble phase so consumer onKeyDown handlers can still call
	// preventDefault() before typeahead runs.
	createEventListener(
		ref,
		"keydown",
		(e) => {
			if (e.key === " " && isTypeAheadActive()) {
				typeSelectHandlers.onKeyDown(e);
			}
		},
		{ capture: true },
	);

	const orientation = () => access(mergedProps.orientation) ?? "vertical";

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		// Prevent option + tab from doing anything since it doesn't move focus to the cells, only buttons/checkboxes
		if (e.altKey && e.key === "Tab") {
			e.preventDefault();
		}

		const refEl = ref();

		// Keyboard events bubble through portals. Don't handle keyboard events
		// for elements outside the collection (e.g. menus).
		if (!refEl?.contains(e.target as HTMLElement)) {
			return;
		}

		callHandler(e, typeSelectHandlers.onKeyDown);

		const manager = access(mergedProps.selectionManager);
		const selectOnFocus = access(mergedProps.selectOnFocus);

		const navigateToKey = (key: string | undefined) => {
			if (key != null) {
				manager.setFocusedKey(key);

				if (e.shiftKey && manager.selectionMode() === "multiple") {
					manager.extendSelection(key);
				} else if (selectOnFocus && !isNonContiguousSelectionModifier(e)) {
					manager.replaceSelection(key);
				}
			}
		};

		const delegate = access(mergedProps.keyboardDelegate);
		const shouldFocusWrap = access(mergedProps.shouldFocusWrap);

		const focusedKey = focusedKeyOf(e, manager);

		switch (e.key) {
			case orientation() === "vertical" ? "ArrowDown" : "ArrowRight": {
				if (delegate.getKeyBelow) {
					e.preventDefault();

					let nextKey: string | undefined;

					if (focusedKey != null) {
						nextKey = delegate.getKeyBelow(focusedKey);
					} else {
						nextKey = delegate.getFirstKey?.();
					}

					if (nextKey == null && shouldFocusWrap) {
						nextKey = delegate.getFirstKey?.(focusedKey);
					}

					navigateToKey(nextKey);
				}
				break;
			}
			case orientation() === "vertical" ? "ArrowUp" : "ArrowLeft": {
				if (delegate.getKeyAbove) {
					e.preventDefault();

					let nextKey: string | undefined;

					if (focusedKey != null) {
						nextKey = delegate.getKeyAbove(focusedKey);
					} else {
						nextKey = delegate.getLastKey?.();
					}

					if (nextKey == null && shouldFocusWrap) {
						nextKey = delegate.getLastKey?.(focusedKey);
					}

					navigateToKey(nextKey);
				}
				break;
			}
			case orientation() === "vertical" ? "ArrowLeft" : "ArrowUp": {
				if (delegate.getKeyLeftOf) {
					e.preventDefault();

					const isRTL = direction() === "rtl";

					let nextKey: string | undefined;

					if (focusedKey != null) {
						nextKey = delegate.getKeyLeftOf(focusedKey);
					} else {
						nextKey = isRTL
							? delegate.getFirstKey?.()
							: delegate.getLastKey?.();
					}

					navigateToKey(nextKey);
				}
				break;
			}
			case orientation() === "vertical" ? "ArrowRight" : "ArrowDown": {
				if (delegate.getKeyRightOf) {
					e.preventDefault();

					const isRTL = direction() === "rtl";

					let nextKey: string | undefined;

					if (focusedKey != null) {
						nextKey = delegate.getKeyRightOf(focusedKey);
					} else {
						nextKey = isRTL
							? delegate.getLastKey?.()
							: delegate.getFirstKey?.();
					}

					navigateToKey(nextKey);
				}
				break;
			}
			case "Home":
				if (delegate.getFirstKey) {
					e.preventDefault();

					const firstKey = delegate.getFirstKey(
						focusedKey,
						isCtrlKeyPressed(e),
					);

					if (firstKey != null) {
						manager.setFocusedKey(firstKey);

						if (
							isCtrlKeyPressed(e) &&
							e.shiftKey &&
							manager.selectionMode() === "multiple"
						) {
							manager.extendSelection(firstKey);
						} else if (selectOnFocus) {
							manager.replaceSelection(firstKey);
						}
					}
				}
				break;
			case "End":
				if (delegate.getLastKey) {
					e.preventDefault();

					const lastKey = delegate.getLastKey(focusedKey, isCtrlKeyPressed(e));

					if (lastKey != null) {
						manager.setFocusedKey(lastKey);

						if (
							isCtrlKeyPressed(e) &&
							e.shiftKey &&
							manager.selectionMode() === "multiple"
						) {
							manager.extendSelection(lastKey);
						} else if (selectOnFocus) {
							manager.replaceSelection(lastKey);
						}
					}
				}
				break;
			case "PageDown":
				if (delegate.getKeyPageBelow && focusedKey != null) {
					e.preventDefault();
					const nextKey = delegate.getKeyPageBelow(focusedKey);
					navigateToKey(nextKey);
				}
				break;
			case "PageUp":
				if (delegate.getKeyPageAbove && focusedKey != null) {
					e.preventDefault();
					const nextKey = delegate.getKeyPageAbove(focusedKey);
					navigateToKey(nextKey);
				}
				break;
			case "a":
				if (
					isCtrlKeyPressed(e) &&
					manager.selectionMode() === "multiple" &&
					access(mergedProps.disallowSelectAll) !== true
				) {
					e.preventDefault();
					manager.selectAll();
				}
				break;
			case "Escape":
				// Only claim the key when it clears something. Otherwise leave it to a
				// parent layer (e.g. a `Dialog`), which ignores prevented events.
				if (
					!e.defaultPrevented &&
					!access(mergedProps.disallowEmptySelection) &&
					!manager.disallowEmptySelection() &&
					!manager.isEmpty()
				) {
					e.preventDefault();
					manager.clearSelection();
				}
				break;
			case "Tab": {
				if (!access(mergedProps.allowsTabNavigation)) {
					// There may be elements that are "tabbable" inside a collection (e.g. in a grid cell).
					// However, collections should be treated as a single tab stop, with arrow key navigation internally.
					// We don't control the rendering of these, so we can't override the tabIndex to prevent tabbing.
					// Instead, we handle the Tab key, and move focus manually to the first/last tabbable element
					// in the collection, so that the browser default behavior will apply starting from that element
					// rather than the currently focused one.
					if (e.shiftKey) {
						refEl.focus();
					} else {
						const walker = getFocusableTreeWalker(refEl, { tabbable: true });
						let next: HTMLElement | undefined;
						let last: HTMLElement | undefined;
						do {
							last = walker.lastChild() as HTMLElement;
							if (last) {
								next = last;
							}
						} while (last);

						if (next && !next.contains(document.activeElement)) {
							next.focus({ preventScroll: true });
						}
					}
					break;
				}
			}
		}
	};

	const onFocusIn: JSX.EventHandlerUnion<HTMLElement, FocusEvent> = (e) => {
		// This is `tryAutoFocus` focusing the collection itself; it already
		// set `isFocused`/`focusedKey` as intended, so skip re-deriving them.
		if (isSelfFocusing) {
			return;
		}

		const manager = untrack(() => access(mergedProps.selectionManager));
		const delegate = untrack(() => access(mergedProps.keyboardDelegate));
		const selectOnFocus = untrack(() => access(mergedProps.selectOnFocus));

		if (manager.isFocused()) {
			// If a focus event bubbled through a portal, reset focus state.
			if (!e.currentTarget.contains(e.target)) {
				manager.setFocused(false);
			}

			return;
		}

		// Focus events can bubble through portals. Ignore these events.
		if (!e.currentTarget.contains(e.target)) {
			return;
		}

		manager.setFocused(true);

		const focusedKey = focusedKeyOf(e, manager);

		if (focusedKey == null) {
			const navigateToFirstKey = (key: string | undefined) => {
				if (key == null) {
					return;
				}

				manager.setFocusedKey(key);
				// Solid 2.0 batches signal writes; flush so `focusedKey()` is
				// synchronously up to date for the keydown handler that runs
				// immediately after this focus event (e.g. arrow-key navigation
				// right after the collection receives initial focus).
				flush();

				if (selectOnFocus) {
					manager.replaceSelection(key);
				}
			};

			// If the user hasn't yet interacted with the collection, there will be no focusedKey set.
			// Attempt to detect whether the user is tabbing forward or backward into the collection
			// and either focus the first or last item accordingly.
			const relatedTarget = e.relatedTarget as Element;
			if (
				relatedTarget &&
				e.currentTarget.compareDocumentPosition(relatedTarget) &
					Node.DOCUMENT_POSITION_FOLLOWING
			) {
				navigateToFirstKey(
					manager.lastSelectedKey() ?? delegate.getLastKey?.(),
				);
			} else {
				navigateToFirstKey(
					manager.firstSelectedKey() ?? delegate.getFirstKey?.(),
				);
			}
		} else if (!access(mergedProps.isVirtualized)) {
			const scrollEl = finalScrollRef();

			if (scrollEl) {
				// Restore the scroll position to what it was before.
				scrollEl.scrollTop = scrollPos.top;
				scrollEl.scrollLeft = scrollPos.left;

				// Refocus and scroll the focused item into view if it exists within the scrollable region.
				const element = scrollEl.querySelector(
					`[data-key="${CSS.escape(focusedKey)}"]`,
				);

				if (element) {
					// This prevents a flash of focus on the first/last element in the collection
					(element as HTMLElement).focus({ preventScroll: true });
					scrollIntoView(scrollEl, element as HTMLElement);
				}
			}
		}
	};

	const onFocusOut: JSX.EventHandlerUnion<HTMLElement, FocusEvent> = (e) => {
		const manager = access(mergedProps.selectionManager);

		// Don't set blurred and then focused again if moving focus within the collection.
		if (!e.currentTarget.contains(e.relatedTarget as HTMLElement)) {
			manager.setFocused(false);
		}
	};

	const onMouseDown: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		// Ignore events that bubbled through portals.
		if (finalScrollRef() === e.target) {
			// Prevent focus going to the collection when clicking on the scrollbar.
			e.preventDefault();
		}
	};

	const tryAutoFocus = () => {
		const autoFocus = access(mergedProps.autoFocus);

		if (!autoFocus) {
			return;
		}

		const manager = access(mergedProps.selectionManager);
		const delegate = access(mergedProps.keyboardDelegate);

		let focusedKey: string | undefined;

		// Check focus strategy to determine which item to focus
		if (autoFocus === "first") {
			focusedKey = delegate.getFirstKey?.();
		}
		if (autoFocus === "last") {
			focusedKey = delegate.getLastKey?.();
		}

		// If there are any selected keys, make the first one the new focus target
		const selectedKeys = manager.selectedKeys();
		if (selectedKeys.size) {
			focusedKey = selectedKeys.values().next().value;
		}

		manager.setFocused(true);
		manager.setFocusedKey(focusedKey);

		const refEl = ref();

		// If no default focus key is selected, focus the collection itself.
		if (
			refEl &&
			focusedKey == null &&
			!access(mergedProps.shouldUseVirtualFocus)
		) {
			// The focus call below synchronously dispatches a native
			// focus event back into this same collection's `onFocusIn`. Solid
			// batches the `setFocused(true)` write above, so without this guard
			// `onFocusIn` would read stale (pre-write) state and re-run its own
			// "auto-focus first item" logic, stealing focus from the collection
			// itself. A local flag (rather than a global `flush()`) avoids
			// forcing unrelated pending effects elsewhere to run before their
			// DOM refs are ready (e.g. Menu's own deferred submenu auto-focus).
			isSelfFocusing = true;
			refEl.focus({ preventScroll: true });
			isSelfFocusing = false;
		}
	};

	onSettled(() => {
		if (mergedProps.deferAutoFocus) {
			setTimeout(tryAutoFocus, 0); // TODO: does this work EVERY time ?
		} else {
			tryAutoFocus();
		}
	});

	// If not virtualized, scroll the focused element into view when the focusedKey changes.
	// When virtualized, the Virtualizer should handle this.
	createEffect(
		() =>
			[
				finalScrollRef(),
				access(mergedProps.isVirtualized),
				access(mergedProps.selectionManager).focusedKey(),
			] as const,
		([scrollEl, isVirtualized, focusedKey]) => {
			if (isVirtualized) {
				focusedKey && mergedProps.scrollToKey?.(focusedKey);
			} else {
				if (focusedKey && scrollEl) {
					const element = scrollEl.querySelector(
						`[data-key="${CSS.escape(focusedKey)}"]`,
					);

					// Only scroll the collection's own scroll container: a native
					// `element.scrollIntoView` also scrolls the window, e.g. to every
					// Tabs list when it mounts.
					if (element) {
						scrollIntoView(scrollEl, element as HTMLElement);
					}
				}
			}
		},
	);

	// If nothing is focused within the collection, make the collection itself tabbable.
	// This will be marshalled to either the first or last item depending on where focus came from.
	// If using virtual focus, don't set a tabIndex at all so that VoiceOver on iOS 14 doesn't try
	// to move real DOM focus to the element anyway.
	const tabIndex = createMemo(() => {
		if (access(mergedProps.shouldUseVirtualFocus)) {
			return undefined;
		}

		return access(mergedProps.selectionManager).focusedKey() == null ? 0 : -1;
	});

	return {
		tabIndex,
		isTypeAheadActive,
		onKeyDown,
		onMouseDown,
		onFocusIn,
		onFocusOut,
	};
}
