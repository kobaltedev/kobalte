import { fireEvent, render } from "@solidjs/testing-library";
import { flush, OBSERVE } from "solid-js";
import { attribution } from "solid-js/attribution";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { I18nProvider } from "../i18n/index.tsx";
import * as ScrollArea from "./index.tsx";
import {
	getScrollFromPointer,
	getThumbOffset,
	getThumbSize,
	MIN_THUMB_SIZE,
	type ScrollAreaType,
} from "./scroll-area-utils.ts";

/* -------------------------------------------------------------------------------------------------
 * Layout mocks: jsdom has no layout, so every size is driven from `dims`.
 * -----------------------------------------------------------------------------------------------*/

interface Dims {
	viewport: {
		clientWidth: number;
		clientHeight: number;
		scrollWidth: number;
		scrollHeight: number;
	};
	/** Inner length of a scrollbar along its orientation. */
	scrollbarLength: number;
	/** Thickness of a scrollbar (`offsetWidth` vertical / `offsetHeight` horizontal). */
	scrollbarThickness: number;
}

let dims: Dims;
const scrollPositions = new WeakMap<Element, { top: number; left: number }>();
const descriptors = new Map<string, PropertyDescriptor | undefined>();
const resizeObservers: Array<{ callback: ResizeObserverCallback }> = [];
let originalResizeObserver: PropertyDescriptor | undefined;

function role(el: Element) {
	if (el.hasAttribute("data-kb-scroll-area-viewport")) {
		return "viewport";
	}
	const orientation = el.getAttribute("data-orientation");
	if (el.getAttribute("data-testid")?.startsWith("scrollbar")) {
		return orientation === "horizontal" ? "scrollbar-x" : "scrollbar-y";
	}
	return undefined;
}

function mockGetter(name: string, get: (el: HTMLElement) => number) {
	descriptors.set(
		name,
		Object.getOwnPropertyDescriptor(HTMLElement.prototype, name) ??
			Object.getOwnPropertyDescriptor(Element.prototype, name),
	);
	Object.defineProperty(HTMLElement.prototype, name, {
		configurable: true,
		get(this: HTMLElement) {
			return get(this);
		},
	});
}

function mockScroll(name: "scrollTop" | "scrollLeft") {
	descriptors.set(
		name,
		Object.getOwnPropertyDescriptor(Element.prototype, name),
	);
	const key = name === "scrollTop" ? "top" : "left";
	Object.defineProperty(HTMLElement.prototype, name, {
		configurable: true,
		get(this: HTMLElement) {
			return scrollPositions.get(this)?.[key] ?? 0;
		},
		set(this: HTMLElement, value: number) {
			const current = scrollPositions.get(this) ?? { top: 0, left: 0 };
			scrollPositions.set(this, { ...current, [key]: value });
		},
	});
}

beforeEach(() => {
	dims = {
		viewport: {
			clientWidth: 100,
			clientHeight: 100,
			scrollWidth: 100,
			scrollHeight: 400,
		},
		scrollbarLength: 100,
		scrollbarThickness: 10,
	};

	mockGetter("clientWidth", (el) => {
		const r = role(el);
		if (r === "viewport") return dims.viewport.clientWidth;
		if (r === "scrollbar-x") return dims.scrollbarLength;
		if (r === "scrollbar-y") return dims.scrollbarThickness;
		return 0;
	});
	mockGetter("clientHeight", (el) => {
		const r = role(el);
		if (r === "viewport") return dims.viewport.clientHeight;
		if (r === "scrollbar-y") return dims.scrollbarLength;
		if (r === "scrollbar-x") return dims.scrollbarThickness;
		return 0;
	});
	mockGetter("scrollWidth", (el) =>
		role(el) === "viewport" ? dims.viewport.scrollWidth : 0,
	);
	mockGetter("scrollHeight", (el) =>
		role(el) === "viewport" ? dims.viewport.scrollHeight : 0,
	);
	mockGetter("offsetWidth", (el) =>
		role(el) === "scrollbar-y" ? dims.scrollbarThickness : 0,
	);
	mockGetter("offsetHeight", (el) =>
		role(el) === "scrollbar-x" ? dims.scrollbarThickness : 0,
	);
	mockScroll("scrollTop");
	mockScroll("scrollLeft");

	originalResizeObserver = Object.getOwnPropertyDescriptor(
		globalThis,
		"ResizeObserver",
	);
	Object.defineProperty(globalThis, "ResizeObserver", {
		configurable: true,
		writable: true,
		value: class ResizeObserver {
			callback: ResizeObserverCallback;
			constructor(callback: ResizeObserverCallback) {
				this.callback = callback;
				resizeObservers.push(this);
			}
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	});
});

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
	document.body.style.webkitUserSelect = "";

	for (const [name, descriptor] of descriptors) {
		if (descriptor) {
			Object.defineProperty(HTMLElement.prototype, name, descriptor);
		} else {
			Reflect.deleteProperty(HTMLElement.prototype, name);
		}
	}
	descriptors.clear();

	if (originalResizeObserver) {
		Object.defineProperty(globalThis, "ResizeObserver", originalResizeObserver);
	} else {
		Reflect.deleteProperty(globalThis, "ResizeObserver");
	}
	resizeObservers.length = 0;
});

