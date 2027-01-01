import { createUniqueId, omit, type ParentProps } from "solid-js";

import { MenuRoot, type MenuRootOptions } from "../menu/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import { useMenubarContext } from "./menubar-context.tsx";

export interface MenubarMenuOptions extends MenuRootOptions {}

export interface MenubarMenuProps extends ParentProps<MenubarMenuOptions> {}

/**
 * Displays a menu to the user —such as a set of actions or functions— triggered by a button.
 */
export function MenubarMenu(props: MenubarMenuProps) {
	const menubarContext = useMenubarContext();

	const mergedProps = mergeDefaults(
		{
			modal: false,
		},
		props,
	);

	const others = omit(mergedProps, "value");

	const uniqueid = createUniqueId();

	const defaultId = menubarContext.generateId(`menubar-menu-${uniqueid}`);

	const mergedPropsWithId = mergeDefaults({ id: defaultId }, others);

	return (
		<MenuRoot value={mergedProps.value ?? uniqueid} {...mergedPropsWithId} />
	);
}
