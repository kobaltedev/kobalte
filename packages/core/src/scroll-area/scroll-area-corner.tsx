import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { omit, Show } from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useScrollAreaContext } from "./scroll-area-context.tsx";

export interface ScrollAreaCornerOptions {}

export interface ScrollAreaCornerCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	style: JSX.CSSProperties | string;
}

export interface ScrollAreaCornerRenderProps
	extends ScrollAreaCornerCommonProps {
	"aria-hidden": "true";
}

export type ScrollAreaCornerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ScrollAreaCornerOptions &
	Partial<ScrollAreaCornerCommonProps<ElementOf<T>>>;

/**
 * The corner where the vertical and horizontal scrollbars meet. Only
 * rendered while both scrollbars are shown (and `type` is not `scroll`).
 */
export function ScrollAreaCorner<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ScrollAreaCornerProps<T>>,
) {
	const context = useScrollAreaContext();

	const others = omit(props as ScrollAreaCornerProps, "style");

	return (
		<Show when={context.cornerWidth() > 0 && context.cornerHeight() > 0}>
			<Polymorphic<ScrollAreaCornerRenderProps>
				as="div"
				aria-hidden="true"
				style={combineStyle(
					{
						position: "absolute",
						bottom: 0,
						right: context.direction() === "rtl" ? undefined : 0,
						left: context.direction() === "rtl" ? 0 : undefined,
						width: `${context.cornerWidth()}px`,
						height: `${context.cornerHeight()}px`,
					},
					(props as ScrollAreaCornerProps).style,
				)}
				{...others}
			/>
		</Show>
	);
}
