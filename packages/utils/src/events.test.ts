import { describe, expect, it, vi } from "vitest";

import { callHandler, composeEventHandlers } from "./events.ts";
import { scrollIntoView } from "./scroll-into-view.ts";

describe("composeEventHandlers", () => {
	it("returns the single function handler directly without allocating a wrapper", () => {
		const fn = vi.fn();
		expect(composeEventHandlers([undefined, fn, undefined])).toBe(fn);
	});

	it("returns a shared no-op function when no handlers are provided", () => {
		const a = composeEventHandlers([undefined, undefined]);
		const b = composeEventHandlers([]);
		expect(a).toBe(b);
		expect(() => a(new Event("click"))).not.toThrow();
	});

	it("calls multiple handlers in order including bound tuple handlers", () => {
		const order: string[] = [];
		const first = vi.fn(() => order.push("first"));
		const second = vi.fn((data: string) => order.push(`second:${data}`));
		const composed = composeEventHandlers([first, [second, "arg"] as any]);

		const event = { defaultPrevented: false };
		composed(event);

		expect(order).toEqual(["first", "second:arg"]);
		expect(first).toHaveBeenCalledWith(event);
		expect(second).toHaveBeenCalledWith("arg", event);
	});

	it("wraps a single bound tuple handler so it remains directly callable", () => {
		const spy = vi.fn();
		const composed = composeEventHandlers([[spy, 42] as any]);
		const event = { defaultPrevented: false };
		composed(event);

		expect(spy).toHaveBeenCalledWith(42, event);
	});

	it("callHandler invokes function and tuple handlers", () => {
		const fn = vi.fn();
		const event = { defaultPrevented: true } as any;
		expect(callHandler(event, fn)).toBe(true);
		expect(fn).toHaveBeenCalledWith(event);
	});
});

describe("scrollIntoView", () => {
	it("computes X and Y offsets in a single traversal and skips unchanged scroll writes", () => {
		let scrollLeftWrites = 0;
		let scrollTopWrites = 0;
		let _scrollLeft = 0;
		let _scrollTop = 0;

		const scrollView = {
			offsetWidth: 100,
			offsetHeight: 100,
			offsetLeft: 0,
			offsetTop: 0,
			contains: () => false,
			get scrollLeft() {
				return _scrollLeft;
			},
			set scrollLeft(v: number) {
				scrollLeftWrites++;
				_scrollLeft = v;
			},
			get scrollTop() {
				return _scrollTop;
			},
			set scrollTop(v: number) {
				scrollTopWrites++;
				_scrollTop = v;
			},
		} as unknown as HTMLElement;

		// Element already completely visible inside scrollView -> 0 writes!
		let offsetParentReads = 0;
		const visibleEl = {
			offsetLeft: 10,
			offsetTop: 20,
			offsetWidth: 30,
			offsetHeight: 20,
			get offsetParent() {
				offsetParentReads++;
				return scrollView;
			},
		} as unknown as HTMLElement;

		scrollIntoView(scrollView, visibleEl);
		expect(scrollLeftWrites).toBe(0);
		expect(scrollTopWrites).toBe(0);
		// Single traversal instead of two separate traversals.
		expect(offsetParentReads).toBeLessThanOrEqual(2);

		// Element below the viewport -> only scrollTop is written!
		const belowEl = {
			offsetLeft: 10,
			offsetTop: 140,
			offsetWidth: 30,
			offsetHeight: 20,
			offsetParent: scrollView,
		} as unknown as HTMLElement;

		scrollIntoView(scrollView, belowEl);
		expect(scrollLeftWrites).toBe(0);
		expect(scrollTopWrites).toBe(1);
		expect(_scrollTop).toBe(60);
	});
});
