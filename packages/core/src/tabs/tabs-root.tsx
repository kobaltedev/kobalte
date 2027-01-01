/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/6b51339cca0b8344507d3c8e81e7ad05d6e75f9b/packages/@react-stately/tabs/src/useTabListState.ts
 * https://github.com/adobe/react-spectrum/blob/6b51339cca0b8344507d3c8e81e7ad05d6e75f9b/packages/@react-aria/tabs/src/useTabList.ts
 */

import type { Orientation } from "@kobalte/utils";
import type { ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	omit,
	untrack,
} from "solid-js";

import {
	createSingleSelectListState,
	type FocusTarget,
	type SingleSelectListState,
} from "../list/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import type { CollectionItemWithRef } from "../primitives/create-collection/index.ts";
import { createDomCollection } from "../primitives/create-dom-collection/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import { TabsContext, type TabsContextValue } from "./tabs-context.tsx";
import type { TabsActivationMode } from "./types.ts";

export interface TabsRootOptions {
	/** The controlled value of the tab to activate. */
	value?: string;

	/**
	 * The value of the tab that should be active when initially rendered.
	 * Useful when you do not need to control the state.
	 */
	defaultValue?: string;

	/** Event handler called when the value changes. */
	onChange?: (value: string) => void;

	/** The orientation of the tabs. */
	orientation?: Orientation;

	/** Whether tabs are activated automatically on focus or manually. */
	activationMode?: TabsActivationMode;

	/** Whether the tabs are disabled. */
	disabled?: boolean;
}

export interface TabsRootCommonProps<_T extends HTMLElement = HTMLElement> {
	id?: string;
}

export interface TabsRootRenderProps extends TabsRootCommonProps {
	"data-orientation": Orientation;
}

export type TabsRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TabsRootOptions & Partial<TabsRootCommonProps<ElementOf<T>>>;

/**
 * A set of layered sections of content, known as tab panels, that display one panel of content at a time.
 * `Tabs` contains all the parts of a tabs component and provide context for its children.
 */
