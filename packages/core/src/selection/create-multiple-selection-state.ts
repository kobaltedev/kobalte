/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/bfce84fee12a027d9cbc38b43e1747e3e4b4b169/packages/@react-stately/selection/src/useMultipleSelectionState.ts
 */

import { access, type MaybeAccessor } from "@solid-primitives/utils";
import {
	type Accessor,
	createEffect,
	createMemo,
	createSignal,
	merge,
	untrack,
} from "solid-js";

import { createControllableSelectionSignal } from "./create-controllable-selection-signal.ts";
import {
	type MultipleSelection,
	type MultipleSelectionState,
	Selection,
	type SelectionBehavior,
} from "./types.ts";
import { convertSelection, isSameSelection } from "./utils.ts";

export interface CreateMultipleSelectionStateProps extends MultipleSelection {
	/** How multiple selection should behave in the collection. */
	selectionBehavior?: MaybeAccessor<SelectionBehavior | undefined>;

	/** Whether onSelectionChange should fire even if the new set of keys is the same as the last. */
	allowDuplicateSelectionEvents?: MaybeAccessor<boolean | undefined>;
}

export interface CreateMultipleSelectionStateOptions {
	/**
	 * A focused key signal owned by the caller, used instead of an internal one
	 * (e.g. when the focused key must be derived from a collection).
	 */
	focusedKey?: [
		focusedKey: Accessor<string | undefined>,
		setFocusedKey: (key?: string) => void,
	];
}

/**
 * Manages state for multiple selection and focus in a collection.
 */
export function createMultipleSelectionState(
	props: CreateMultipleSelectionStateProps,
	options: CreateMultipleSelectionStateOptions = {},
): MultipleSelectionState {
	const mergedProps = merge(
		{
			selectionMode: "none",
			selectionBehavior: "toggle",
		} as const,
		props,
	);

	const [isFocused, setFocused] = createSignal(false);
	const [focusedKey, setFocusedKey] =
		options.focusedKey ?? createSignal<string>();

	const selectedKeysProp = createMemo(() => {
		const selection = access(mergedProps.selectedKeys);

		if (selection != null) {
			return convertSelection(selection);
		}

		return selection;
	});

	const defaultSelectedKeys = createMemo(() => {
		const defaultSelection = access(mergedProps.defaultSelectedKeys);

		if (defaultSelection != null) {
			return convertSelection(defaultSelection);
		}

		return new Selection();
	});

	const [selectedKeys, _setSelectedKeys] = createControllableSelectionSignal({
		value: selectedKeysProp,
		defaultValue: defaultSelectedKeys,
		onChange: (value) => mergedProps.onSelectionChange?.(value),
	});

	const [selectionBehavior, setSelectionBehavior] =
		createSignal<SelectionBehavior>(
			// The initial value only; the effect below syncs later changes.
			untrack(() => access(mergedProps.selectionBehavior)!),
		);

	const selectionMode = () => access(mergedProps.selectionMode)!;
	const disallowEmptySelection = () =>
		access(mergedProps.disallowEmptySelection) ?? false;

	const setSelectedKeys = (keys: Set<string>) => {
		if (
			access(mergedProps.allowDuplicateSelectionEvents) ||
			!isSameSelection(keys, selectedKeys())
		) {
			_setSelectedKeys(keys);
		}
	};

	// If the selectionBehavior prop is set to replace, but the current state is toggle (e.g. due to long press
	// to enter selection mode on touch), and the selection becomes empty, reset the selection behavior.
	createEffect(
		() => {
			const selection = selectedKeys();
			return (
				access(mergedProps.selectionBehavior) === "replace" &&
				selectionBehavior() === "toggle" &&
				typeof selection === "object" &&
				selection.size === 0
			);
		},
		(shouldReset) => {
			if (shouldReset) setSelectionBehavior("replace");
		},
	);

	// If the selectionBehavior prop changes, update the state as well.
	createEffect(
		() => access(mergedProps.selectionBehavior) ?? "toggle",
		(behavior) => {
			setSelectionBehavior(behavior);
		},
	);

	return {
		selectionMode,
		disallowEmptySelection,
		selectionBehavior,
		setSelectionBehavior,
		isFocused,
		setFocused,
		focusedKey,
		setFocusedKey,
		selectedKeys,
		setSelectedKeys,
	};
}
