import { platform } from "@floating-ui/dom";
import { createPointerEvent } from "@kobalte/tests";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush, Show } from "solid-js";
import { type MockInstance, vi } from "vitest";
import * as HoverCard from "../hover-card/index.tsx";
import * as Tooltip from "../tooltip/index.tsx";
import { Popper } from ".";
import type { Placement } from "./utils.ts";

// jsdom has no layout, so the anchor and the clipping area are stubbed.
const VIEWPORT = { x: 0, y: 0, width: 600, height: 400 };

let getClippingRect: MockInstance<typeof platform.getClippingRect>;
let getElementRects: MockInstance<typeof platform.getElementRects>;

/** The popper is 100px high, so it fits below, above, or on both sides of the anchor. */
function moveAnchor(y: number) {
	getElementRects.mockResolvedValue({
		reference: { x: 200, y, width: 100, height: 20 },
		floating: { x: 0, y: 0, width: 100, height: 100 },
	});
}

/** Flushes the pending changes and waits for the async position update. */
async function settle() {
	flush();
	await new Promise((resolve) => setTimeout(resolve));
	flush();
}

async function updatePosition() {
	const updates = getElementRects.mock.calls.length;
	window.dispatchEvent(new Event("scroll"));
	await settle();
	expect(getElementRects.mock.calls.length).toBeGreaterThan(updates);
}

function TestPopper(props: {
	open?: boolean;
	placement?: Placement;
	onCurrentPlacementChange?: (placement: Placement) => void;
}) {
	const [anchor, setAnchor] = createSignal<HTMLElement>();
	const [content, setContent] = createSignal<HTMLElement>();

	return (
		<Popper
			anchorRef={anchor}
			contentRef={content}
			placement={props.placement ?? "bottom"}
			onCurrentPlacementChange={props.onCurrentPlacementChange}
		>
			<button type="button" ref={setAnchor}>
				Anchor
			</button>
			<Show when={props.open ?? true}>
				<Popper.Positioner>
					<div ref={setContent}>Content</div>
				</Popper.Positioner>
			</Show>
		</Popper>
	);
}

describe("Popper onCurrentPlacementChange", () => {
	beforeEach(() => {
		getClippingRect = vi
			.spyOn(platform, "getClippingRect")
			.mockResolvedValue(VIEWPORT);
		getElementRects = vi.spyOn(platform, "getElementRects");
		moveAnchor(200);
	});

	afterEach(() => {
		getClippingRect.mockRestore();
		getElementRects.mockRestore();
	});

	it("is called once while position updates keep the same placement", async () => {
		const onChange = vi.fn();
		render(() => <TestPopper onCurrentPlacementChange={onChange} />);
		await settle();

		expect(onChange.mock.calls).toEqual([["bottom"]]);

		for (let i = 1; i <= 5; i++) {
			moveAnchor(200 - i * 10);
			await updatePosition();
		}

		expect(onChange.mock.calls).toEqual([["bottom"]]);
	});

	it("is called when the popper flips and when it flips back", async () => {
		const onChange = vi.fn();
		render(() => <TestPopper onCurrentPlacementChange={onChange} />);
		await settle();

		moveAnchor(370);
		await updatePosition();
		await updatePosition();
		expect(onChange.mock.calls).toEqual([["bottom"], ["top"]]);

		moveAnchor(200);
		await updatePosition();
		await updatePosition();
		expect(onChange.mock.calls).toEqual([["bottom"], ["top"], ["bottom"]]);
	});

	it("is called again when the popper reopens with the same placement", async () => {
		const onChange = vi.fn();
		const [open, setOpen] = createSignal(true);
		render(() => (
			<TestPopper open={open()} onCurrentPlacementChange={onChange} />
		));
		await settle();
		expect(onChange).toHaveBeenCalledTimes(1);

		setOpen(false);
		await settle();
		expect(onChange).toHaveBeenCalledTimes(1);

		setOpen(true);
		await settle();
		expect(onChange.mock.calls).toEqual([["bottom"], ["bottom"]]);
	});

	it("only follows the 'placement' prop when the resulting placement changes", async () => {
		const onChange = vi.fn();
		const [placement, setPlacement] = createSignal<Placement>("bottom");
		render(() => (
			<TestPopper placement={placement()} onCurrentPlacementChange={onChange} />
		));
		await settle();

		setPlacement("top");
		await settle();
		expect(onChange.mock.calls).toEqual([["bottom"], ["top"]]);

		// There is no room below the anchor, so "bottom" still ends up as "top".
		moveAnchor(370);
		setPlacement("bottom");
		await settle();
		expect(onChange.mock.calls).toEqual([["bottom"], ["top"]]);
	});

	it("calls a replaced handler from the next placement change on", async () => {
		const first = vi.fn();
		const second = vi.fn();
		const [handler, setHandler] = createSignal<{
			fn: (placement: Placement) => void;
		}>({ fn: first });
		render(() => <TestPopper onCurrentPlacementChange={handler().fn} />);
		await settle();

		setHandler({ fn: second });
		await settle();
		await updatePosition();
		expect(second).not.toHaveBeenCalled();

		moveAnchor(370);
		await updatePosition();
		expect(second.mock.calls).toEqual([["top"]]);
		expect(first.mock.calls).toEqual([["bottom"]]);
	});

	// The safe area is cached between position updates, see `invalidatePolygon`.
	it.each([
		["HoverCard", HoverCard],
		["Tooltip", Tooltip],
	] as const)(
		"%s updates its safe area when the content grows in place",
		async (_, Component) => {
			let notifyResize: (() => void) | undefined;
			vi.stubGlobal(
				"ResizeObserver",
				class {
					constructor(callback: (entries: unknown[]) => void) {
						notifyResize = () => callback([]);
					}
					observe() {}
					unobserve() {}
					disconnect() {}
				},
			);

			const movePointer = async (clientX: number, clientY: number) => {
				fireEvent(
					document.body,
					createPointerEvent("pointermove", {
						pointerId: 1,
						pointerType: "mouse",
						clientX,
						clientY,
					}),
				);
				await settle();
			};

			try {
				const onOpenChange = vi.fn();
				render(() => (
					<Component.Root
						defaultOpen
						closeDelay={0}
						placement="bottom"
						onOpenChange={onOpenChange}
					>
						<Component.Trigger data-testid="trigger">Trigger</Component.Trigger>
						<Component.Portal>
							<Component.Content data-testid="content">
								Content
							</Component.Content>
						</Component.Portal>
					</Component.Root>
				));
				await settle();

				screen.getByTestId("trigger").getBoundingClientRect = () =>
					new DOMRect(200, 200, 100, 20);
				const content = screen.getByTestId("content");
				content.getBoundingClientRect = () => new DOMRect(200, 220, 100, 100);

				await movePointer(250, 300);

				content.getBoundingClientRect = () => new DOMRect(200, 220, 300, 100);
				notifyResize?.();
				await settle();

				await movePointer(450, 300);
				expect(onOpenChange).not.toHaveBeenCalled();

				await movePointer(550, 300);
				expect(onOpenChange).toHaveBeenLastCalledWith(false);
			} finally {
				vi.unstubAllGlobals();
			}
		},
	);
});