export function TabsRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TabsRootProps<T>>,
) {
	const defaultId = `tabs-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{
			id: defaultId,
			orientation: "horizontal",
			activationMode: "automatic",
		} as const,
		props as TabsRootProps,
	);

	const others = omit(
		mergedProps,
		"value",
		"defaultValue",
		"onChange",
		"orientation",
		"activationMode",
		"disabled",
	);

	const [items, setItems] = createSignal<CollectionItemWithRef[]>([]);

	const { DomCollectionProvider } = createDomCollection({
		items,
		onItemsChange: setItems,
	});

	const isControlled = () => mergedProps.value !== undefined;

	// The requested key: the controlled value, or the uncontrolled selection.
	// A new object per selection, so selecting the key it already holds (e.g.
	// a `defaultValue` whose tab was replaced by the fallback and came back)
	// still counts as a change.
	const [request, setRequest] = createSignal<{ key: string | undefined }>(
		() => ({
			key: mergedProps.value ?? untrack(() => mergedProps.defaultValue),
		}),
	);

	// The selected key and the key the tabs resolve to, derived in one place
	// so no effect has to write a fallback into the selection. The history it
	// needs (which request the held key answered) is carried in the previous
	// value, not in outside variables.
	const selection = createMemo<SelectionState>(
		(prev) => {
			const current = request();
			const list = items();
			const has = (key: string | undefined) =>
				key != null && list.some((item) => item.key === key);
			const fallback = getFirstEnabledKey(list);

			// Controlled: the value is shown as is, so a value that matches no
			// tab shows no tab selected (the parent is told about the fallback,
			// see below). With no tab registered yet (e.g. on the server) the
			// value is kept, so its content still renders.
			if (isControlled()) {
				return {
					request: current,
					key: current.key,
					resolved: has(current.key) ? current.key : (fallback ?? current.key),
				};
			}

			// Uncontrolled: the fallback holds like a selection would. A tab
			// inserted before it does not take the selection, and the requested
			// tab coming back does not take it back until it is selected again.
			// `prev.request` is the request seen when the output last changed
			// (see `equals`), so a request that left the output as it was still
			// counts as new on a later run. Either way the requested tab is the
			// newest request, so it is the one to select once it exists.
			const changed = current !== prev?.request;
			let key: string | undefined;
			if (has(current.key) && (changed || !has(prev?.key))) {
				key = current.key;
			} else if (has(prev?.key)) {
				key = prev!.key;
			} else {
				key = fallback ?? current.key;
			}

			return { request: current, key, resolved: key };
		},
		{
			// A new request that leaves both keys as they were changes nothing
			// downstream. In particular, a controlling parent writing the
			// reported fallback back into `value` does not re-run the readers.
			equals: (a, b) => a.key === b.key && a.resolved === b.resolved,
		},
	);

	const selectedKey = createMemo(() => selection().key);
	const resolvedKey = createMemo(() => selection().resolved);

	// The focused key starts on the resolved tab and moves with it while the
	// tablist does not have focus. A new object only when the key changes.
	const focusTarget = createMemo<FocusTarget>((prev) => {
		const key = resolvedKey();
		if (prev && prev.key === key) {
			return prev;
		}
		return {
			key,
			follow: !prev || !untrack(() => listState.selectionManager().isFocused()),
		};
	});

	const singleSelectState = createSingleSelectListState({
		// `null` rather than `undefined` when no tab is selected, so the list
		// state stays controlled and never keeps a key the parent did not take.
		selectedKey: () => (selectedKey() ?? null) as string | undefined,
		onSelectionChange: (key) => {
			if (!isControlled()) {
				setRequest({ key });
			}
			mergedProps.onChange?.(String(key));
		},
		dataSource: items,
		focusTarget,
	});

	const listState: SingleSelectListState = {
		...singleSelectState,
		selectedKey,
	};

	// The fallback to report: a new object whenever the resolved key differs
	// from the requested one after either changed. When they agree again (a
	// controlling parent wrote the fallback back) the previous report is
	// kept, so the write-back does not run the effect again.
	const fallbackReport = createMemo<{ key: string } | undefined>((prev) => {
		const key = resolvedKey();
		return key != null && key !== request().key ? { key } : prev;
	});

	// Tell the parent about an auto-selected tab. Nothing reactive is written
	// here: the selection already resolved to it.
	createEffect(fallbackReport, (report) => {
		if (report) {
			untrack(() => mergedProps.onChange?.(report.key));
		}
	});

	// The trigger element of the selected tab, derived from the registered
	// items. Keeps the last found element while the selected key has no
	// trigger (e.g. while the triggers register).
	const [selectedTab, setSelectedTab] = createSignal<HTMLElement | undefined>(
		(prev) => {
			const key = selectedKey();
			const item = items().find((item) => item.key === key);
			return (item?.ref() as HTMLElement | undefined) ?? prev;
		},
	);

	// associated value/trigger ids and value/content ids, registered by the parts in an effect.
	// Kept in signals so the parts that read them update once an id is registered.
	const [triggerIdsMap, setTriggerIdsMap] = createSignal(
		new Map<string, string>(),
		{ equals: false },
	);
	const [contentIdsMap, setContentIdsMap] = createSignal(
		new Map<string, string>(),
		{ equals: false },
	);

	const context: TabsContextValue = {
		isDisabled: () => mergedProps.disabled ?? false,
		orientation: () => mergedProps.orientation!,
		activationMode: () => mergedProps.activationMode!,
		triggerIdsMap,
		contentIdsMap,
		registerTriggerId: (value, id) =>
			setTriggerIdsMap((map) => map.set(value, id)),
		registerContentId: (value, id) =>
			setContentIdsMap((map) => map.set(value, id)),
		listState: () => listState,
		selectedTab,
		setSelectedTab,
		generateTriggerId: (value) => `${others.id!}-trigger-${value}`,
		generateContentId: (value) => `${others.id!}-content-${value}`,
	};

	return (
		<DomCollectionProvider>
			<TabsContext value={context}>
				<Polymorphic<TabsRootRenderProps>
					as="div"
					data-orientation={context.orientation()}
					{...others}
				/>
			</TabsContext>
		</DomCollectionProvider>
	);
}

interface SelectionState {
	/** The request this state was derived from. */
	request: { key: string | undefined };

	/** The selected key. */
	key: string | undefined;

	/** The selected key, or the fallback a controlled value resolves to. */
	resolved: string | undefined;
}

/**
 * The key of the first enabled tab, or of the first tab when every tab is
 * disabled.
 */
function getFirstEnabledKey(
	items: CollectionItemWithRef[],
): string | undefined {
	return (items.find((item) => !item.disabled) ?? items[0])?.key;
}