function Example(props: {
	type?: ScrollAreaType;
	scrollHideDelay?: number;
	horizontal?: boolean;
	forceMount?: boolean;
	dir?: "ltr" | "rtl";
}) {
	return (
		<ScrollArea.Root
			data-testid="root"
			type={props.type}
			scrollHideDelay={props.scrollHideDelay}
			dir={props.dir}
		>
			<ScrollArea.Viewport data-testid="viewport">
				<ScrollArea.Content data-testid="content">content</ScrollArea.Content>
			</ScrollArea.Viewport>
			<ScrollArea.Scrollbar
				data-testid="scrollbar-y"
				orientation="vertical"
				forceMount={props.forceMount}
			>
				<ScrollArea.Thumb data-testid="thumb-y" />
			</ScrollArea.Scrollbar>
			{props.horizontal && (
				<ScrollArea.Scrollbar
					data-testid="scrollbar-x"
					orientation="horizontal"
					forceMount={props.forceMount}
				>
					<ScrollArea.Thumb data-testid="thumb-x" />
				</ScrollArea.Scrollbar>
			)}
			<ScrollArea.Corner data-testid="corner" />
		</ScrollArea.Root>
	);
}

function scrollViewport(viewport: HTMLElement, top: number, left = 0) {
	viewport.scrollTop = top;
	viewport.scrollLeft = left;
	fireEvent.scroll(viewport);
	flush();
}

describe("scroll-area utils", () => {
	const track = { size: 100, paddingStart: 0, paddingEnd: 0 };

	it("sizes the thumb from the visible ratio", () => {
		expect(getThumbSize({ viewport: 100, content: 400 }, track)).toBe(25);
		expect(getThumbSize({ viewport: 100, content: 200 }, track)).toBe(50);
	});

	it("subtracts the track padding from the thumb size", () => {
		expect(
			getThumbSize(
				{ viewport: 100, content: 200 },
				{ size: 100, paddingStart: 5, paddingEnd: 15 },
			),
		).toBe(40);
	});

	it("clamps the thumb to a minimum size", () => {
		expect(getThumbSize({ viewport: 100, content: 100000 }, track)).toBe(
			MIN_THUMB_SIZE,
		);
	});

	it("returns a full-size thumb without overflow and 0 without content", () => {
		expect(getThumbSize({ viewport: 100, content: 100 }, track)).toBe(100);
		expect(getThumbSize({ viewport: 100, content: 0 }, track)).toBe(0);
	});

	it("positions the thumb proportionally to the scroll position", () => {
		const axis = { viewport: 100, content: 400 };
		expect(getThumbOffset({ ...axis, scroll: 0 }, track)).toBe(0);
		expect(getThumbOffset({ ...axis, scroll: 150 }, track)).toBe(37.5);
		expect(getThumbOffset({ ...axis, scroll: 300 }, track)).toBe(75);
		// overscroll (e.g. rubber-banding) is clamped
		expect(getThumbOffset({ ...axis, scroll: 350 }, track)).toBe(75);
		expect(getThumbOffset({ ...axis, scroll: -20 }, track)).toBe(0);
	});

	it("positions the thumb with negative offsets for reversed (RTL) scrolling", () => {
		const axis = { viewport: 100, content: 400 };
		expect(getThumbOffset({ ...axis, scroll: 0 }, track, true)).toBe(0);
		expect(getThumbOffset({ ...axis, scroll: -150 }, track, true)).toBe(-37.5);
		expect(getThumbOffset({ ...axis, scroll: -300 }, track, true)).toBe(-75);
	});

	it("maps a pointer position back to a scroll position", () => {
		const axis = { viewport: 100, content: 400 };
		// thumb is 25px, grabbed in its middle
		expect(getScrollFromPointer(12.5, 12.5, axis, track)).toBe(0);
		expect(getScrollFromPointer(50, 12.5, axis, track)).toBe(150);
		expect(getScrollFromPointer(87.5, 12.5, axis, track)).toBe(300);
		expect(getScrollFromPointer(200, 12.5, axis, track)).toBe(300);
		expect(getScrollFromPointer(-10, 12.5, axis, track)).toBe(0);
		// reversed: pointer at the start edge is the most negative position
		expect(getScrollFromPointer(12.5, 12.5, axis, track, true)).toBe(-300);
		expect(getScrollFromPointer(87.5, 12.5, axis, track, true)).toBe(0);
	});
});

