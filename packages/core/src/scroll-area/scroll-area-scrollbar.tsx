/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/main/packages/react/scroll-area/src/scroll-area.tsx
 */

import { callHandler } from "@kobalte/utils";
import { createPresence } from "@solid-primitives/presence";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	merge,
	omit,
	onCleanup,
	type Ref,
	Show,
	untrack,
} from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	ScrollAreaScrollbarContext,
	type ScrollAreaScrollbarContextValue,
	useScrollAreaContext,
} from "./scroll-area-context.tsx";
import {
	getScrollFromPointer,
	getThumbOffset,
	getThumbSize,
	isReversed,
	type ScrollAreaOrientation,
} from "./scroll-area-utils.ts";

export interface ScrollAreaScrollbarOptions {
	/**
	 * The orientation of the scrollbar.
	 * @defaultValue "vertical"
	 */
	orientation?: ScrollAreaOrientation;

	/**
	 * Used to force mounting the scrollbar when it is hidden, useful when
	 * controlling its animation with JS animation libraries. A hidden
	 * scrollbar has `data-state="hidden"`.
	 */
	forceMount?: boolean;
}

export interface ScrollAreaScrollbarCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	ref: Ref<T>;
	style: JSX.CSSProperties | string;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerCancel: JSX.EventHandlerUnion<T, PointerEvent>;
}

export interface ScrollAreaScrollbarRenderProps
	extends ScrollAreaScrollbarCommonProps {
	"aria-hidden": "true";
	"data-orientation": ScrollAreaOrientation;
	"data-state": "visible" | "hidden";
	"data-scrolling": "" | undefined;
	"data-hovering": "" | undefined;
	"data-dragging": "" | undefined;
}

export type ScrollAreaScrollbarProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ScrollAreaScrollbarOptions &
	Partial<ScrollAreaScrollbarCommonProps<ElementOf<T>>>;

/**
 * A decorative scrollbar (hidden from assistive technology) for one axis of
 * the viewport. Pressing the track jumps the thumb under the pointer and
 * starts a drag; dragging the thumb scrolls the viewport.
 */
