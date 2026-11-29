/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/main/packages/react/scroll-area/src/scroll-area.tsx
 */

import { callHandler } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import { createResizeObserver } from "@solid-primitives/resize-observer";
import { isServer, type JSX, type ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	merge,
	omit,
	onCleanup,
	onSettled,
	type Ref,
	untrack,
} from "solid-js";
import { useLocale } from "../i18n/index.tsx";
import type { Direction } from "../i18n/utils.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	ScrollAreaContext,
	type ScrollAreaContextValue,
	type ScrollAreaDataSet,
} from "./scroll-area-context.tsx";
import type {
	ScrollAreaOrientation,
	ScrollAreaType,
	ScrollAxisSizes,
	ScrollbarTrackSizes,
} from "./scroll-area-utils.ts";

/** How long after the last `scroll` event the viewport stops counting as scrolling. */
const SCROLL_END_DELAY = 100;

export interface ScrollAreaRootOptions {
	/**
	 * Describes the visibility behavior of the scrollbars.
	 * - `auto`: visible when the content overflows along the scrollbar's orientation.
	 * - `always`: always visible, regardless of whether the content overflows.
	 * - `scroll`: visible while the user is scrolling along the scrollbar's orientation.
	 * - `hover`: visible while scrolling along the scrollbar's orientation and while the pointer is over the scroll area.
	 * @defaultValue "hover"
	 */
	type?: ScrollAreaType;

	/**
	 * When `type` is `scroll` or `hover`, the delay in milliseconds before the
	 * scrollbars hide after the user stops interacting with the scroll area.
	 * @defaultValue 600
	 */
	scrollHideDelay?: number;
}

export interface ScrollAreaRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	ref: Ref<T>;
	style: JSX.CSSProperties | string;
	/**
	 * The reading direction of the scroll area. Overrides the direction of the
	 * nearest `I18nProvider` locale.
	 */
	dir: Direction;
	onPointerEnter: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerLeave: JSX.EventHandlerUnion<T, PointerEvent>;
}

export interface ScrollAreaRootRenderProps
	extends ScrollAreaRootCommonProps,
		ScrollAreaDataSet {}

export type ScrollAreaRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ScrollAreaRootOptions & Partial<ScrollAreaRootCommonProps<ElementOf<T>>>;

interface Metrics {
	scrollTop: number;
	scrollLeft: number;
	clientWidth: number;
	clientHeight: number;
	scrollWidth: number;
	scrollHeight: number;
	trackX: ScrollbarTrackSizes;
	trackY: ScrollbarTrackSizes;
	/** `offsetHeight` of the horizontal scrollbar. */
	scrollbarXHeight: number;
	/** `offsetWidth` of the vertical scrollbar. */
	scrollbarYWidth: number;
}

const EMPTY_TRACK: ScrollbarTrackSizes = {
	size: 0,
	paddingStart: 0,
	paddingEnd: 0,
};

const EMPTY_METRICS: Metrics = {
	scrollTop: 0,
	scrollLeft: 0,
	clientWidth: 0,
	clientHeight: 0,
	scrollWidth: 0,
	scrollHeight: 0,
	trackX: EMPTY_TRACK,
	trackY: EMPTY_TRACK,
	scrollbarXHeight: 0,
	scrollbarYWidth: 0,
};

function isTrackEqual(a: ScrollbarTrackSizes, b: ScrollbarTrackSizes) {
	return (
		a.size === b.size &&
		a.paddingStart === b.paddingStart &&
		a.paddingEnd === b.paddingEnd
	);
}

function isMetricsEqual(a: Metrics, b: Metrics) {
	return (
		a.scrollTop === b.scrollTop &&
		a.scrollLeft === b.scrollLeft &&
		a.clientWidth === b.clientWidth &&
		a.clientHeight === b.clientHeight &&
		a.scrollWidth === b.scrollWidth &&
		a.scrollHeight === b.scrollHeight &&
		a.scrollbarXHeight === b.scrollbarXHeight &&
		a.scrollbarYWidth === b.scrollbarYWidth &&
		isTrackEqual(a.trackX, b.trackX) &&
		isTrackEqual(a.trackY, b.trackY)
	);
}

function toPx(value: string | undefined) {
	const parsed = Number.parseFloat(value ?? "");
	return Number.isFinite(parsed) ? parsed : 0;
}

function measureTrack(
	el: HTMLElement | undefined,
	orientation: ScrollAreaOrientation,
): ScrollbarTrackSizes {
	if (!el) {
		return EMPTY_TRACK;
	}

	const style = getComputedStyle(el);

	if (orientation === "vertical") {
		return {
			size: el.clientHeight,
			paddingStart: toPx(style.paddingTop),
			paddingEnd: toPx(style.paddingBottom),
		};
	}

	return {
		size: el.clientWidth,
		paddingStart: toPx(style.paddingLeft),
		paddingEnd: toPx(style.paddingRight),
	};
}

