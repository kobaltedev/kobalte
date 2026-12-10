import type { Boundary } from "@floating-ui/dom";
import {
	type Accessor,
	createContext,
	type ParentProps,
	useContext,
} from "solid-js";

/**
 * The area a popper must stay inside: floating-ui's own `Boundary` (an element,
 * a list of elements, or a `Rect` in viewport coordinates), or a function
 * returning one.
 *
 * A function is called again on every position update and its result is never
 * cached, so it can follow a layout that moves (a collapsing sidebar, full
 * screen). Returning `undefined` means floating-ui's default for that update.
 */
export type PopperBoundary = Boundary | (() => Boundary | undefined);

export interface PopperBoundaryContextValue {
	boundary: Accessor<PopperBoundary | undefined>;
}

export const PopperBoundaryContext = createContext<PopperBoundaryContextValue>({
	boundary: () => undefined,
});

export interface PopperBoundaryProviderProps extends ParentProps {
	/**
	 * The default boundary for every popper below this provider that has no
	 * `boundary` of its own. Leave it out to restore floating-ui's default (the
	 * popper's clipping ancestors, within the viewport) below a provider that
	 * set one.
	 */
	boundary?: PopperBoundary;
}

/**
 * Sets the default `boundary` of every popper (popover, select, combobox,
 * menu, tooltip, …) rendered below it. The nearest provider wins, even when
 * its `boundary` is `undefined`.
 */
export function PopperBoundaryProvider(props: PopperBoundaryProviderProps) {
	const context: PopperBoundaryContextValue = {
		boundary: () => props.boundary,
	};

	return (
		<PopperBoundaryContext value={context}>
			{props.children}
		</PopperBoundaryContext>
	);
}

/** The boundary set by the nearest `PopperBoundaryProvider`, if any. */
export function usePopperBoundary(): Accessor<PopperBoundary | undefined> {
	return useContext(PopperBoundaryContext).boundary;
}

/** Reads a `PopperBoundary` once: calls it when it is a function. */
export function resolvePopperBoundary(
	boundary: PopperBoundary | undefined,
): Boundary | undefined {
	return typeof boundary === "function" ? boundary() : boundary;
}