describe("ScrollArea", () => {
	it("renders the parts with the expected attributes", () => {
		const { getByTestId } = render(() => <Example type="always" />);
		flush();

		const root = getByTestId("root");
		const viewport = getByTestId("viewport");
		const scrollbar = getByTestId("scrollbar-y");
		const content = getByTestId("content");

		expect(viewport.parentElement).toBe(root);
		expect(content.parentElement).toBe(viewport);
		expect(root).toHaveAttribute("data-overflow-y");
		expect(root).not.toHaveAttribute("data-overflow-x");
		expect(viewport).toHaveAttribute("data-overflow-y");
		expect(scrollbar).toHaveAttribute("aria-hidden", "true");
		expect(scrollbar).toHaveAttribute("data-orientation", "vertical");
		expect(scrollbar).toHaveAttribute("data-state", "visible");
		expect(viewport.style.overflowY).toBe("scroll");
		expect(viewport.style.overflowX).toBe("hidden");
	});

	it("makes the viewport focusable only while it overflows", () => {
		const { getByTestId } = render(() => <Example type="auto" />);
		flush();

		const viewport = getByTestId("viewport");
		expect(viewport).toHaveAttribute("tabindex", "0");

		dims.viewport.scrollHeight = 100;
		scrollViewport(viewport, 0);
		expect(viewport).not.toHaveAttribute("tabindex");
	});

	it("sizes and positions the thumb from the scroll metrics", () => {
		const { getByTestId } = render(() => <Example type="always" />);
		flush();

		const scrollbar = getByTestId("scrollbar-y");
		const thumb = getByTestId("thumb-y");

		expect(
			scrollbar.style.getPropertyValue("--kb-scroll-area-thumb-height"),
		).toBe("25px");
		expect(thumb.style.height).toBe("var(--kb-scroll-area-thumb-height)");
		expect(thumb.style.transform).toBe("translate3d(0px, 0px, 0px)");

		scrollViewport(getByTestId("viewport"), 150);
		expect(thumb.style.transform).toBe("translate3d(0px, 37.5px, 0px)");

		scrollViewport(getByTestId("viewport"), 300);
		expect(thumb.style.transform).toBe("translate3d(0px, 75px, 0px)");
	});

	it("updates the thumb when the content resizes", () => {
		const { getByTestId } = render(() => <Example type="always" />);
		flush();

		dims.viewport.scrollHeight = 200;
		for (const observer of resizeObservers) {
			observer.callback(
				[
					{
						target: getByTestId("content"),
						contentRect: { width: 100, height: 200 },
					} as unknown as ResizeObserverEntry,
				],
				observer as unknown as ResizeObserver,
			);
		}
		flush();

		expect(
			getByTestId("scrollbar-y").style.getPropertyValue(
				"--kb-scroll-area-thumb-height",
			),
		).toBe("50px");
	});

	it("does not render the thumb without overflow", () => {
		dims.viewport.scrollHeight = 100;
		const { getByTestId, queryByTestId } = render(() => (
			<Example type="always" />
		));
		flush();

		expect(getByTestId("scrollbar-y")).toBeInTheDocument();
		expect(queryByTestId("thumb-y")).toBeNull();
	});

	it("exposes the corner size when both scrollbars are shown", () => {
		dims.viewport.scrollWidth = 300;
		const { getByTestId } = render(() => <Example type="always" horizontal />);
		flush();

		const root = getByTestId("root");
		expect(root.style.getPropertyValue("--kb-scroll-area-corner-width")).toBe(
			"10px",
		);
		expect(root.style.getPropertyValue("--kb-scroll-area-corner-height")).toBe(
			"10px",
		);
		expect(getByTestId("corner")).toHaveAttribute("aria-hidden", "true");
		expect(getByTestId("root")).toHaveAttribute("data-overflow-x");
		expect(getByTestId("viewport").style.overflowX).toBe("scroll");
	});

	it("does not render the corner with a single scrollbar", () => {
		const { queryByTestId } = render(() => <Example type="always" />);
		flush();

		expect(queryByTestId("corner")).toBeNull();
	});

	describe("visibility", () => {
		beforeEach(() => {
			vi.useFakeTimers();
		});

		it("type='always' shows the scrollbar even without overflow", () => {
			dims.viewport.scrollHeight = 100;
			const { getByTestId } = render(() => <Example type="always" />);
			flush();

			expect(getByTestId("scrollbar-y")).toHaveAttribute(
				"data-state",
				"visible",
			);
		});

		it("type='auto' shows the scrollbar only while the content overflows", async () => {
			const { getByTestId, queryByTestId } = render(() => (
				<Example type="auto" />
			));
			flush();
			expect(getByTestId("scrollbar-y")).toBeInTheDocument();

			dims.viewport.scrollHeight = 100;
			scrollViewport(getByTestId("viewport"), 0);
			await vi.advanceTimersByTimeAsync(0);
			flush();

			expect(queryByTestId("scrollbar-y")).toBeNull();
		});

		it("type='scroll' shows the scrollbar while scrolling and hides it after scrollHideDelay", async () => {
			const { getByTestId, queryByTestId } = render(() => (
				<Example type="scroll" scrollHideDelay={500} />
			));
			flush();

			expect(queryByTestId("scrollbar-y")).toBeNull();

			scrollViewport(getByTestId("viewport"), 50);
			await vi.advanceTimersByTimeAsync(0);
			flush();

			const scrollbar = getByTestId("scrollbar-y");
			expect(scrollbar).toHaveAttribute("data-state", "visible");
			expect(scrollbar).toHaveAttribute("data-scrolling");
			expect(getByTestId("root")).toHaveAttribute("data-scrolling");

			await vi.advanceTimersByTimeAsync(150);
			flush();
			// scrolling ended, but the scrollbar lingers
			expect(getByTestId("root")).not.toHaveAttribute("data-scrolling");
			expect(queryByTestId("scrollbar-y")).not.toBeNull();

			await vi.advanceTimersByTimeAsync(400);
			flush();
			expect(queryByTestId("scrollbar-y")).toBeNull();
		});

		it("type='scroll' keeps the scrollbar while scrolling continues", async () => {
			const { getByTestId, queryByTestId } = render(() => (
				<Example type="scroll" scrollHideDelay={500} />
			));
			flush();

			const viewport = getByTestId("viewport");
			scrollViewport(viewport, 50);
			await vi.advanceTimersByTimeAsync(400);
			scrollViewport(viewport, 60);
			await vi.advanceTimersByTimeAsync(400);
			flush();
			expect(queryByTestId("scrollbar-y")).not.toBeNull();

			await vi.advanceTimersByTimeAsync(200);
			flush();
			expect(queryByTestId("scrollbar-y")).toBeNull();
		});

		it("type='hover' shows the scrollbar on hover and hides it after scrollHideDelay", async () => {
			const { getByTestId, queryByTestId } = render(() => (
				<Example type="hover" scrollHideDelay={300} />
			));
			flush();

			const root = getByTestId("root");
			expect(queryByTestId("scrollbar-y")).toBeNull();

			fireEvent.pointerEnter(root);
			flush();
			await vi.advanceTimersByTimeAsync(0);
			flush();

			expect(root).toHaveAttribute("data-hovering");
			expect(getByTestId("scrollbar-y")).toHaveAttribute(
				"data-state",
				"visible",
			);
			expect(getByTestId("scrollbar-y")).toHaveAttribute("data-hovering");

			fireEvent.pointerLeave(root);
			flush();
			expect(root).not.toHaveAttribute("data-hovering");
			expect(queryByTestId("scrollbar-y")).not.toBeNull();

			await vi.advanceTimersByTimeAsync(299);
			flush();
			expect(queryByTestId("scrollbar-y")).not.toBeNull();

			await vi.advanceTimersByTimeAsync(1);
			flush();
			expect(getByTestId("scrollbar-y")).toHaveAttribute(
				"data-state",
				"hidden",
			);
			await vi.advanceTimersByTimeAsync(20);
			flush();
			expect(queryByTestId("scrollbar-y")).toBeNull();
		});

		it("type='hover' cancels the hide when the pointer comes back", async () => {
			const { getByTestId, queryByTestId } = render(() => (
				<Example type="hover" scrollHideDelay={300} />
			));
			flush();

			const root = getByTestId("root");
			fireEvent.pointerEnter(root);
			fireEvent.pointerLeave(root);
			await vi.advanceTimersByTimeAsync(200);
			fireEvent.pointerEnter(root);
			await vi.advanceTimersByTimeAsync(500);
			flush();

			expect(queryByTestId("scrollbar-y")).not.toBeNull();
		});

		it("type='hover' does not show the scrollbar without overflow", async () => {
			dims.viewport.scrollHeight = 100;
			const { getByTestId, queryByTestId } = render(() => (
				<Example type="hover" />
			));
			flush();

			fireEvent.pointerEnter(getByTestId("root"));
			await vi.advanceTimersByTimeAsync(0);
			flush();

			expect(queryByTestId("scrollbar-y")).toBeNull();
		});

		it("keeps a hidden scrollbar mounted with forceMount", async () => {
			const { getByTestId } = render(() => (
				<Example type="scroll" forceMount />
			));
			flush();

			expect(getByTestId("scrollbar-y")).toHaveAttribute(
				"data-state",
				"hidden",
			);

			scrollViewport(getByTestId("viewport"), 10);
			expect(getByTestId("scrollbar-y")).toHaveAttribute(
				"data-state",
				"visible",
			);
		});

		it("clears pending timers on unmount", async () => {
			const { getByTestId, unmount } = render(() => <Example type="scroll" />);
			flush();

			scrollViewport(getByTestId("viewport"), 10);
			expect(vi.getTimerCount()).toBeGreaterThan(0);

			unmount();
			flush();
			await vi.advanceTimersByTimeAsync(0);
			expect(vi.getTimerCount()).toBe(0);
		});
	});

	describe("thumb drag", () => {
		it("scrolls the viewport while dragging the thumb", () => {
			const { getByTestId } = render(() => <Example type="always" />);
			flush();

			const viewport = getByTestId("viewport");
			const scrollbar = getByTestId("scrollbar-y");
			const thumb = getByTestId("thumb-y");

			// grab the thumb 10px below its top edge
			fireEvent.pointerDown(thumb, { clientY: 10, button: 0, pointerId: 1 });
			flush();
			expect(viewport.scrollTop).toBe(0);
			expect(scrollbar).toHaveAttribute("data-dragging");
			expect(thumb).toHaveAttribute("data-dragging");

			fireEvent.pointerMove(scrollbar, { clientY: 47.5, pointerId: 1 });
			flush();
			expect(viewport.scrollTop).toBe(150);
			expect(thumb.style.transform).toBe("translate3d(0px, 37.5px, 0px)");

			fireEvent.pointerMove(scrollbar, { clientY: 500, pointerId: 1 });
			flush();
			expect(viewport.scrollTop).toBe(300);

			fireEvent.pointerUp(scrollbar, { clientY: 500, pointerId: 1 });
			flush();
			expect(scrollbar).not.toHaveAttribute("data-dragging");

			// moving after release no longer scrolls
			fireEvent.pointerMove(scrollbar, { clientY: 0, pointerId: 1 });
			flush();
			expect(viewport.scrollTop).toBe(300);
		});

		it("jumps to the pointer when the track is pressed", () => {
			const { getByTestId } = render(() => <Example type="always" />);
			flush();

			const viewport = getByTestId("viewport");
			const scrollbar = getByTestId("scrollbar-y");

			// centers the 25px thumb under the pointer: (50 - 12.5) / 75 * 300
			fireEvent.pointerDown(scrollbar, {
				clientY: 50,
				button: 0,
				pointerId: 1,
			});
			flush();
			expect(viewport.scrollTop).toBe(150);

			fireEvent.pointerMove(scrollbar, { clientY: 87.5, pointerId: 1 });
			flush();
			expect(viewport.scrollTop).toBe(300);

			fireEvent.pointerUp(scrollbar, { pointerId: 1 });
		});

		it("ignores non-primary buttons", () => {
			const { getByTestId } = render(() => <Example type="always" />);
			flush();

			fireEvent.pointerDown(getByTestId("scrollbar-y"), {
				clientY: 50,
				button: 2,
			});
			flush();
			expect(getByTestId("viewport").scrollTop).toBe(0);
		});

		it("drags the horizontal thumb in RTL", () => {
			dims.viewport.scrollWidth = 400;
			dims.viewport.scrollHeight = 100;
			const { getByTestId } = render(() => (
				<I18nProvider locale="ar">
					<Example type="always" horizontal />
				</I18nProvider>
			));
			flush();

			const root = getByTestId("root");
			const viewport = getByTestId("viewport");
			const scrollbar = getByTestId("scrollbar-x");
			const thumb = getByTestId("thumb-x");

			expect(root).toHaveAttribute("dir", "rtl");
			expect(scrollbar.style.right).toBe("0px");

			// in RTL the thumb rests at the right edge (75..100); grab its middle
			fireEvent.pointerDown(thumb, { clientX: 87.5, button: 0, pointerId: 1 });
			flush();
			expect(viewport.scrollLeft).toBe(0);

			fireEvent.pointerMove(scrollbar, { clientX: 50, pointerId: 1 });
			flush();
			expect(viewport.scrollLeft).toBe(-150);
			expect(thumb.style.transform).toBe("translate3d(-37.5px, 0px, 0px)");

			fireEvent.pointerUp(scrollbar, { pointerId: 1 });
		});
	});

	describe("dir prop", () => {
		it("drags the horizontal thumb with dir='rtl' and no I18nProvider", () => {
			dims.viewport.scrollWidth = 400;
			dims.viewport.scrollHeight = 100;
			const { getByTestId } = render(() => (
				<Example type="always" horizontal dir="rtl" />
			));
			flush();

			const root = getByTestId("root");
			const viewport = getByTestId("viewport");
			const scrollbar = getByTestId("scrollbar-x");
			const thumb = getByTestId("thumb-x");

			expect(root).toHaveAttribute("dir", "rtl");
			expect(scrollbar.style.right).toBe("0px");
			expect(scrollbar.style.left).toBe("var(--kb-scroll-area-corner-width)");

			fireEvent.pointerDown(thumb, { clientX: 87.5, button: 0, pointerId: 1 });
			flush();
			fireEvent.pointerMove(scrollbar, { clientX: 50, pointerId: 1 });
			flush();
			expect(viewport.scrollLeft).toBe(-150);
			expect(thumb.style.transform).toBe("translate3d(-37.5px, 0px, 0px)");

			fireEvent.pointerUp(scrollbar, { pointerId: 1 });
		});

		it("dir='ltr' overrides an RTL locale", () => {
			dims.viewport.scrollWidth = 400;
			dims.viewport.scrollHeight = 100;
			const { getByTestId } = render(() => (
				<I18nProvider locale="ar">
					<Example type="always" horizontal dir="ltr" />
				</I18nProvider>
			));
			flush();

			const viewport = getByTestId("viewport");
			const scrollbar = getByTestId("scrollbar-x");
			const thumb = getByTestId("thumb-x");

			expect(getByTestId("root")).toHaveAttribute("dir", "ltr");
			expect(getByTestId("scrollbar-y").style.right).toBe("0px");

			// the thumb rests at the left edge (0..25); grab its middle
			fireEvent.pointerDown(thumb, { clientX: 12.5, button: 0, pointerId: 1 });
			flush();
			fireEvent.pointerMove(scrollbar, { clientX: 50, pointerId: 1 });
			flush();
			expect(viewport.scrollLeft).toBe(150);
			expect(thumb.style.transform).toBe("translate3d(37.5px, 0px, 0px)");

			fireEvent.pointerUp(scrollbar, { pointerId: 1 });
		});
	});

	describe("drag visibility and cleanup", () => {
		beforeEach(() => {
			vi.useFakeTimers();
		});

		it("type='scroll' marks a drag as scrolling and lingers after pointerup", async () => {
			const { getByTestId, queryByTestId } = render(() => (
				<Example type="scroll" scrollHideDelay={600} />
			));
			flush();

			const viewport = getByTestId("viewport");
			scrollViewport(viewport, 10);
			await vi.advanceTimersByTimeAsync(0);
			flush();

			const scrollbar = getByTestId("scrollbar-y");
			const thumb = getByTestId("thumb-y");

			fireEvent.pointerDown(thumb, { clientY: 15, button: 0, pointerId: 1 });
			flush();

			// a long drag: the hide timer from the wheel scroll expires mid-drag
			for (let i = 1; i <= 4; i++) {
				fireEvent.pointerMove(scrollbar, {
					clientY: 15 + i * 10,
					pointerId: 1,
				});
				flush();
				expect(getByTestId("root")).toHaveAttribute("data-scrolling");
				expect(viewport).toHaveAttribute("data-scrolling");
				expect(scrollbar).toHaveAttribute("data-scrolling");
				await vi.advanceTimersByTimeAsync(50);
				flush();
			}
			// hold the thumb still past the hide delay
			await vi.advanceTimersByTimeAsync(2000);
			flush();
			expect(getByTestId("root")).not.toHaveAttribute("data-scrolling");
			expect(queryByTestId("scrollbar-y")).not.toBeNull();

			fireEvent.pointerUp(scrollbar, { pointerId: 1 });
			flush();
			await vi.advanceTimersByTimeAsync(50);
			flush();
			expect(queryByTestId("scrollbar-y")).not.toBeNull();

			await vi.advanceTimersByTimeAsync(600);
			flush();
			await vi.advanceTimersByTimeAsync(50);
			flush();
			expect(queryByTestId("scrollbar-y")).toBeNull();
		});

		it("restores body user-select and viewport scroll-behavior after pointerup", () => {
			document.body.style.webkitUserSelect = "text";
			const { getByTestId } = render(() => <Example type="always" />);
			flush();

			const viewport = getByTestId("viewport");
			viewport.style.scrollBehavior = "smooth";
			const scrollbar = getByTestId("scrollbar-y");

			fireEvent.pointerDown(getByTestId("thumb-y"), {
				clientY: 10,
				button: 0,
				pointerId: 1,
			});
			flush();
			expect(document.body.style.webkitUserSelect).toBe("none");
			expect(viewport.style.scrollBehavior).toBe("auto");

			fireEvent.pointerUp(scrollbar, { pointerId: 1 });
			flush();
			expect(document.body.style.webkitUserSelect).toBe("text");
			expect(viewport.style.scrollBehavior).toBe("smooth");
		});

		it("restores body user-select and viewport scroll-behavior on unmount mid-drag", () => {
			document.body.style.webkitUserSelect = "text";
			const { getByTestId, unmount } = render(() => <Example type="always" />);
			flush();

			const viewport = getByTestId("viewport");
			viewport.style.scrollBehavior = "smooth";

			fireEvent.pointerDown(getByTestId("thumb-y"), {
				clientY: 10,
				button: 0,
				pointerId: 1,
			});
			flush();
			expect(viewport.style.scrollBehavior).toBe("auto");

			unmount();
			flush();
			expect(document.body.style.webkitUserSelect).toBe("text");
			expect(viewport.style.scrollBehavior).toBe("smooth");
		});
	});

	it("does not emit effect feedback warnings while scrollbars toggle", async () => {
		vi.useFakeTimers();
		const release = attribution.enable({ log: false });
		const capture = OBSERVE!.diagnostics.capture();

		try {
			const { getByTestId } = render(() => (
				<Example type="scroll" scrollHideDelay={100} horizontal />
			));
			flush();

			const viewport = getByTestId("viewport");
			for (let i = 1; i <= 4; i++) {
				scrollViewport(viewport, i * 10, i * 10);
				await vi.advanceTimersByTimeAsync(200);
				flush();
			}

			// Measuring layout from a ref is reported as `info` (the cost of
			// measuring); anything at `warn` is a real feedback loop or tear.
			const warnings = capture
				.stop()
				.filter(
					(e) =>
						(e.code === "EFFECT_WRITES_OWN_SOURCE" ||
							e.code === "EFFECT_RELAY_TEAR") &&
						e.severity !== "info",
				)
				.map((e) => e.code);
			expect(warnings).toEqual([]);
		} finally {
			release();
		}
	});
});
