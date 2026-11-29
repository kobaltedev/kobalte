import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { omit, type Ref } from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useScrollAreaContext } from "./scroll-area-context.tsx";

export interface ScrollAreaContentOptions {}

export interface ScrollAreaContentCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	ref: Ref<T>;
	style: JSX.CSSProperties | string;
}

export interface ScrollAreaContentRenderProps
	extends ScrollAreaContentCommonProps {}

export type ScrollAreaContentProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ScrollAreaContentOptions &
	Partial<ScrollAreaContentCommonProps<ElementOf<T>>>;

/**
 * A container for the content of the viewport. Its size is observed so the
 * scrollbars update when the content grows or shrinks, and it is at least
 * as wide as its content so horizontal overflow is measured correctly.
 */
export function ScrollAreaContent<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ScrollAreaContentProps<T>>,
) {
	const context = useScrollAreaContext();

	const others = omit(props as ScrollAreaContentProps, "ref", "style");

	return (
		<Polymorphic<ScrollAreaContentRenderProps>
			as="div"
			ref={[context.setContent, (props as ScrollAreaContentProps).ref]}
			style={combineStyle(
				{ "min-width": "fit-content" },
				(props as ScrollAreaContentProps).style,
			)}
			{...others}
		/>
	);
}
