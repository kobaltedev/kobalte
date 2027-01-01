/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/21a7c97dc8efa79fecca36428eec49f187294085/packages/react/collapsible/src/Collapsible.tsx
 */

import type { ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	createMemo,
	createSignal,
	createUniqueId,
	omit,
	untrack,
} from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createDisclosureState } from "../primitives/create-disclosure-state/index.ts";
import { createRegisterId } from "../primitives/create-register-id/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	CollapsibleContext,
	type CollapsibleContextValue,
	type CollapsibleDataSet,
} from "./collapsible-context.tsx";

export interface CollapsibleRootOptions {
	/** The controlled open state of the collapsible. */
	open?: boolean;

	/**
	 * The default open state when initially rendered.
	 * Useful when you do not need to control the open state.
	 */
	defaultOpen?: boolean;

	/** Event handler called when the open state of the collapsible changes. */
	onOpenChange?: (isOpen: boolean) => void;

	/** Whether the collapsible is disabled. */
	disabled?: boolean;

	/**
	 * Used to force mounting the collapsible content when more control is needed.
	 * Useful when controlling animation with SolidJS animation libraries.
	 */
	forceMount?: boolean;
}

export interface CollapsibleRootCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	id: string;
}

export interface CollapsibleRootRenderProps
	extends CollapsibleRootCommonProps,
		CollapsibleDataSet {}

export type CollapsibleRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CollapsibleRootOptions & Partial<CollapsibleRootCommonProps<ElementOf<T>>>;

/**
 * An interactive component which expands/collapses a content.
 */
export function CollapsibleRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CollapsibleRootProps<T>>,
) {
	const defaultId = `collapsible-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{ id: defaultId },
		props as CollapsibleRootProps,
	);

	const others = omit(
		mergedProps,
		"open",
		"defaultOpen",
		"onOpenChange",
		"disabled",
		"forceMount",
	);

	const [contentId, setContentId] = createSignal<string | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	const disclosureState = createDisclosureState({
		open: () => mergedProps.open,
		defaultOpen: () => mergedProps.defaultOpen,
		onOpenChange: (isOpen) => mergedProps.onOpenChange?.(isOpen),
	});

	const dataset: Accessor<CollapsibleDataSet> = createMemo(() => ({
		"data-expanded": disclosureState.isOpen() ? "" : undefined,
		"data-closed": !disclosureState.isOpen() ? "" : undefined,
		"data-disabled": mergedProps.disabled ? "" : undefined,
	}));

	const context: CollapsibleContextValue = {
		dataset,
		isOpen: disclosureState.isOpen,
		disabled: () => mergedProps.disabled ?? false,
		shouldMount: () => mergedProps.forceMount || disclosureState.isOpen(),
		contentId,
		toggle: disclosureState.toggle,
		generateId: (suffix: string) => `${untrack(() => others.id)}-${suffix}`,
		registerContentId: createRegisterId(setContentId),
	};

	return (
		<CollapsibleContext value={context}>
			<Polymorphic<CollapsibleRootRenderProps>
				as="div"
				{...dataset()}
				{...others}
			/>
		</CollapsibleContext>
	);
}
