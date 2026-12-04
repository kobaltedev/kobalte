import { visuallyHiddenStyles } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { omit, type Ref, untrack } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";

export interface VisuallyHiddenRootOptions {}

export interface VisuallyHiddenRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	ref: Ref<T>;
	style: JSX.CSSProperties | string;
}

export interface VisuallyHiddenRootRenderProps
	extends VisuallyHiddenRootCommonProps {}

export type VisuallyHiddenRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = VisuallyHiddenRootOptions &
	Partial<VisuallyHiddenRootCommonProps<ElementOf<T>>>;

/**
 * Hides its content visually while keeping it available to assistive technology,
 * e.g. an accessible name for an icon-only button.
 */
export function VisuallyHiddenRoot<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, VisuallyHiddenRootProps<T>>,
) {
	const others = omit(props as VisuallyHiddenRootProps, "ref", "style");

	return (
		<Polymorphic<VisuallyHiddenRootRenderProps>
			as="span"
			ref={untrack(() => (props as VisuallyHiddenRootProps).ref)}
			style={combineStyle(
				visuallyHiddenStyles,
				(props as VisuallyHiddenRootProps).style,
			)}
			{...others}
		/>
	);
}
