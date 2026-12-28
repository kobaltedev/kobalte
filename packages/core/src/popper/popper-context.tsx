import {
	type Accessor,
	createContext,
	type Setter,
	useContext,
} from "solid-js";

import type { Placement } from "./utils.ts";

export interface PopperContextValue {
	currentPlacement: Accessor<Placement>;
	contentRef: Accessor<HTMLElement | undefined>;
	setPositionerRef: Setter<HTMLElement | undefined>;
	setArrowRef: (el: HTMLElement) => void;
}

export const PopperContext = createContext<PopperContextValue>();

export function usePopperContext() {
	const context = useContext(PopperContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `usePopperContext` must be used within a `Popper` component",
		);
	}

	return context;
}
