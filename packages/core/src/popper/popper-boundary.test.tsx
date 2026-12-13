import { platform } from "@floating-ui/dom";
import { fireEvent, render, waitFor } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { type MockInstance, vi } from "vitest";
import * as Popover from "../popover";
import * as Select from "../select";
import { Popper, type PopperBoundary, PopperBoundaryProvider } from ".";

/*
 * Vitest runs with `isolate: false`, so a `vi.mock("@floating-ui/dom")` here
 * never applies once another file has loaded popper-root.tsx with the real
 * module. Instead, these tests spy on `platform.getClippingRect`.
 *
 * popper-root.tsx passes computePosition `{ ...platform, isRTL }`, built at
 * call time from the shared `platform` object, so the spy sees every
 * `detectOverflow` call:
 * - flip, shift and size call it with the floating element and the boundary
 *   they were given (floating-ui's default is "clippingAncestors");
 * - hide calls it with `elementContext: "reference"`, so with the reference
 *   element and its own default boundary;
 * - arrow never calls it.
 *
 * The boundary each middleware receives is therefore read from the
 * `getClippingRect` calls whose element is the floating element, and the
 * calls on the reference element (one per update, from hide) count updates.
 */

type ClippingRectArgs = Parameters<typeof platform.getClippingRect>[0];

const DEFAULT_BOUNDARY = "clippingAncestors";

const RECT = { x: 165, y: 32, width: 1000, height: 700 };
const OTHER_RECT = { x: 41, y: 0, width: 1200, height: 800 };

let getClippingRect: MockInstance<typeof platform.getClippingRect>;

function clippingCalls() {
	return getClippingRect.mock.calls.map((call) => call[0] as ClippingRectArgs);
}

/** Calls made by flip, shift and size: not on the reference element. */
function floatingCalls(reference?: Element) {
	return clippingCalls().filter((args) => args.element !== reference);
}

/** Calls made by hide: on the reference element. One per position update. */
function referenceCalls(reference: Element) {
	return clippingCalls().filter((args) => args.element === reference);
}

/** The boundaries flip, shift and size received, deduplicated. */
function floatingBoundaries(reference?: Element) {
	return [...new Set(floatingCalls(reference).map((args) => args.boundary))];
}

/** Lets any pending (async) computePosition run to completion. */
async function settle() {
	for (let i = 0; i < 3; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0));
	}
}

/** Waits for the first position update to complete. */
async function firstUpdate(reference?: Element) {
	await waitFor(() => {
		// flip, shift and size each ran at least once.
		expect(floatingCalls(reference).length).toBeGreaterThanOrEqual(3);
	});
	await settle();
}

/** Triggers a new position update and waits for it to complete. */
async function reposition() {
	getClippingRect.mockClear();
	fireEvent(window, new Event("resize"));
	await waitFor(() => {
		expect(getClippingRect).toHaveBeenCalled();
	});
	await settle();
}

function TestPopper(props: {
	boundary?: PopperBoundary;
	children?: JSX.Element;
}) {
	const [anchor, setAnchor] = createSignal<HTMLElement>();
	const [content, setContent] = createSignal<HTMLElement>();

	return (
		<Popper
			anchorRef={anchor}
			contentRef={content}
			boundary={props.boundary}
			hideWhenDetached
		>
			<button type="button" data-testid="anchor" ref={setAnchor}>
				Anchor
			</button>
			<Popper.Positioner>
				<div data-testid="content" ref={setContent}>
					<Popper.Arrow />
					Content
				</div>
			</Popper.Positioner>
			{props.children}
		</Popper>
	);
}

/** Renders a TestPopper and waits for its first position update. */
async function renderPopper(ui: () => JSX.Element) {
	const result = render(ui);
	const anchor = result.getByTestId("anchor");
	const content = result.getByTestId("content");

	await firstUpdate(anchor);

	return { ...result, anchor, content };
}