/**
 * Augments native scroll functionality for custom, cross-browser styling.
 * Scrolling itself stays native: only the scrollbars are custom.
 */
export function ScrollAreaRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ScrollAreaRootProps<T>>,
) {
	const mergedProps = merge(
		{ type: "hover", scrollHideDelay: 600 } as const,
		props as ScrollAreaRootProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"type",
		"scrollHideDelay",
		"dir",
		"style",
		"onPointerEnter",
		"onPointerLeave",
	);

	const locale = useLocale();

	const type = (): ScrollAreaType => mergedProps.type ?? "hover";
	const scrollHideDelay = () => mergedProps.scrollHideDelay ?? 600;
	const direction = (): Direction => {
		const dir = mergedProps.dir;
		return dir === "rtl" || dir === "ltr" ? dir : locale.direction();
	};

	const [viewport, setViewport] = createSignal<HTMLElement>();
	const [content, setContent] = createSignal<HTMLElement>();
	const [scrollbarX, setScrollbarX] = createSignal<HTMLElement>();
	const [scrollbarY, setScrollbarY] = createSignal<HTMLElement>();

	const [isMounted, setIsMounted] = createSignal(false);
	onSettled(() => {
		setIsMounted(true);
	});

	const [enabledX, setEnabledX] = createSignal(0);
	const [enabledY, setEnabledY] = createSignal(0);

	const [metrics, setMetrics] = createSignal<Metrics>(EMPTY_METRICS, {
		equals: isMetricsEqual,
	});

	const [hovering, setHovering] = createSignal(false);
	const [hoverVisible, setHoverVisible] = createSignal(false);
	const [scrollingX, setScrollingX] = createSignal(false);
	const [scrollingY, setScrollingY] = createSignal(false);
	const [scrollVisibleX, setScrollVisibleX] = createSignal(false);
	const [scrollVisibleY, setScrollVisibleY] = createSignal(false);
	const [draggingX, setDraggingX] = createSignal(false);
	const [draggingY, setDraggingY] = createSignal(false);

	const timers = new Map<string, ReturnType<typeof setTimeout>>();

	const schedule = (key: string, delay: number, fn: () => void) => {
		clearTimeout(timers.get(key));
		timers.set(
			key,
			setTimeout(() => {
				timers.delete(key);
				fn();
			}, delay),
		);
	};

	const cancel = (key: string) => {
		clearTimeout(timers.get(key));
		timers.delete(key);
	};

	onCleanup(() => {
		for (const timer of timers.values()) {
			clearTimeout(timer);
		}
		timers.clear();
	});

	const update = () => {
		const el = untrack(viewport);

		if (!el) {
			return;
		}

		const x = untrack(scrollbarX);
		const y = untrack(scrollbarY);

		setMetrics({
			scrollTop: el.scrollTop,
			scrollLeft: el.scrollLeft,
			clientWidth: el.clientWidth,
			clientHeight: el.clientHeight,
			scrollWidth: el.scrollWidth,
			scrollHeight: el.scrollHeight,
			trackX: measureTrack(x, "horizontal"),
			trackY: measureTrack(y, "vertical"),
			scrollbarXHeight: x?.offsetHeight ?? 0,
			scrollbarYWidth: y?.offsetWidth ?? 0,
		});
	};

	const markScrolling = (orientation: ScrollAreaOrientation) => {
		const isX = orientation === "horizontal";
		const setScrolling = isX ? setScrollingX : setScrollingY;
		const setScrollVisible = isX ? setScrollVisibleX : setScrollVisibleY;

		setScrolling(true);
		setScrollVisible(true);

		schedule(`scroll-end-${orientation}`, SCROLL_END_DELAY, () =>
			setScrolling(false),
		);
		schedule(`scroll-hide-${orientation}`, scrollHideDelay(), () =>
			setScrollVisible(false),
		);
	};

	const onViewportScroll = () => {
		const el = untrack(viewport);

		if (!el) {
			return;
		}

		const prev = untrack(metrics);

		if (el.scrollLeft !== prev.scrollLeft) {
			markScrolling("horizontal");
		}

		if (el.scrollTop !== prev.scrollTop) {
			markScrolling("vertical");
		}

		update();
	};

	if (!isServer && typeof ResizeObserver !== "undefined") {
		createResizeObserver(
			() =>
				[viewport(), content(), scrollbarX(), scrollbarY()].filter(
					(el): el is HTMLElement => el != null,
				),
			() => update(),
		);
	}

	createEffect(
		() => [viewport(), content(), scrollbarX(), scrollbarY()],
		() => update(),
	);

	const hasOverflow = (orientation: ScrollAreaOrientation) => {
		const m = metrics();

		return orientation === "horizontal"
			? m.scrollWidth > m.clientWidth
			: m.scrollHeight > m.clientHeight;
	};

	const isScrolling = (orientation?: ScrollAreaOrientation) => {
		if (orientation === "horizontal") {
			return scrollingX();
		}

		if (orientation === "vertical") {
			return scrollingY();
		}

		return scrollingX() || scrollingY();
	};

	const isDragging = (orientation: ScrollAreaOrientation) =>
		orientation === "horizontal" ? draggingX() : draggingY();

	const isScrollbarVisible = (orientation: ScrollAreaOrientation) => {
		const scrollVisible =
			orientation === "horizontal" ? scrollVisibleX() : scrollVisibleY();

		switch (type()) {
			case "always":
				return true;
			case "auto":
				return hasOverflow(orientation);
			case "scroll":
				return (
					hasOverflow(orientation) && (scrollVisible || isDragging(orientation))
				);
			default:
				return (
					hasOverflow(orientation) &&
					(hoverVisible() || scrollVisible || isDragging(orientation))
				);
		}
	};

	const hasCorner = () =>
		type() !== "scroll" && scrollbarX() != null && scrollbarY() != null;

	const cornerWidth = () => (hasCorner() ? metrics().scrollbarYWidth : 0);
	const cornerHeight = () => (hasCorner() ? metrics().scrollbarXHeight : 0);

	const axisSizes = (orientation: ScrollAreaOrientation): ScrollAxisSizes => {
		const m = metrics();

		return orientation === "horizontal"
			? {
					viewport: m.clientWidth,
					content: m.scrollWidth,
					scroll: m.scrollLeft,
				}
			: {
					viewport: m.clientHeight,
					content: m.scrollHeight,
					scroll: m.scrollTop,
				};
	};

	const trackSizes = (orientation: ScrollAreaOrientation) =>
		orientation === "horizontal" ? metrics().trackX : metrics().trackY;

	const dataset = createMemo<ScrollAreaDataSet>(() => ({
		"data-overflow-x": hasOverflow("horizontal") ? "" : undefined,
		"data-overflow-y": hasOverflow("vertical") ? "" : undefined,
		"data-scrolling": isScrolling() ? "" : undefined,
		"data-hovering": hovering() ? "" : undefined,
	}));

	const onPointerEnter: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerEnter);
		cancel("hover-hide");
		setHovering(true);
		setHoverVisible(true);
	};

	const onPointerLeave: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerLeave);
		setHovering(false);
		schedule("hover-hide", scrollHideDelay(), () => setHoverVisible(false));
	};

	const context: ScrollAreaContextValue = {
		type,
		direction,
		hasOverflow,
		isScrolling,
		isHovering: hovering,
		isScrollbarVisible,
		isMounted,
		isScrollbarEnabled: (orientation) =>
			(orientation === "horizontal" ? enabledX() : enabledY()) > 0,
		axisSizes,
		trackSizes,
		cornerWidth,
		cornerHeight,
		dataset,
		viewport,
		setViewport,
		setContent,
		registerScrollbar: (orientation) => {
			const setEnabled =
				orientation === "horizontal" ? setEnabledX : setEnabledY;
			setEnabled((n) => n + 1);
			return () => setEnabled((n) => n - 1);
		},
		setScrollbarElement: (orientation, el) => {
			if (orientation === "horizontal") {
				setScrollbarX(el);
			} else {
				setScrollbarY(el);
			}
		},
		update,
		onViewportScroll,
		markScrolling,
		setDragging: (orientation, dragging) => {
			if (orientation === "horizontal") {
				setDraggingX(dragging);
			} else {
				setDraggingY(dragging);
			}

			if (!dragging) {
				// Let the scrollbar linger for `scrollHideDelay` after release,
				// like after any other scroll interaction.
				(orientation === "horizontal" ? setScrollVisibleX : setScrollVisibleY)(
					true,
				);
				schedule(`scroll-hide-${orientation}`, scrollHideDelay(), () =>
					(orientation === "horizontal"
						? setScrollVisibleX
						: setScrollVisibleY)(false),
				);
			}
		},
		isDragging,
	};

	return (
		<ScrollAreaContext value={context}>
			<Polymorphic<ScrollAreaRootRenderProps>
				as="div"
				ref={mergedProps.ref}
				dir={direction()}
				style={combineStyle(
					{
						position: "relative",
						"--kb-scroll-area-corner-width": `${cornerWidth()}px`,
						"--kb-scroll-area-corner-height": `${cornerHeight()}px`,
					},
					mergedProps.style,
				)}
				onPointerEnter={onPointerEnter}
				onPointerLeave={onPointerLeave}
				{...dataset()}
				{...others}
			/>
		</ScrollAreaContext>
	);
}
