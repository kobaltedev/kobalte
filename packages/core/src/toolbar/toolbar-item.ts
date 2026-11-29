import { callHandler } from "@kobalte/utils";
import type { JSX } from "@solidjs/web";
import { type Accessor, createUniqueId } from "solid-js";

import { createRovingCollectionItem } from "../primitives/create-roving-collection/index.ts";
import { useToolbarContext } from "./toolbar-context.tsx";

export interface CreateToolbarItemProps {
	disabled: Accessor<boolean | undefined>;
	onClick: Accessor<JSX.EventHandlerUnion<any, MouseEvent> | undefined>;
}

/**
 * Shared wiring for focusable toolbar items: registers the element in the
 * toolbar's roving collection and blocks activation while disabled.
 * Disabled items are registered as enabled so they stay reachable with the
 * arrow keys (WAI-ARIA toolbar guidance); only activation is prevented.
 */
export function createToolbarItem<T extends HTMLElement>(
	props: CreateToolbarItemProps,
	ref: Accessor<T | undefined>,
) {
	const context = useToolbarContext();

	const key = `item-${createUniqueId()}`;

	const isDisabled = () => context.isDisabled() || (props.disabled() ?? false);

	const rovingItem = createRovingCollectionItem(
		{
			listState: context.listState,
			key,
			textValue: "",
			disabled: false,
		},
		ref,
	);

	const onClick: JSX.EventHandlerUnion<any, MouseEvent> = (e) => {
		if (isDisabled()) {
			e.preventDefault();
			e.stopPropagation();
			return;
		}

		callHandler(e, props.onClick());
	};

	return { context, isDisabled, rovingItem, onClick };
}
