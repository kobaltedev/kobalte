/*
 * Portions of this file are based on code from ariakit.
 * MIT Licensed, Copyright (c) Diego Haz.
 *
 * Credits to the Ariakit team:
 * https://github.com/ariakit/ariakit/blob/232bc79018ec20967fec1e097a9474aba3bb5be7/packages/ariakit/src/popover/popover-state.ts
 */

import {
	arrow,
	autoUpdate,
	computePosition,
	flip,
	hide,
	type Middleware,
	offset,
	platform,
	shift,
	size,
} from "@floating-ui/dom";
import {
	type Accessor,
	createSignal,
	createTrackedEffect,
	type ParentProps,
	untrack,
} from "solid-js";

import { useLocale } from "../i18n/i18n-provider.tsx";
import { createInsertionSignal } from "../primitives/create-insertion-signal/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	type PopperBoundary,
	resolvePopperBoundary,
	usePopperBoundary,
} from "./popper-boundary.tsx";
import { PopperContext, type PopperContextValue } from "./popper-context.tsx";
import {
	type AnchorRect,
	type BasePlacement,
	getAnchorElement,
	getTransformOrigin,
	isValidPlacement,
	type Placement,
} from "./utils.ts";

export interface PopperRootOptions {
	/** A ref for the anchor element. */
	anchorRef: Accessor<HTMLElement | undefined>;

	/** A ref for the content element. */
	contentRef: Accessor<HTMLElement | undefined>;

	/**
	 * Function that returns the anchor element's DOMRect. If this is explicitly
	 * passed, it will override the anchor `getBoundingClientRect` method.
	 */
	getAnchorRect?: (anchor?: HTMLElement) => AnchorRect | undefined;

	/**
	 * Event handler called when the popper placement changes.
	 * It returns the current temporary placement of the popper.
	 * This may be different from the `placement` prop if the popper has needed to update its position on the fly.
	 */
	onCurrentPlacementChange?: (currentPlacement: Placement) => void;

	/** The placement of the popper. */
	placement?: Placement;

	/**
	 * The distance between the popper and the anchor element.
	 * By default, it's 0 plus half of the arrow offset, if it exists.
	 */
	gutter?: number;

	/** The skidding of the popper along the anchor element. */
	shift?: number;

	/**
	 * Controls the behavior of the popper when it overflows the viewport:
	 *   - If a `boolean`, specifies whether the popper should flip to the
	 *     opposite side when it overflows.
	 *   - If a `string`, indicates the preferred fallback placements when it
	 *     overflows. The placements must be spaced-delimited, e.g. "top left".
	 */
	flip?: boolean | string;

	/** Whether the popper should slide when it overflows. */
	slide?: boolean;

	/** Whether the popper can overlap the anchor element when it overflows. */
	overlap?: boolean;

	/**
	 * Whether the popper should have the same width as the anchor element.
	 * This will be exposed to CSS as `--kb-popper-anchor-width`.
	 */
	sameWidth?: boolean;

	/**
	 * Whether the popper should fit the viewport. If this is set to true, the
	 * popper positioner will have `maxWidth` and `maxHeight` set to the viewport size.
	 * This will be exposed to CSS as `--kb-popper-content-available-width` and `--kb-popper-content-available-height`.
	 */
	fitViewport?: boolean;

	/** Whether to hide the popper when the anchor element becomes occluded. */
	hideWhenDetached?: boolean;

	/** The minimum padding in order to consider the anchor element occluded. */
	detachedPadding?: number;

	/** The minimum padding between the arrow and the popper corner. */
	arrowPadding?: number;

	/**
	 * The minimum padding between the popper and the viewport edge.
	 * This will be exposed to CSS as `--kb-popper-content-overflow-padding`.
	 */
	overflowPadding?: number;

	/**
	 * The area the popper must stay inside when it flips, slides and is sized:
	 * an element, a list of elements, a `Rect` in viewport coordinates, or a
	 * function returning one. A function is called on every position update and
	 * never cached, so it can follow a moving layout.
	 * Defaults to the nearest `PopperBoundaryProvider`'s boundary, then to the
	 * popper's clipping ancestors within the viewport. `null` skips the provider.
	 */
	boundary?: PopperBoundary;
}

export interface PopperRootProps extends ParentProps<PopperRootOptions> {
	/**
	 * Called on every position update, even when the placement stays the same.
	 * @internal
	 */
	onPositionUpdate?: () => void;
}

/**
 * Display a floating content relative to an anchor element with an optional arrow.
 */