describe("Popper boundary", () => {
	beforeEach(() => {
		getClippingRect = vi.spyOn(platform, "getClippingRect");
	});

	afterEach(() => {
		getClippingRect.mockRestore();
	});

	// The original test also asserted `padding: 8` on each middleware. Padding
	// never reaches `getClippingRect` (detectOverflow applies it afterwards),
	// so that unrelated assertion is dropped.
	it("passes no boundary by default, leaving floating-ui's own", async () => {
		const { anchor } = await renderPopper(() => <TestPopper />);

		expect(floatingBoundaries(anchor)).toEqual([DEFAULT_BOUNDARY]);
	});

	// The original asserted the middleware factories' options; here each
	// middleware's boundary is observed through `getClippingRect`. Arrow never
	// calls detectOverflow, so "not to arrow" is covered by every call being
	// either the floating element's (flip/shift/size) or the reference's (hide).
	it("passes the 'boundary' prop to flip, shift and size, and not to hide or arrow", async () => {
		const { anchor, content } = await renderPopper(() => (
			<TestPopper boundary={RECT} />
		));

		// floating-ui's floating element is the positioner around the content.
		const positioner = content.closest("[data-popper-positioner]");
		const floating = floatingCalls(anchor);

		expect(positioner).not.toBeNull();
		expect(floating.length).toBeGreaterThanOrEqual(3);

		for (const args of floating) {
			expect(args.element).toBe(positioner);
			expect(args.boundary).toBe(RECT);
		}

		const hide = referenceCalls(anchor);
		expect(hide.length).toBeGreaterThan(0);

		for (const args of hide) {
			expect(args.boundary).toBe(DEFAULT_BOUNDARY);
		}
	});

	it("accepts an element as boundary", async () => {
		const element = document.createElement("div");
		document.body.append(element);

		const { anchor } = await renderPopper(() => (
			<TestPopper boundary={element} />
		));

		expect(floatingBoundaries(anchor)).toEqual([element]);

		element.remove();
	});

	// The original compared the function's call count with the number of
	// `flip(...)` factory calls (one per update). Here updates are counted by
	// hide's `getClippingRect` calls on the reference element, one per update.
	it("calls a function boundary once per position update and never caches it", async () => {
		let current = RECT;
		const boundary = vi.fn(() => ({ ...current }));

		const { anchor } = await renderPopper(() => (
			<TestPopper boundary={boundary} />
		));

		const updatesAfterMount = referenceCalls(anchor).length;

		expect(updatesAfterMount).toBeGreaterThan(0);
		expect(boundary.mock.calls.length).toBe(updatesAfterMount);

		// One reading (a fresh object on every call) is shared by the three
		// middleware of an update.
		const lastReading = boundary.mock.results.at(-1)?.value;
		const lastUpdate = floatingCalls(anchor).slice(-3);

		expect(lastReading).toEqual(RECT);
		expect(lastUpdate).toHaveLength(3);

		for (const args of lastUpdate) {
			expect(args.boundary).toBe(lastReading);
		}

		// The layout moves, then something makes floating-ui place again.
		const callsBefore = boundary.mock.calls.length;
		current = OTHER_RECT;
		await reposition();

		expect(referenceCalls(anchor)).toHaveLength(1);
		expect(boundary.mock.calls.length).toBe(callsBefore + 1);

		const newReading = boundary.mock.results.at(-1)?.value;

		expect(newReading).toEqual(OTHER_RECT);
		expect(floatingBoundaries(anchor)).toEqual([newReading]);
	});

	it("falls back to floating-ui's default when a function boundary returns undefined", async () => {
		const { anchor } = await renderPopper(() => (
			<PopperBoundaryProvider boundary={OTHER_RECT}>
				<TestPopper boundary={() => undefined} />
			</PopperBoundaryProvider>
		));

		expect(floatingBoundaries(anchor)).toEqual([DEFAULT_BOUNDARY]);
	});

	it("falls back to floating-ui's default when a function boundary returns null", async () => {
		// e.g. `() => document.getElementById("app")` before #app is rendered.
		// floating-ui would throw on a null boundary in every update.
		const { anchor } = await renderPopper(() => (
			<TestPopper boundary={() => document.getElementById("missing")} />
		));

		expect(floatingBoundaries(anchor)).toEqual([DEFAULT_BOUNDARY]);
	});

	it("skips the provider when the 'boundary' prop is null", async () => {
		const { anchor } = await renderPopper(() => (
			<PopperBoundaryProvider boundary={RECT}>
				<TestPopper boundary={null} />
			</PopperBoundaryProvider>
		));

		expect(floatingBoundaries(anchor)).toEqual([DEFAULT_BOUNDARY]);
	});

	it("uses the provider's boundary when the popper has none", async () => {
		const { anchor } = await renderPopper(() => (
			<PopperBoundaryProvider boundary={RECT}>
				<TestPopper />
			</PopperBoundaryProvider>
		));

		expect(floatingBoundaries(anchor)).toEqual([RECT]);
	});

	it("calls a provider's function boundary on every position update", async () => {
		let current = RECT;
		const boundary = vi.fn(() => current);

		const { anchor } = await renderPopper(() => (
			<PopperBoundaryProvider boundary={boundary}>
				<TestPopper />
			</PopperBoundaryProvider>
		));

		expect(floatingBoundaries(anchor)).toEqual([RECT]);

		current = OTHER_RECT;
		await reposition();

		expect(floatingBoundaries(anchor)).toEqual([OTHER_RECT]);
	});

	it("prefers the 'boundary' prop over the provider's", async () => {
		const { anchor } = await renderPopper(() => (
			<PopperBoundaryProvider boundary={OTHER_RECT}>
				<TestPopper boundary={RECT} />
			</PopperBoundaryProvider>
		));

		expect(floatingBoundaries(anchor)).toEqual([RECT]);
	});

	it("restores floating-ui's default below a nested provider without boundary", async () => {
		const { anchor } = await renderPopper(() => (
			<PopperBoundaryProvider boundary={RECT}>
				<PopperBoundaryProvider>
					<TestPopper />
				</PopperBoundaryProvider>
			</PopperBoundaryProvider>
		));

		expect(floatingBoundaries(anchor)).toEqual([DEFAULT_BOUNDARY]);
	});

	it("follows a provider whose boundary changes", async () => {
		const [boundary, setBoundary] = createSignal<PopperBoundary | undefined>(
			RECT,
		);

		const { anchor } = await renderPopper(() => (
			<PopperBoundaryProvider boundary={boundary()}>
				<TestPopper />
			</PopperBoundaryProvider>
		));

		expect(floatingBoundaries(anchor)).toEqual([RECT]);

		setBoundary(undefined);
		flush();
		await reposition();

		expect(floatingBoundaries(anchor)).toEqual([DEFAULT_BOUNDARY]);
	});

	// Popover and Select have no `hideWhenDetached`, so every
	// `getClippingRect` call comes from flip, shift or size.
	it("reaches a Popover through the provider, and through its own prop", async () => {
		const first = render(() => (
			<PopperBoundaryProvider boundary={RECT}>
				<Popover.Root open>
					<Popover.Trigger>Trigger</Popover.Trigger>
					<Popover.Portal>
						<Popover.Content>Content</Popover.Content>
					</Popover.Portal>
				</Popover.Root>
			</PopperBoundaryProvider>
		));

		await firstUpdate();

		expect(floatingBoundaries()).toEqual([RECT]);

		first.unmount();
		await settle();
		getClippingRect.mockClear();

		render(() => (
			<Popover.Root open boundary={OTHER_RECT}>
				<Popover.Trigger>Trigger</Popover.Trigger>
				<Popover.Portal>
					<Popover.Content>Content</Popover.Content>
				</Popover.Portal>
			</Popover.Root>
		));

		await firstUpdate();

		expect(floatingBoundaries()).toEqual([OTHER_RECT]);
	});

	it("forwards a Select's 'boundary' prop to its popper, not to the DOM", async () => {
		const { container } = render(() => (
			<Select.Root
				open
				boundary={RECT}
				options={["One", "Two"]}
				itemComponent={(props) => (
					<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
				)}
			>
				<Select.Trigger>
					<Select.Value<string>>
						{(state) => state.selectedOption()}
					</Select.Value>
				</Select.Trigger>
				<Select.Portal>
					<Select.Content>
						<Select.Listbox />
					</Select.Content>
				</Select.Portal>
			</Select.Root>
		));

		await firstUpdate();

		expect(floatingBoundaries()).toEqual([RECT]);
		expect(container.querySelector("[boundary]")).toBeNull();
		expect(document.querySelector("[boundary]")).toBeNull();
	});
});
