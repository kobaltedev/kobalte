/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/81b25f4b40c54f72aeb106ca0e64e1e09655153e/packages/react/context-menu/src/ContextMenu.tsx
 */

import { createSignal, createUniqueId, omit, type ParentProps } from "solid-js";

import { useLocale } from "../i18n/i18n-provider.tsx";
import { MenuRoot, type MenuRootOptions } from "../menu/index.ts";
import { createDisclosureState } from "../primitives/create-disclosure-state/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	ContextMenuContext,
	type ContextMenuContextValue,
} from "./context-menu-context.tsx";

export interface ContextMenuRootOptions
	extends Omit<MenuRootOptions, "open" | "defaultOpen" | "getAnchorRect"> {}

export interface ContextMenuRootProps
	extends ParentProps<ContextMenuRootOptions> {}

/**
 * Displays a menu located at the pointer, triggered by a right-click or a long-press.
 */
export function ContextMenuRoot(props: ContextMenuRootProps) {
	const defaultId = `contextmenu-${createUniqueId()}`;

	const { direction } = useLocale();

	const mergedProps = mergeDefaults(
		{
			id: defaultId,
			get placement() {
				return direction() === "rtl"
					? ("left-start" as const)
					: ("right-start" as const);
			},
			gutter: 2,
			shift: 2,
		},
		props,
	);

	const others = omit(mergedProps, "onOpenChange");

	const [anchorRect, setAnchorRect] = createSignal({ x: 0, y: 0 });

	const disclosureState = createDisclosureState({
		defaultOpen: false,
		onOpenChange: (isOpen) => mergedProps.onOpenChange?.(isOpen),
	});

	const context: ContextMenuContextValue = {
		setAnchorRect,
	};

	return (
		<ContextMenuContext value={context}>
			<MenuRoot
				open={disclosureState.isOpen()}
				onOpenChange={disclosureState.setIsOpen}
				getAnchorRect={anchorRect}
				{...others}
			/>
		</ContextMenuContext>
	);
}
