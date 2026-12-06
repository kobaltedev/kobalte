// https://jestjs.io/docs/26.x/manual-mocks#mocking-methods-which-are-not-implemented-in-jsdom
import { afterEach, beforeEach, vi } from "vitest";

export function setupMatchMediaMock() {
	Object.defineProperty(window, "matchMedia", {
		writable: true,
		value: vi.fn().mockImplementation((query) => ({
			matches: false,
			media: query,
			onchange: null,
			addListener: vi.fn(), // deprecated
			removeListener: vi.fn(), // deprecated
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
			dispatchEvent: vi.fn(),
		})),
	});
}

/**
 * Stubs `Element.prototype.getAnimations`, which jsdom does not implement, for
 * each test of the enclosing suite, so code waiting on CSS animations can be tested.
 * `animate(target)` starts a fake running animation, returned by `getAnimations()`
 * on the target (and on its ancestors with `{ subtree: true }`) until the returned
 * function is called, which finishes it.
 */
export function installAnimationsMock() {
	type Entry = { target: Element; animation: Animation };

	let entries: Entry[] = [];
	let original: PropertyDescriptor | undefined;

	beforeEach(() => {
		original = Object.getOwnPropertyDescriptor(
			Element.prototype,
			"getAnimations",
		);

		Object.defineProperty(Element.prototype, "getAnimations", {
			configurable: true,
			writable: true,
			value(this: Element, options?: GetAnimationsOptions) {
				return entries
					.filter(
						(entry) =>
							entry.target === this ||
							(options?.subtree && this.contains(entry.target)),
					)
					.map((entry) => entry.animation);
			},
		});
	});

	afterEach(() => {
		entries = [];

		if (original) {
			Object.defineProperty(Element.prototype, "getAnimations", original);
		} else {
			delete (Element.prototype as Partial<Element>).getAnimations;
		}
	});

	return {
		animate(target: Element) {
			let resolve!: () => void;

			const animation = {
				playState: "running",
				playbackRate: 1,
				effect: { getComputedTiming: () => ({ endTime: 200 }) },
				finished: new Promise<void>((r) => {
					resolve = r;
				}),
			} as unknown as Animation;

			const entry: Entry = { target, animation };
			entries.push(entry);

			return () => {
				entries = entries.filter((e) => e !== entry);
				resolve();
			};
		},
	};
}
