import {
	type Accessor,
	createContext,
	type Setter,
	useContext,
} from "solid-js";
import type { Placement } from "../popper/utils.ts";

export interface NavigationMenuDataSet {
	"data-expanded": string | undefined;
	"data-closed": string | undefined;
}

export interface NavigationMenuContextValue {
	dataset: Accessor<NavigationMenuDataSet>;
	delayDuration: Accessor<number>;
	skipDelayDuration: Accessor<number>;
	autoFocusMenu: Accessor<boolean>;
	setAutoFocusMenu: Setter<boolean>;
	/** Whether the open menu was opened by hovering its trigger, so focus stays put. */
	openedByHover: Accessor<boolean>;
	setOpenedByHover: Setter<boolean>;
	startLeaveTimer: () => void;
	cancelLeaveTimer: () => void;
	rootRef: Accessor<HTMLElement | undefined>;
	setRootRef: Setter<HTMLElement>;
	viewportRef: Accessor<HTMLElement | undefined>;
	setViewportRef: Setter<HTMLElement>;
	viewportPresent: Accessor<boolean>;
	currentPlacement: Accessor<Placement>;
	previousMenu: Accessor<string | undefined>;
	setPreviousMenu: Setter<string | undefined>;
}

export const NavigationMenuContext =
	createContext<NavigationMenuContextValue | null>(null);

export function useOptionalNavigationMenuContext():
	| NavigationMenuContextValue
	| undefined {
	return useContext(NavigationMenuContext) ?? undefined;
}

export function useNavigationMenuContext() {
	const context = useOptionalNavigationMenuContext();

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useNavigationMenuContext` must be used within a `NavigationMenu` component",
		);
	}

	return context;
}
