import { callHandler } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { omit, type Ref } from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	type ScrollAreaDataSet,
	useScrollAreaContext,
} from "./scroll-area-context.tsx";

/**
 * Hides the native scrollbars of the viewport. `scrollbar-width` covers
 * Firefox, Chromium 121+ and Safari 18.2+; the pseudo-element covers older
 * WebKit/Blink. Scrolling itself is left fully native.
 */
const VIEWPORT_STYLE =
	"[data-kb-scroll-area-viewport]{scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;}[data-kb-scroll-area-viewport]::-webkit-scrollbar{display:none}";

export interface ScrollAreaViewportOptions {}

export interface ScrollAreaViewportCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	ref: Ref<T>;
	style: JSX.CSSProperties | string;
	tabindex: number | string | undefined;
	onScroll: JSX.EventHandlerUnion<T, Event>;
}

export interface ScrollAreaViewportRenderProps
	extends ScrollAreaViewportCommonProps,
		ScrollAreaDataSet {
	"data-kb-scroll-area-viewport": "";
}

export type ScrollAreaViewportProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ScrollAreaViewportOptions &
	Partial<ScrollAreaViewportCommonProps<ElementOf<T>>>;

/**
 * The natively scrolling element. It is focusable while its content
 * overflows, so the keyboard can scroll it.
 */
export function ScrollAreaViewport<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ScrollAreaViewportProps<T>>,
) {
	const context = useScrollAreaContext();

	const others = omit(
		props as ScrollAreaViewportProps,
		"ref",
		"style",
		"tabindex",
		"onScroll",
	);

	// Until the scrollbars have registered (on the server, or before
	// hydration) both axes stay natively scrollable so the content is never
	// clipped without a way to reach it.
	const overflowStyle = (orientation: "horizontal" | "vertical") => {
		if (!context.isMounted()) {
			return "auto";
		}

		return context.isScrollbarEnabled(orientation) ? "scroll" : "hidden";
	};

	const tabIndex = () => {
		const userTabIndex = (props as ScrollAreaViewportProps).tabindex;

		if (userTabIndex !== undefined) {
			return userTabIndex;
		}

		return context.hasOverflow("horizontal") || context.hasOverflow("vertical")
			? 0
			: undefined;
	};

	const onScroll: JSX.EventHandlerUnion<HTMLElement, Event> = (e) => {
		callHandler(e, (props as ScrollAreaViewportProps).onScroll);
		context.onViewportScroll();
	};

	return (
		<>
			<style>{VIEWPORT_STYLE}</style>
			<Polymorphic<ScrollAreaViewportRenderProps>
				as="div"
				ref={[context.setViewport, (props as ScrollAreaViewportProps).ref]}
				data-kb-scroll-area-viewport=""
				tabindex={tabIndex()}
				style={combineStyle(
					{
						"overflow-x": overflowStyle("horizontal"),
						"overflow-y": overflowStyle("vertical"),
					},
					(props as ScrollAreaViewportProps).style,
				)}
				onScroll={onScroll}
				{...context.dataset()}
				{...others}
			/>
		</>
	);
}
