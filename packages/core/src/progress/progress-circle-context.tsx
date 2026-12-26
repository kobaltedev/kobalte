import { type Accessor, createContext, useContext } from "solid-js";

export interface ProgressCircleContextValue {
	size: Accessor<number>;
	thickness: Accessor<number>;
	center: Accessor<number>;
	radius: Accessor<number>;
	circumference: Accessor<number>;
	offset: Accessor<number>;
}

export const ProgressCircleContext =
	createContext<ProgressCircleContextValue>();

export function useProgressCircleContext() {
	const context = useContext(ProgressCircleContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useProgressCircleContext` must be used within a `Progress.Circle` component",
		);
	}

	return context;
}
