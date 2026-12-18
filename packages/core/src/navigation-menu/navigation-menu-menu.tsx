import {
	createEffect,
	createSignal,
	createUniqueId,
	merge,
	omit,
	untrack,
} from "solid-js";
import type {
	MenubarMenuOptions,
	MenubarMenuProps,
} from "../menubar/index.tsx";
import { useMenubarContext } from "../menubar/menubar-context.tsx";
import { MenubarMenu } from "../menubar/menubar-menu.tsx";
import { useNavigationMenuContext } from "./navigation-menu-context.tsx";

export interface NavigationMenuMenuOptions extends MenubarMenuOptions {}

export interface NavigationMenuMenuProps extends MenubarMenuProps {}

/**
 * Displays a menu to the user —such as a set of actions or functions— triggered by a button.
 */
export function NavigationMenuMenu(props: NavigationMenuMenuProps) {
	const menubarContext = useMenubarContext();
	const context = useNavigationMenuContext();

	const others = omit(props, "value");

	const uniqueid = createUniqueId();

	const defaultId = menubarContext.generateId(
		`navigation-menu-menu-${uniqueid}`,
	);

	const mergedPropsWithId = merge({ id: defaultId }, others);

	const value = () => props.value ?? uniqueid;

	const [forceMount, setForceMount] = createSignal(false);

	createEffect(
		() => menubarContext.value(),
		(contextValue) => {
			if (contextValue === untrack(value)) {
				setForceMount(true);
				return;
			}

			// Inactive menus do not need to query computed styles or wait for animationend.
			if (!untrack(forceMount)) {
				return;
			}

			const viewportRef = untrack(() => context.viewportRef());
			if (!viewportRef) {
				setForceMount(false);
				return;
			}

			const animationName = window.getComputedStyle(viewportRef).animationName;
			if (animationName === "" || animationName === "none") {
				setForceMount(false);
				return;
			}

			const animationEnd = () => {
				if (untrack(menubarContext.value) !== untrack(value)) {
					setForceMount(false);
				}

				viewportRef.removeEventListener("animationend", animationEnd);
				viewportRef.removeEventListener("animationcancel", animationEnd);
			};

			viewportRef.addEventListener("animationend", animationEnd);
			viewportRef.addEventListener("animationcancel", animationEnd);

			return () => {
				viewportRef.removeEventListener("animationend", animationEnd);
				viewportRef.removeEventListener("animationcancel", animationEnd);
			};
		},
	);

	return (
		<MenubarMenu
			forceMount={forceMount()}
			value={value()}
			{...mergedPropsWithId}
		/>
	);
}
