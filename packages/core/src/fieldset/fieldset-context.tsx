import { createContext } from "solid-js";

export interface FieldsetLegendContextValue {
	/** Registers a mounted `Fieldset.Legend` id so a non-native root can reference it via `aria-labelledby`. */
	registerLegend: (id: string) => () => void;
}

export const FieldsetLegendContext =
	createContext<FieldsetLegendContextValue | null>(null);
