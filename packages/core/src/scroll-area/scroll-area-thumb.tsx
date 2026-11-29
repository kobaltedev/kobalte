import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { omit, type Ref, Show } from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	useScrollAreaContext,
	useScrollAreaScrollbarContext,
} from "./scroll-area-context.tsx";
import type { ScrollAreaOrientation } from "./scroll-area-utils.ts";

export interface ScrollAreaThumbOptions {}

export interface ScrollAreaThumbCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	ref: Ref<T>;
	style: JSX.CSSProperties | string;
}

export interface ScrollAreaThumbRenderProps extends ScrollAreaThumbCommonProps {
	"data-orientation": ScrollAreaOrientation;
	"data-state": "visible" | "hidden";
	"data-dragging": "" | undefined;
}

export type ScrollAreaThumbProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ScrollAreaThumbOptions & Partial<ScrollAreaThumbCommonProps<ElementOf<T>>>;

/**
 * The draggable thumb of a `ScrollArea.Scrollbar`. Sized from the ratio of
 * visible content (`--kb-scroll-area-thumb-height`/`-width` on the
 * scrollbar) and translated to match the scroll position. Only rendered
 * while the content overflows along the scrollbar's orientation.
 */
export function ScrollAreaThumb<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ScrollAreaThumbProps<T>>,
) {
	const context = useScrollAreaContext();
	const scrollbarContext = useScrollAreaScrollbarContext();

	const others = omit(props as ScrollAreaThumbProps, "ref", "style");

	const sizeStyle = (): JSX.CSSProperties => {
		const offset = scrollbarContext.thumbOffset();

		if (scrollbarContext.orientation() === "vertical") {
			return {
				height: "var(--kb-scroll-area-thumb-height)",
				transform: `translate3d(0, ${offset}px, 0)`,
			};
		}

		return {
			width: "var(--kb-scroll-area-thumb-width)",
			transform: `translate3d(${offset}px, 0, 0)`,
		};
	};

	return (
		<Show when={context.hasOverflow(scrollbarContext.orientation())}>
			<Polymorphic<ScrollAreaThumbRenderProps>
				as="div"
				ref={[scrollbarContext.setThumb, (props as ScrollAreaThumbProps).ref]}
				data-orientation={scrollbarContext.orientation()}
				data-state={scrollbarContext.isVisible() ? "visible" : "hidden"}
				data-dragging={scrollbarContext.isDragging() ? "" : undefined}
				style={combineStyle(sizeStyle(), (props as ScrollAreaThumbProps).style)}
				{...others}
			/>
		</Show>
	);
}
