import { type Accessor, createContext, useContext } from "solid-js";
import type { Direction } from "../i18n/utils.ts";
import type {
	ScrollAreaOrientation,
	ScrollAreaType,
	ScrollAxisSizes,
	ScrollbarTrackSizes,
} from "./scroll-area-utils.ts";

export interface ScrollAreaDataSet {
	"data-overflow-x": "" | undefined;
	"data-overflow-y": "" | undefined;
	"data-scrolling": "" | undefined;
	"data-hovering": "" | undefined;
}

export interface ScrollAreaContextValue {
	type: Accessor<ScrollAreaType>;
	direction: Accessor<Direction>;

	/** Whether the content overflows the viewport along `orientation`. */
	hasOverflow: (orientation: ScrollAreaOrientation) => boolean;

	/** Whether the viewport is currently being scrolled along `orientation` (or any axis if omitted). */
	isScrolling: (orientation?: ScrollAreaOrientation) => boolean;

	/** Whether the pointer is over the scroll area. */
	isHovering: Accessor<boolean>;

	/** Whether the scrollbar for `orientation` should currently be shown. */
	isScrollbarVisible: (orientation: ScrollAreaOrientation) => boolean;

	/**
	 * Whether the scroll area has mounted on the client (and the scrollbars
	 * have had a chance to register). `false` during SSR.
	 */
	isMounted: Accessor<boolean>;

	/** Whether a `ScrollArea.Scrollbar` for `orientation` is rendered. */
	isScrollbarEnabled: (orientation: ScrollAreaOrientation) => boolean;

	/** The viewport scroll metrics along `orientation`. */
	axisSizes: (orientation: ScrollAreaOrientation) => ScrollAxisSizes;

	/** The measured track of the scrollbar for `orientation`. */
	trackSizes: (orientation: ScrollAreaOrientation) => ScrollbarTrackSizes;

	cornerWidth: Accessor<number>;
	cornerHeight: Accessor<number>;

	dataset: Accessor<ScrollAreaDataSet>;

	viewport: Accessor<HTMLElement | undefined>;
	setViewport: (el: HTMLElement | undefined) => void;
	setContent: (el: HTMLElement | undefined) => void;

	/** Registers a `ScrollArea.Scrollbar`, returns the unregister function. */
	registerScrollbar: (orientation: ScrollAreaOrientation) => () => void;

	/** Sets the rendered element of the scrollbar for `orientation`. */
	setScrollbarElement: (
		orientation: ScrollAreaOrientation,
		el: HTMLElement | undefined,
	) => void;

	/** Re-measures the viewport and scrollbars. */
	update: () => void;

	/** Called by the viewport `scroll` handler. */
	onViewportScroll: () => void;

	/**
	 * Marks the viewport as scrolling along `orientation` (sets `data-scrolling`
	 * and re-arms the scroll-hide timer). Used for scrolls driven by a thumb or
	 * track drag, whose native `scroll` event arrives after the metrics are
	 * already up to date.
	 */
	markScrolling: (orientation: ScrollAreaOrientation) => void;

	/** Marks a thumb drag as started or ended (keeps the scrollbars visible). */
	setDragging: (orientation: ScrollAreaOrientation, dragging: boolean) => void;
	isDragging: (orientation: ScrollAreaOrientation) => boolean;
}

export const ScrollAreaContext = createContext<ScrollAreaContextValue>();

export function useScrollAreaContext() {
	const context = useContext(ScrollAreaContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useScrollAreaContext` must be used within a `ScrollArea` component",
		);
	}

	return context;
}

export interface ScrollAreaScrollbarContextValue {
	orientation: Accessor<ScrollAreaOrientation>;
	thumbSize: Accessor<number>;
	thumbOffset: Accessor<number>;
	isDragging: Accessor<boolean>;
	isVisible: Accessor<boolean>;
	setThumb: (el: HTMLElement | undefined) => void;
}

export const ScrollAreaScrollbarContext =
	createContext<ScrollAreaScrollbarContextValue>();

export function useScrollAreaScrollbarContext() {
	const context = useContext(ScrollAreaScrollbarContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useScrollAreaScrollbarContext` must be used within a `ScrollArea.Scrollbar` component",
		);
	}

	return context;
}
