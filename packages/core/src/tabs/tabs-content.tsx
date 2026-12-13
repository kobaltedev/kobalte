/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/6b51339cca0b8344507d3c8e81e7ad05d6e75f9b/packages/@react-aria/tabs/src/useTabPanel.ts
 */

import type { Orientation } from "@kobalte/utils";
import { getFocusableTreeWalker } from "@solid-primitives/focus";
import { createPresence } from "@solid-primitives/presence";
import type { ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createSignal,
	omit,
	type Ref,
	Show,
	untrack,
} from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useTabsContext } from "./tabs-context.tsx";

export interface TabsContentOptions {
	/** The unique key that associates the tab panel with a tab. */
	value: string;

	/**
	 * Used to force mounting when more control is needed.
	 * Useful when controlling animation with SolidJS animation libraries.
	 */
	forceMount?: boolean;
}

export interface TabsContentCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
}

export interface TabsContentRenderProps extends TabsContentCommonProps {
	role: "tabpanel";
	tabindex: number | undefined;
	"aria-labelledby": string | undefined;
	"data-orientation": Orientation;
	"data-selected": string | undefined;
}

export type TabsContentProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TabsContentOptions & Partial<TabsContentCommonProps<ElementOf<T>>>;

/**
 * Contains the content associated with a tab trigger.
 */
export function TabsContent<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TabsContentProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement>();

	const context = useTabsContext();

	const others = omit(
		props as TabsContentProps,
		"ref",
		"id",
		"value",
		"forceMount",
	);

	const [tabIndex, setTabIndex] = createSignal<number | undefined>(0);

	const id = () => props.id ?? context.generateContentId(props.value);

	// Triggers register their id in an effect, which doesn't run on the server or before
	// the first render, so fall back to the id a trigger generates by default.
	const triggerId = () =>
		context.triggerIdsMap().get(props.value) ??
		context.generateTriggerId(props.value);

	const isSelected = () => context.listState().selectedKey() === props.value;

	const { isMounted: present } = createPresence(
		() => props.forceMount || isSelected() || undefined,
		{ transitionDuration: 0, animations: true, element: ref },
	);

	// Set while the observer below is active; lets the selection effect re-check
	// the panel without tearing down and recreating the observer.
	let recheckTabIndex: (() => void) | undefined;

	createEffect(
		() => [ref(), present()] as const,
		([refEl, isPresent]) => {
			if (refEl == null || !isPresent) {
				return;
			}

			let timeoutId: ReturnType<typeof setTimeout> | undefined;

			const updateTabIndex = () => {
				timeoutId = undefined;

				// A panel that is not rendered (e.g. a hidden `forceMount` panel) contains no visible
				// tabbable element, so the walk would find none: skip it.
				if (refEl.checkVisibility?.({ visibilityProperty: true }) === false) {
					setTabIndex(0);
					return;
				}

				// Detect if there are any tabbable elements and update the tabIndex accordingly.
				const walker = getFocusableTreeWalker(refEl, { tabbable: true });
				setTabIndex(walker.nextNode() ? undefined : 0);
			};

			updateTabIndex();

			recheckTabIndex = () => {
				clearTimeout(timeoutId);
				updateTabIndex();
			};

			// The walk reads the computed style of each candidate's ancestors, so run it once
			// per burst of mutations (e.g. streamed content) instead of once per mutation.
			const observer = new MutationObserver(() => {
				if (timeoutId === undefined) {
					timeoutId = setTimeout(updateTabIndex, 100);
				}
			});

			// Update when new elements are inserted, or the tabindex/disabled attribute updates.
			observer.observe(refEl, {
				subtree: true,
				childList: true,
				attributes: true,
				attributeFilter: ["tabindex", "disabled"],
			});

			return () => {
				observer.disconnect();
				clearTimeout(timeoutId);
				recheckTabIndex = undefined;
			};
		},
	);

	// Showing or hiding a `forceMount` panel usually happens through CSS on
	// `data-selected`, which the observer does not see, so check again on selection.
	createEffect(isSelected, () => recheckTabIndex?.(), { defer: true });

	createEffect(
		() => [props.value, id()] as const,
		([value, contentId]) => {
			context.registerContentId(value, contentId);
		},
	);

	return (
		<Show when={present()}>
			<Polymorphic<TabsContentRenderProps>
				as="div"
				ref={[setRef, untrack(() => (props as TabsContentProps).ref)]}
				id={id()}
				role="tabpanel"
				tabindex={tabIndex()}
				aria-labelledby={triggerId()}
				data-orientation={context.orientation()}
				data-selected={isSelected() ? "" : undefined}
				{...others}
			/>
		</Show>
	);
}
