import { platform } from "@floating-ui/dom";
import { render, waitFor } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { type MockInstance, vi } from "vitest";
import { Popper } from ".";

// jsdom has no layout, so the anchor and the clipping area are stubbed. The
// real rendered width can only be checked in a browser.
const VIEWPORT = { x: 0, y: 0, width: 600, height: 400 };

let getClippingRect: MockInstance<typeof platform.getClippingRect>;
let getElementRects: MockInstance<typeof platform.getElementRects>;

function stubLayout(anchorWidth: number) {
	getElementRects.mockResolvedValue({
		reference: { x: 0, y: 0, width: anchorWidth, height: 20 },
		floating: { x: 0, y: 0, width: 5000, height: 20 },
	});
}

function TestPopper(props: { fitViewport?: boolean; sameWidth?: boolean }) {
	const [anchor, setAnchor] = createSignal<HTMLElement>();
	const [content, setContent] = createSignal<HTMLElement>();

	return (
		<Popper
			anchorRef={anchor}
			contentRef={content}
			fitViewport={props.fitViewport}
			sameWidth={props.sameWidth}
			overflowPadding={0}
		>
			<button type="button" ref={setAnchor}>
				Anchor
			</button>
			<Popper.Positioner data-testid="positioner">
				<div ref={setContent}>Content</div>
			</Popper.Positioner>
		</Popper>
	);
}

/** Renders a TestPopper and waits until it has been positioned. */
async function renderPositioner(props: {
	fitViewport?: boolean;
	sameWidth?: boolean;
}) {
	const { getByTestId } = render(() => <TestPopper {...props} />);
	const positioner = getByTestId("positioner");

	await waitFor(() => {
		expect(positioner.style.transform).not.toBe("");
	});

	return positioner;
}

describe("Popper fitViewport", () => {
	beforeEach(() => {
		getClippingRect = vi
			.spyOn(platform, "getClippingRect")
			.mockResolvedValue(VIEWPORT);
		getElementRects = vi.spyOn(platform, "getElementRects");
		stubLayout(200);
	});

	afterEach(() => {
		getClippingRect.mockRestore();
		getElementRects.mockRestore();
	});

	it("lets 'max-width' limit the content", async () => {
		const positioner = await renderPositioner({ fitViewport: true });

		expect(positioner.style.maxWidth).toBe("600px");
		expect(positioner.style.minWidth).toMatch(/^0(px)?$/);
		expect(positioner.style.width).toBe("max-content");
	});

	it("keeps the anchor width as the minimum with 'sameWidth'", async () => {
		const positioner = await renderPositioner({
			fitViewport: true,
			sameWidth: true,
		});

		expect(positioner.style.maxWidth).toBe("600px");
		expect(positioner.style.minWidth).toBe("200px");
		expect(positioner.style.width).toBe("max-content");
	});

	it("does not let a wide anchor push the content past the viewport", async () => {
		stubLayout(900);

		const positioner = await renderPositioner({
			fitViewport: true,
			sameWidth: true,
		});

		expect(positioner.style.maxWidth).toBe("600px");
		expect(positioner.style.minWidth).toBe("600px");
	});

	it("does not limit the content without 'fitViewport'", async () => {
		const positioner = await renderPositioner({ sameWidth: true });

		expect(positioner.style.maxWidth).toBe("");
		expect(positioner.style.minWidth).toBe("max-content");
		expect(positioner.style.width).toBe("200px");
	});
});
