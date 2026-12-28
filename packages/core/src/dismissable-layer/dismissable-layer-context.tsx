import { type Accessor, createContext, useContext } from "solid-js";

export interface DismissableLayerContextValue {
	registerNestedLayer: (element: Element) => () => void;
	/** Whether this layer, or a layer it is nested in, is about to unmount. */
	isExiting: Accessor<boolean>;
}

export const DismissableLayerContext =
	createContext<DismissableLayerContextValue | null>(null);

export function useOptionalDismissableLayerContext():
	| DismissableLayerContextValue
	| undefined {
	return useContext(DismissableLayerContext) ?? undefined;
}
