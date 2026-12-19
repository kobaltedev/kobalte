import type { Orientation } from "@kobalte/utils";
import type { ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import {
	SeparatorRoot,
	type SeparatorRootCommonProps,
	type SeparatorRootRenderProps,
} from "../separator/separator-root.tsx";
import { useToolbarContext } from "./toolbar-context.tsx";

export interface ToolbarSeparatorOptions {}

export interface ToolbarSeparatorCommonProps<
	T extends HTMLElement = HTMLElement,
> extends SeparatorRootCommonProps<T> {}

export interface ToolbarSeparatorRenderProps
	extends ToolbarSeparatorCommonProps,
		SeparatorRootRenderProps {}

export type ToolbarSeparatorProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ToolbarSeparatorOptions &
	Partial<ToolbarSeparatorCommonProps<ElementOf<T>>>;

/**
 * Visually separates groups of items in a toolbar.
 * Its orientation is always perpendicular to the toolbar's.
 */
export function ToolbarSeparator<T extends ValidComponent = "hr">(
	props: PolymorphicProps<T, ToolbarSeparatorProps<T>>,
) {
	const context = useToolbarContext();

	const others = omit(
		props as ToolbarSeparatorProps & {
			orientation?: Orientation;
			"aria-orientation"?: Orientation;
			"data-orientation"?: Orientation;
		},
		"orientation",
		"aria-orientation",
		"data-orientation",
	);

	return (
		<SeparatorRoot<
			Component<
				Omit<ToolbarSeparatorRenderProps, keyof SeparatorRootRenderProps>
			>
		>
			{...others}
			orientation={
				context.orientation() === "horizontal" ? "vertical" : "horizontal"
			}
		/>
	);
}
