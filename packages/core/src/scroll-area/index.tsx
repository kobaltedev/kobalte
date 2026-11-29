import {
	ScrollAreaContent as Content,
	type ScrollAreaContentCommonProps,
	type ScrollAreaContentOptions,
	type ScrollAreaContentProps,
	type ScrollAreaContentRenderProps,
} from "./scroll-area-content.tsx";
import {
	ScrollAreaCorner as Corner,
	type ScrollAreaCornerCommonProps,
	type ScrollAreaCornerOptions,
	type ScrollAreaCornerProps,
	type ScrollAreaCornerRenderProps,
} from "./scroll-area-corner.tsx";
import {
	ScrollAreaRoot as Root,
	type ScrollAreaRootCommonProps,
	type ScrollAreaRootOptions,
	type ScrollAreaRootProps,
	type ScrollAreaRootRenderProps,
} from "./scroll-area-root.tsx";
import {
	type ScrollAreaScrollbarCommonProps,
	type ScrollAreaScrollbarOptions,
	type ScrollAreaScrollbarProps,
	type ScrollAreaScrollbarRenderProps,
	ScrollAreaScrollbar as Scrollbar,
} from "./scroll-area-scrollbar.tsx";
import {
	type ScrollAreaThumbCommonProps,
	type ScrollAreaThumbOptions,
	type ScrollAreaThumbProps,
	type ScrollAreaThumbRenderProps,
	ScrollAreaThumb as Thumb,
} from "./scroll-area-thumb.tsx";
import {
	type ScrollAreaViewportCommonProps,
	type ScrollAreaViewportOptions,
	type ScrollAreaViewportProps,
	type ScrollAreaViewportRenderProps,
	ScrollAreaViewport as Viewport,
} from "./scroll-area-viewport.tsx";

export type {
	ScrollAreaContentCommonProps,
	ScrollAreaContentOptions,
	ScrollAreaContentProps,
	ScrollAreaContentRenderProps,
	ScrollAreaCornerCommonProps,
	ScrollAreaCornerOptions,
	ScrollAreaCornerProps,
	ScrollAreaCornerRenderProps,
	ScrollAreaRootCommonProps,
	ScrollAreaRootOptions,
	ScrollAreaRootProps,
	ScrollAreaRootRenderProps,
	ScrollAreaScrollbarCommonProps,
	ScrollAreaScrollbarOptions,
	ScrollAreaScrollbarProps,
	ScrollAreaScrollbarRenderProps,
	ScrollAreaThumbCommonProps,
	ScrollAreaThumbOptions,
	ScrollAreaThumbProps,
	ScrollAreaThumbRenderProps,
	ScrollAreaViewportCommonProps,
	ScrollAreaViewportOptions,
	ScrollAreaViewportProps,
	ScrollAreaViewportRenderProps,
};

export { Content, Corner, Root, Scrollbar, Thumb, Viewport };

export const ScrollArea = Object.assign(Root, {
	Content,
	Corner,
	Scrollbar,
	Thumb,
	Viewport,
});

export {
	type ScrollAreaContextValue,
	type ScrollAreaDataSet,
	type ScrollAreaScrollbarContextValue,
	useScrollAreaContext,
	useScrollAreaScrollbarContext,
} from "./scroll-area-context.tsx";
export type {
	ScrollAreaOrientation,
	ScrollAreaType,
} from "./scroll-area-utils.ts";