export function ScrollAreaScrollbar<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ScrollAreaScrollbarProps<T>>,
) {
	const context = useScrollAreaContext();

	const mergedProps = merge(
		{ orientation: "vertical" } as const,
		props as ScrollAreaScrollbarProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"style",
		"orientation",
		"forceMount",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
		"onPointerCancel",
	);

	const orientation = (): ScrollAreaOrientation =>
		mergedProps.orientation ?? "vertical";

	const [ref, setRef] = createSignal<HTMLElement>();
	const [thumb, setThumb] = createSignal<HTMLElement>();
	const [dragging, setDragging] = createSignal(false);

	createEffect(orientation, (o) => context.registerScrollbar(o));

	const isVisible = () => context.isScrollbarVisible(orientation());

	const presence = createPresence(
		() => mergedProps.forceMount || isVisible() || undefined,
		{ transitionDuration: 0, animations: true, element: ref },
	);

	createEffect(
		() => [orientation(), presence.isMounted() ? ref() : undefined] as const,
		([o, el]) => {
			context.setScrollbarElement(o, el);
			return () => context.setScrollbarElement(o, undefined);
		},
	);

	const reversed = () => isReversed(orientation(), context.direction());

	const thumbSize = createMemo(() =>
		getThumbSize(
			context.axisSizes(orientation()),
			context.trackSizes(orientation()),
		),
	);

	const thumbOffset = createMemo(() =>
		getThumbOffset(
			context.axisSizes(orientation()),
			context.trackSizes(orientation()),
			reversed(),
		),
	);

	// Offset of the pointer from the thumb's start edge while dragging.
	let pointerOffset = 0;
	let prevUserSelect = "";
	let prevScrollBehavior = "";
	// The viewport whose `scroll-behavior` was overridden for the drag.
	let dragViewport: HTMLElement | undefined;

	const restoreStyles = () => {
		document.body.style.webkitUserSelect = prevUserSelect;
		if (dragViewport) {
			dragViewport.style.scrollBehavior = prevScrollBehavior;
			dragViewport = undefined;
		}
	};

	const getPointerPos = (e: PointerEvent) => {
		const el = ref();
		const rect = el?.getBoundingClientRect();

		return orientation() === "vertical"
			? e.clientY - (rect?.top ?? 0)
			: e.clientX - (rect?.left ?? 0);
	};

	/** Distance in px from the scrollbar's start edge to the thumb's start edge. */
	const getThumbStart = () => {
		const track = context.trackSizes(orientation());

		if (reversed()) {
			// The thumb rests against the right edge in RTL.
			return track.size - track.paddingEnd - thumbSize() + thumbOffset();
		}

		return track.paddingStart + thumbOffset();
	};

	const scrollToPointer = (pointerPos: number) => {
		const viewport = context.viewport();

		if (!viewport) {
			return;
		}

		const scroll = getScrollFromPointer(
			pointerPos,
			pointerOffset,
			context.axisSizes(orientation()),
			context.trackSizes(orientation()),
			reversed(),
		);

		const isVertical = orientation() === "vertical";
		const prev = isVertical ? viewport.scrollTop : viewport.scrollLeft;

		if (isVertical) {
			viewport.scrollTop = scroll;
		} else {
			viewport.scrollLeft = scroll;
		}

		const next = isVertical ? viewport.scrollTop : viewport.scrollLeft;

		// The native `scroll` event arrives after `update()` has already
		// committed the new position, so it can't tell the drag scrolled.
		if (next !== prev) {
			context.markScrolling(orientation());
		}

		// `scroll` events are async, keep the thumb in sync right away.
		context.update();
	};

	const endDrag = (e?: PointerEvent) => {
		if (!dragging()) {
			return;
		}

		const el = ref();

		if (e && el?.hasPointerCapture?.(e.pointerId)) {
			el.releasePointerCapture(e.pointerId);
		}

		restoreStyles();

		setDragging(false);
		context.setDragging(orientation(), false);
	};

	onCleanup(() => {
		if (untrack(dragging)) {
			restoreStyles();
			context.setDragging(untrack(orientation), false);
		}
	});

	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerDown);

		if (e.defaultPrevented || e.button !== 0) {
			return;
		}

		const el = ref();
		const thumbEl = thumb();
		const pointerPos = getPointerPos(e);

		if (thumbEl?.contains(e.target as Node)) {
			pointerOffset = pointerPos - getThumbStart();
		} else {
			pointerOffset = thumbSize() / 2;
		}

		el?.setPointerCapture?.(e.pointerId);

		prevUserSelect = document.body.style.webkitUserSelect;
		document.body.style.webkitUserSelect = "none";

		dragViewport = context.viewport();
		if (dragViewport) {
			prevScrollBehavior = dragViewport.style.scrollBehavior;
			dragViewport.style.scrollBehavior = "auto";
		}

		setDragging(true);
		context.setDragging(orientation(), true);

		scrollToPointer(pointerPos);
		e.preventDefault();
	};

	const onPointerMove: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerMove);

		if (dragging()) {
			scrollToPointer(getPointerPos(e));
		}
	};

	const onPointerUp: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (e) => {
		callHandler(e, mergedProps.onPointerUp);
		endDrag(e);
	};

	const onPointerCancel: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerCancel);
		endDrag(e);
	};

	const positionStyle = (): JSX.CSSProperties => {
		const rtl = context.direction() === "rtl";

		if (orientation() === "vertical") {
			return {
				position: "absolute",
				top: 0,
				right: rtl ? undefined : 0,
				left: rtl ? 0 : undefined,
				bottom: "var(--kb-scroll-area-corner-height)",
				"--kb-scroll-area-thumb-height": `${thumbSize()}px`,
			};
		}

		return {
			position: "absolute",
			bottom: 0,
			left: rtl ? "var(--kb-scroll-area-corner-width)" : 0,
			right: rtl ? 0 : "var(--kb-scroll-area-corner-width)",
			"--kb-scroll-area-thumb-width": `${thumbSize()}px`,
		};
	};

	const scrollbarContext: ScrollAreaScrollbarContextValue = {
		orientation,
		thumbSize,
		thumbOffset,
		isDragging: dragging,
		isVisible,
		setThumb,
	};

	return (
		<ScrollAreaScrollbarContext value={scrollbarContext}>
			<Show when={presence.isMounted()}>
				<Polymorphic<ScrollAreaScrollbarRenderProps>
					as="div"
					ref={[setRef, mergedProps.ref]}
					aria-hidden="true"
					data-orientation={orientation()}
					data-state={isVisible() ? "visible" : "hidden"}
					data-scrolling={context.isScrolling(orientation()) ? "" : undefined}
					data-hovering={context.isHovering() ? "" : undefined}
					data-dragging={dragging() ? "" : undefined}
					style={combineStyle(positionStyle(), mergedProps.style)}
					onPointerDown={onPointerDown}
					onPointerMove={onPointerMove}
					onPointerUp={onPointerUp}
					onPointerCancel={onPointerCancel}
					{...others}
				/>
			</Show>
		</ScrollAreaScrollbarContext>
	);
}
