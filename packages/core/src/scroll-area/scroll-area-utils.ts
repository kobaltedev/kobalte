/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/main/packages/react/scroll-area/src/scroll-area.tsx
 */

import type { Direction } from "../i18n/utils.ts";

export type ScrollAreaType = "hover" | "scroll" | "auto" | "always";

export type ScrollAreaOrientation = "horizontal" | "vertical";

/** The smallest size (in px) the thumb is allowed to shrink to. */
export const MIN_THUMB_SIZE = 18;

/** The size of a scrollbar track, measured along its orientation. */
export interface ScrollbarTrackSizes {
	/** The inner size of the scrollbar (`clientWidth`/`clientHeight`). */
	size: number;
	/** The padding before the track (`padding-top` or `padding-left`). */
	paddingStart: number;
	/** The padding after the track (`padding-bottom` or `padding-right`). */
	paddingEnd: number;
}

/** The scroll metrics of the viewport, measured along one axis. */
export interface ScrollAxisSizes {
	/** The visible size of the viewport (`clientWidth`/`clientHeight`). */
	viewport: number;
	/** The total scrollable size (`scrollWidth`/`scrollHeight`). */
	content: number;
	/** The current scroll position (`scrollLeft`/`scrollTop`). */
	scroll: number;
}

function getTrackLength(track: ScrollbarTrackSizes) {
	return Math.max(0, track.size - track.paddingStart - track.paddingEnd);
}

/** Returns the ratio of visible content, between 0 and 1. */
export function getThumbRatio(
	axis: Pick<ScrollAxisSizes, "viewport" | "content">,
) {
	if (axis.content <= 0) {
		return 0;
	}

	return Math.min(1, Math.max(0, axis.viewport / axis.content));
}

/** Returns the size of the thumb in px for the given scroll metrics and track. */
export function getThumbSize(
	axis: Pick<ScrollAxisSizes, "viewport" | "content">,
	track: ScrollbarTrackSizes,
) {
	const trackLength = getTrackLength(track);
	const ratio = getThumbRatio(axis);

	if (trackLength <= 0 || ratio <= 0) {
		return 0;
	}

	return Math.min(trackLength, Math.max(ratio * trackLength, MIN_THUMB_SIZE));
}

/**
 * Returns the offset of the thumb in px from its start position, for the
 * current scroll position. In RTL horizontal scrolling `scroll` runs from
 * `-max` to `0` (and the thumb rests against the right edge), so the
 * returned offset is negative.
 */
export function getThumbOffset(
	axis: ScrollAxisSizes,
	track: ScrollbarTrackSizes,
	reversed = false,
) {
	const maxScroll = axis.content - axis.viewport;
	const maxThumbPos = getTrackLength(track) - getThumbSize(axis, track);

	if (maxScroll <= 0 || maxThumbPos <= 0) {
		return 0;
	}

	const scroll = reversed
		? clamp(axis.scroll, -maxScroll, 0)
		: clamp(axis.scroll, 0, maxScroll);

	return (scroll / maxScroll) * maxThumbPos;
}

/**
 * Returns the scroll position to apply so the point `pointerOffset` px into
 * the thumb lands under a pointer `pointerPos` px from the start edge of the
 * scrollbar.
 */
export function getScrollFromPointer(
	pointerPos: number,
	pointerOffset: number,
	axis: Pick<ScrollAxisSizes, "viewport" | "content">,
	track: ScrollbarTrackSizes,
	reversed = false,
) {
	const thumbSize = getThumbSize(axis, track);
	const minPointerPos = track.paddingStart + pointerOffset;
	const maxPointerPos =
		track.size - track.paddingEnd - (thumbSize - pointerOffset);
	const maxScroll = Math.max(0, axis.content - axis.viewport);
	const range = maxPointerPos - minPointerPos;

	if (range <= 0 || maxScroll <= 0) {
		return 0;
	}

	const ratio = clamp((pointerPos - minPointerPos) / range, 0, 1);

	return reversed ? (ratio - 1) * maxScroll : ratio * maxScroll;
}

/** Whether horizontal scroll positions are reversed (negative) for `direction`. */
export function isReversed(
	orientation: ScrollAreaOrientation,
	direction: Direction,
) {
	return orientation === "horizontal" && direction === "rtl";
}

function clamp(value: number, min: number, max: number) {
	return Math.min(max, Math.max(min, value));
}
