/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/c183944ce6a8ca1cf280a1c7b88d2ba393dd0252/packages/@react-aria/accordion/src/useAccordion.ts
 */

import { callHandler, composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import { createListState, createSelectableList } from "../list/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import type { CollectionItemWithRef } from "../primitives/create-collection/index.ts";
import { createDomCollection } from "../primitives/create-dom-collection/index.ts";
import {
	AccordionContext,
	type AccordionContextValue,
} from "./accordion-context.tsx";

export interface AccordionRootOptions {
	/** The controlled value of the accordion item(s) to expand. */
	value?: string[];

	/**
	 * The value of the accordion item(s) to expand when initially rendered.
	 * Useful when you do not need to control the state.
	 */
	defaultValue?: string[];

	/** Event handler called when the value changes. */
	onChange?: (value: string[]) => void;

	/** Whether multiple items can be opened at the same time. */
	multiple?: boolean;

	/** When `multiple` is `false`, allows closing content when clicking trigger for an open item. */
	collapsible?: boolean;

	/** Whether focus should wrap around when the end/start is reached. */
	shouldFocusWrap?: boolean;
}

export interface AccordionRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocusIn: JSX.EventHandlerUnion<T, FocusEvent>; // TODO: remove next breaking
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface AccordionRootRenderProps extends AccordionRootCommonProps {}

export type AccordionRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = AccordionRootOptions & Partial<AccordionRootCommonProps<ElementOf<T>>>;

/**
 * A vertically stacked set of interactive headings that each reveal an associated section of content.
 */
export function AccordionRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, AccordionRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultId = `accordion-${createUniqueId()}`;

	const mergedProps = merge(
		{
			id: defaultId,
			multiple: false,
			collapsible: false,
			shouldFocusWrap: true,
		},
		props as AccordionRootProps,
	);

	const others = omit(
		mergedProps,
		"id",
		"ref",
		"value",
		"defaultValue",
		"onChange",
		"multiple",
		"collapsible",
		"shouldFocusWrap",
		"onKeyDown",
		"onMouseDown",
		"onFocusIn",
		"onFocusOut",
	);

	// `merge` treats an explicit `undefined` as a value, so fall back to the defaults when reading.
	const id = () => mergedProps.id ?? defaultId;

	const { DomCollectionProvider, items } =
		createDomCollection<CollectionItemWithRef>();

	const listState = createListState({
		selectedKeys: () => mergedProps.value,
		defaultSelectedKeys: () => mergedProps.defaultValue,
		onSelectionChange: (value) => mergedProps.onChange?.(Array.from(value)),
		disallowEmptySelection: () =>
			!mergedProps.multiple && !mergedProps.collapsible,
		selectionMode: () => (mergedProps.multiple ? "multiple" : "single"),
		dataSource: items,
	});

	const selectableList = createSelectableList(
		{
			selectionManager: () => listState.selectionManager(),
			collection: () => listState.collection(),
			disallowEmptySelection: () =>
				listState.selectionManager().disallowEmptySelection(),
			shouldFocusWrap: () => mergedProps.shouldFocusWrap ?? true,
			disallowTypeAhead: true,
			allowsTabNavigation: true,
		},
		ref,
	);

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		// `createSelectableCollection` prevents `Escape` and clears the selection,
		// but an accordion should leave the key to its parent layer (e.g. a `Dialog`).
		if (e.key !== "Escape") {
			callHandler(e, selectableList.onKeyDown);
		}
	};

	const context: AccordionContextValue = {
		listState: () => listState,
		generateId: (suffix: string) => `${untrack(id)}-${suffix}`,
	};

	return (
		<DomCollectionProvider>
			<AccordionContext value={context}>
				<Polymorphic<AccordionRootRenderProps>
					as="div"
					id={id()}
					ref={[setRef, untrack(() => mergedProps.ref)]}
					onKeyDown={composeEventHandlers([mergedProps.onKeyDown, onKeyDown])}
					onMouseDown={composeEventHandlers([
						mergedProps.onMouseDown,
						selectableList.onMouseDown,
					])}
					onFocusIn={composeEventHandlers([
						mergedProps.onFocusIn, // TODO: remove next breaking
						selectableList.onFocusIn,
					])}
					onFocusOut={composeEventHandlers([
						mergedProps.onFocusOut,
						selectableList.onFocusOut,
					])}
					{...others}
				/>
			</AccordionContext>
		</DomCollectionProvider>
	);
}