export function PopperRoot(props: PopperRootProps) {
	const mergedProps = mergeDefaults(
		{
			getAnchorRect: (anchor?: HTMLElement) => anchor?.getBoundingClientRect(),
			placement: "bottom",
			gutter: 0,
			shift: 0,
			flip: true,
			slide: true,
			overlap: false,
			sameWidth: false,
			fitViewport: false,
			hideWhenDetached: false,
			detachedPadding: 0,
			arrowPadding: 4,
			overflowPadding: 8,
		} as const,
		props,
	);

	const [positionerRef, setPositionerRef] = createSignal<HTMLElement>();
	const [arrowRef, setArrowRef] = createSignal<HTMLElement>();

	const [currentPlacement, setCurrentPlacement] = createSignal(
		untrack(() => mergedProps.placement!),
	);

	// Floating UI - reference element.
	const anchorRef = () =>
		getAnchorElement(mergedProps.anchorRef?.(), mergedProps.getAnchorRect!);

	const { direction } = useLocale();

	const contextBoundary = usePopperBoundary();

	let lastOverflowPaddingEl: HTMLElement | undefined;
	let lastOverflowPadding: number | undefined;

	let lastPlacementEl: HTMLElement | undefined;
	let lastPlacement: Placement | undefined;

	async function updatePosition() {
		const referenceEl = anchorRef();
		const floatingEl = positionerRef();
		const arrowEl = arrowRef();

		if (!referenceEl || !floatingEl) {
			return;
		}

		const arrowOffset = (arrowEl?.clientHeight || 0) / 2;
		const finalGutter =
			typeof mergedProps.gutter === "number"
				? mergedProps.gutter + arrowOffset
				: (mergedProps.gutter ?? arrowOffset);

		// Track reactive signals read by custom `getAnchorRect` (e.g. ContextMenu
		// virtual anchor) before any style writes or async `computePosition`.
		if (props.getAnchorRect) {
			referenceEl.getBoundingClientRect();
		}

		const overflowPadding = mergedProps.overflowPadding;
		if (
			floatingEl !== lastOverflowPaddingEl ||
			overflowPadding !== lastOverflowPadding
		) {
			lastOverflowPaddingEl = floatingEl;
			lastOverflowPadding = overflowPadding;
			floatingEl.style.setProperty(
				"--kb-popper-content-overflow-padding",
				`${overflowPadding}px`,
			);
		}

		// Read once per update, so flip, shift and size never see two different
		// readings of a boundary that is moving. The prop wins over the context
		// default (`null` skips it); `null` and `undefined` leave floating-ui's
		// own default in place.
		const boundary = resolvePopperBoundary(
			mergedProps.boundary !== undefined
				? mergedProps.boundary
				: contextBoundary(),
		);
		const overflowOptions = {
			padding: mergedProps.overflowPadding,
			...(boundary !== undefined && { boundary }),
		};

		const middleware: Middleware[] = [
			// https://floating-ui.com/docs/offset
			offset(({ placement }) => {
				// If there's no placement alignment (*-start or *-end), we'll
				// fall back to the crossAxis offset as it also works for
				// center-aligned placements.
				const hasAlignment = !!placement.split("-")[1];

				return {
					mainAxis: finalGutter,
					crossAxis: !hasAlignment ? mergedProps.shift : undefined,
					alignmentAxis: mergedProps.shift,
				};
			}),
		];

		if (mergedProps.flip !== false) {
			const fallbackPlacements =
				typeof mergedProps.flip === "string"
					? mergedProps.flip.split(" ")
					: undefined;

			if (
				fallbackPlacements !== undefined &&
				!fallbackPlacements.every(isValidPlacement)
			) {
				throw new Error("`flip` expects a spaced-delimited list of placements");
			}

			// https://floating-ui.com/docs/flip
			middleware.push(
				flip({
					...overflowOptions,
					fallbackPlacements: fallbackPlacements,
				}),
			);
		}

		if (mergedProps.slide || mergedProps.overlap) {
			// https://floating-ui.com/docs/shift
			middleware.push(
				shift({
					mainAxis: mergedProps.slide,
					crossAxis: mergedProps.overlap,
					...overflowOptions,
				}),
			);
		}

		// https://floating-ui.com/docs/size
		middleware.push(
			size({
				...overflowOptions,
				apply({ availableWidth, availableHeight, rects }) {
					const referenceWidth = Math.round(rects.reference.width);

					availableWidth = Math.floor(availableWidth);
					availableHeight = Math.floor(availableHeight);

					floatingEl.style.setProperty(
						"--kb-popper-anchor-width",
						`${referenceWidth}px`,
					);
					floatingEl.style.setProperty(
						"--kb-popper-content-available-width",
						`${availableWidth}px`,
					);
					floatingEl.style.setProperty(
						"--kb-popper-content-available-height",
						`${availableHeight}px`,
					);

					if (mergedProps.fitViewport) {
						floatingEl.style.maxWidth = `${availableWidth}px`;
						floatingEl.style.maxHeight = `${availableHeight}px`;

						// `min-width` wins over `max-width`, so the positioner's default
						// `min-width: max-content` would let the content overflow.
						floatingEl.style.minWidth = mergedProps.sameWidth
							? `${Math.min(referenceWidth, availableWidth)}px`
							: "0";
						floatingEl.style.width = "max-content";
					} else if (mergedProps.sameWidth) {
						floatingEl.style.width = `${referenceWidth}px`;
					}
				},
			}),
		);

		// https://floating-ui.com/docs/hide
		if (mergedProps.hideWhenDetached) {
			middleware.push(hide({ padding: mergedProps.detachedPadding }));
		}

		// https://floating-ui.com/docs/arrow
		if (arrowEl) {
			middleware.push(
				arrow({ element: arrowEl, padding: mergedProps.arrowPadding }),
			);
		}

		// https://floating-ui.com/docs/computePosition
		const pos = await computePosition(referenceEl, floatingEl, {
			placement: mergedProps.placement,
			strategy: "absolute",
			middleware,
			platform: {
				...platform,
				isRTL: () => direction() === "rtl",
			},
		});

		// Sync the new updated placement of floating-ui with our current placement and notify parent.
		setCurrentPlacement(pos.placement);

		// A new positioner element means the popper was mounted again, so its first
		// placement is always reported. With `forceMount` the element stays the same.
		if (floatingEl !== lastPlacementEl || pos.placement !== lastPlacement) {
			lastPlacementEl = floatingEl;
			lastPlacement = pos.placement;
			mergedProps.onCurrentPlacementChange?.(pos.placement);
		}

		mergedProps.onPositionUpdate?.();

		if (!floatingEl) {
			return;
		}

		floatingEl.style.setProperty(
			"--kb-popper-content-transform-origin",
			getTransformOrigin(pos.placement, direction()),
		);

		const x = Math.round(pos.x);
		const y = Math.round(pos.y);

		let visibility: string | undefined;

		if (mergedProps.hideWhenDetached) {
			visibility = pos.middlewareData.hide?.referenceHidden
				? "hidden"
				: "visible";
		}

		// https://floating-ui.com/docs/misc#subpixel-and-accelerated-positioning
		Object.assign(floatingEl.style, {
			top: "0",
			left: "0",
			transform: `translate3d(${x}px, ${y}px, 0)`,
			visibility,
		});

		// https://floating-ui.com/docs/arrow#usage
		if (arrowEl && pos.middlewareData.arrow) {
			const { x: arrowX, y: arrowY } = pos.middlewareData.arrow;

			const dir = pos.placement.split("-")[0] as BasePlacement;

			Object.assign(arrowEl.style, {
				left: arrowX != null ? `${arrowX}px` : "",
				top: arrowY != null ? `${arrowY}px` : "",
				[dir]: "100%",
			});
		}
	}

	const [insertedPositioner, waitForInsertion] = createInsertionSignal();

	createTrackedEffect(() => {
		// Runs again once a detached positioner is inserted.
		insertedPositioner();

		const referenceEl = anchorRef();
		const floatingEl = positionerRef();

		if (!referenceEl || !floatingEl) {
			return;
		}

		if (!floatingEl.isConnected) {
			return waitForInsertion(floatingEl);
		}

		// https://floating-ui.com/docs/autoUpdate
		return autoUpdate(referenceEl, floatingEl, updatePosition, {
			// JSDOM doesn't support ResizeObserver
			elementResize: typeof ResizeObserver === "function",
		});
	});

	// Makes sure the positioner element has the same z-index as the popper content element,
	// so users only need to set the z-index once.
	createTrackedEffect(() => {
		const positioner = positionerRef();
		const content = mergedProps.contentRef?.();
		if (!positioner || !content) return;
		queueMicrotask(() => {
			positioner.style.zIndex = getComputedStyle(content).zIndex;
		});
	});

	const context: PopperContextValue = {
		currentPlacement,
		contentRef: () => mergedProps.contentRef?.(),
		setPositionerRef,
		setArrowRef,
	};

	return <PopperContext value={context}>{mergedProps.children}</PopperContext>;
}
