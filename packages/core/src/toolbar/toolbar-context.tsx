import type { Orientation } from "@kobalte/utils";
import { type Accessor, createContext, useContext } from "solid-js";
import type { RovingCollection } from "../primitives/create-roving-collection/index.ts";

export interface ToolbarContextValue {
	listState: RovingCollection["listState"];
	isDisabled: Accessor<boolean>;
	orientation: Accessor<Orientation>;
	generateId: (part: string) => string;
}

export const ToolbarContext = createContext<ToolbarContextValue>();

export function useToolbarContext() {
	const context = useContext(ToolbarContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useToolbarContext` must be used within a `Toolbar` component",
		);
	}

	return context;
}
