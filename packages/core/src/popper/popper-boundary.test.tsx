import * as floatingUi from "@floating-ui/dom";
import { fireEvent, render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { type Mock, vi } from "vitest";
import * as Popover from "../popover";
import * as Select from "../select";
import { Popper, type PopperBoundary, PopperBoundaryProvider } from ".";

vi.mock("@floating-ui/dom", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@floating-ui/dom")>();

	return {
		...actual,
		flip: vi.fn(actual.flip),
		shift: vi.fn(actual.shift),
		size: vi.fn(actual.size),
		hide: vi.fn(actual.hide),
		arrow: vi.fn(actual.arrow),
	};
});

const flip = floatingUi.flip as unknown as Mock;
const shift = floatingUi.shift as unknown as Mock;
const size = floatingUi.size as unknown as Mock;
const hide = floatingUi.hide as unknown as Mock;
const arrow = floatingUi.arrow as unknown as Mock;

const RECT = { x: 165, y: 32, width: 1000, height: 700 };
const OTHER_RECT = { x: 41, y: 0, width: 1200, height: 800 };

/** The options the middleware factory was last called with. */
function lastOptions(middleware: Mock) {
	const calls = middleware.mock.calls;

	return calls[calls.length - 1]?.[0] as Record<string, unknown>;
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
			<button type="button" ref={setAnchor}>
				Anchor
			</button>
			<Popper.Positioner>
				<div ref={setContent}>
					<Popper.Arrow />
					Content
				</div>
			</Popper.Positioner>
			{props.children}
		</Popper>
	);
}

describe("Popper boundary", () => {
	beforeEach(() => {
		for (const mock of [flip, shift, size, hide, arrow]) {
			mock.mockClear();
		}
	});

	it("passes no boundary by default, leaving floating-ui's own", () => {
		render(() => <TestPopper />);

		expect(flip).toHaveBeenCalled();

		for (const middleware of [flip, shift, size]) {
			expect(lastOptions(middleware)).not.toHaveProperty("boundary");
			expect(lastOptions(middleware).padding).toBe(8);
		}
	});

	it("passes the 'boundary' prop to flip, shift and size, and not to hide or arrow", () => {
		render(() => <TestPopper boundary={RECT} />);

		for (const middleware of [flip, shift, size]) {
			expect(lastOptions(middleware).boundary).toBe(RECT);
			expect(lastOptions(middleware).padding).toBe(8);
		}

		expect(hide).toHaveBeenCalled();
		expect(arrow).toHaveBeenCalled();
		expect(lastOptions(hide)).not.toHaveProperty("boundary");
		expect(lastOptions(arrow)).not.toHaveProperty("boundary");
	});

	it("accepts an element as boundary", () => {
		const element = document.createElement("div");
		document.body.append(element);

		render(() => <TestPopper boundary={element} />);

		expect(lastOptions(shift).boundary).toBe(element);

		element.remove();
	});

	it("calls a function boundary once per position update and never caches it", () => {
		let current = RECT;
		const boundary = vi.fn(() => ({ ...current }));

		render(() => <TestPopper boundary={boundary} />);

		const callsAfterMount = boundary.mock.calls.length;
		const updatesAfterMount = flip.mock.calls.length;

		expect(callsAfterMount).toBe(updatesAfterMount);
		expect(lastOptions(flip).boundary).toEqual(RECT);

		// One reading is shared by the three middleware of an update.
		expect(lastOptions(shift).boundary).toBe(lastOptions(flip).boundary);
		expect(lastOptions(size).boundary).toBe(lastOptions(flip).boundary);

		// The layout moves, then something makes floating-ui place again.
		current = OTHER_RECT;
		fireEvent(window, new Event("resize"));

		expect(flip.mock.calls.length).toBe(updatesAfterMount + 1);
		expect(boundary.mock.calls.length).toBe(callsAfterMount + 1);

		for (const middleware of [flip, shift, size]) {
			expect(lastOptions(middleware).boundary).toEqual(OTHER_RECT);
		}
	});

	it("falls back to floating-ui's default when a function boundary returns undefined", () => {
		render(() => (
			<PopperBoundaryProvider boundary={OTHER_RECT}>
				<TestPopper boundary={() => undefined} />
			</PopperBoundaryProvider>
		));

		for (const middleware of [flip, shift, size]) {
			expect(lastOptions(middleware)).not.toHaveProperty("boundary");
		}
	});

	it("uses the provider's boundary when the popper has none", () => {
		render(() => (
			<PopperBoundaryProvider boundary={RECT}>
				<TestPopper />
			</PopperBoundaryProvider>
		));

		for (const middleware of [flip, shift, size]) {
			expect(lastOptions(middleware).boundary).toBe(RECT);
		}
	});

	it("calls a provider's function boundary on every position update", () => {
		let current = RECT;
		const boundary = vi.fn(() => current);

		render(() => (
			<PopperBoundaryProvider boundary={boundary}>
				<TestPopper />
			</PopperBoundaryProvider>
		));

		expect(lastOptions(shift).boundary).toBe(RECT);

		current = OTHER_RECT;
		fireEvent(window, new Event("resize"));

		expect(lastOptions(shift).boundary).toBe(OTHER_RECT);
	});

	it("prefers the 'boundary' prop over the provider's", () => {
		render(() => (
			<PopperBoundaryProvider boundary={OTHER_RECT}>
				<TestPopper boundary={RECT} />
			</PopperBoundaryProvider>
		));

		expect(lastOptions(flip).boundary).toBe(RECT);
	});

	it("restores floating-ui's default below a nested provider without boundary", () => {
		render(() => (
			<PopperBoundaryProvider boundary={RECT}>
				<PopperBoundaryProvider>
					<TestPopper />
				</PopperBoundaryProvider>
			</PopperBoundaryProvider>
		));

		expect(flip).toHaveBeenCalled();

		for (const middleware of [flip, shift, size]) {
			expect(lastOptions(middleware)).not.toHaveProperty("boundary");
		}
	});

	it("follows a provider whose boundary changes", () => {
		const [boundary, setBoundary] = createSignal<PopperBoundary | undefined>(
			RECT,
		);

		render(() => (
			<PopperBoundaryProvider boundary={boundary()}>
				<TestPopper />
			</PopperBoundaryProvider>
		));

		expect(lastOptions(flip).boundary).toBe(RECT);

		setBoundary(undefined);
		flush();
		fireEvent(window, new Event("resize"));

		expect(lastOptions(flip)).not.toHaveProperty("boundary");
	});

	it("reaches a Popover through the provider, and through its own prop", () => {
		render(() => (
			<PopperBoundaryProvider boundary={RECT}>
				<Popover.Root open>
					<Popover.Trigger>Trigger</Popover.Trigger>
					<Popover.Portal>
						<Popover.Content>Content</Popover.Content>
					</Popover.Portal>
				</Popover.Root>
			</PopperBoundaryProvider>
		));

		expect(lastOptions(flip).boundary).toBe(RECT);

		flip.mockClear();

		render(() => (
			<Popover.Root open boundary={OTHER_RECT}>
				<Popover.Trigger>Trigger</Popover.Trigger>
				<Popover.Portal>
					<Popover.Content>Content</Popover.Content>
				</Popover.Portal>
			</Popover.Root>
		));

		expect(lastOptions(flip).boundary).toBe(OTHER_RECT);
	});

	it("forwards a Select's 'boundary' prop to its popper, not to the DOM", () => {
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

		expect(lastOptions(flip).boundary).toBe(RECT);
		expect(container.querySelector("[boundary]")).toBeNull();
	});
});
