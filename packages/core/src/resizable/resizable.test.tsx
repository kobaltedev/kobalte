import { captureReactivityDiagnostics } from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as Resizable from ".";

let originalResizeObserverDescriptor: PropertyDescriptor | undefined;

beforeAll(() => {
	originalResizeObserverDescriptor = Object.getOwnPropertyDescriptor(
		globalThis,
		"ResizeObserver",
	);
	Object.defineProperty(globalThis, "ResizeObserver", {
		configurable: true,
		enumerable: true,
		writable: true,
		value: class ResizeObserver {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	});
});

afterAll(() => {
	if (originalResizeObserverDescriptor) {
		Object.defineProperty(
			globalThis,
			"ResizeObserver",
			originalResizeObserverDescriptor,
		);
	} else {
		Reflect.deleteProperty(globalThis, "ResizeObserver");
	}
});

const ResizableExample = () => (
	<Resizable.Root data-testid="root">
		<Resizable.Panel data-testid="panel-1" initialSize={0.5}>
			Panel 1
		</Resizable.Panel>
		<Resizable.Handle data-testid="handle" />
		<Resizable.Panel data-testid="panel-2" initialSize={0.5}>
			Panel 2
		</Resizable.Panel>
	</Resizable.Root>
);

describe("Resizable", () => {
	it("resolves pixel initialSize against the root's measured size on mount", () => {
		const offsetWidth = vi
			.spyOn(HTMLElement.prototype, "offsetWidth", "get")
			.mockReturnValue(600);

		const { getByTestId } = render(() => (
			<Resizable.Root data-testid="root">
				<Resizable.Panel data-testid="panel-1" initialSize="200px">
					Panel 1
				</Resizable.Panel>
				<Resizable.Handle />
				<Resizable.Panel data-testid="panel-2">Panel 2</Resizable.Panel>
			</Resizable.Root>
		));
		flush();

		expect(getByTestId("panel-1").style.flexBasis).toBe("33.3333%");
		offsetWidth.mockRestore();
	});

	it("root has data-orientation='horizontal' by default", () => {
		const { getByTestId } = render(() => <ResizableExample />);
		expect(getByTestId("root")).toHaveAttribute(
			"data-orientation",
			"horizontal",
		);
	});

	it("root has data-orientation='vertical' when specified", () => {
		const { getByTestId } = render(() => (
			<Resizable.Root data-testid="root" orientation="vertical">
				<Resizable.Panel initialSize={0.5}>Panel 1</Resizable.Panel>
				<Resizable.Handle />
				<Resizable.Panel initialSize={0.5}>Panel 2</Resizable.Panel>
			</Resizable.Root>
		));
		expect(getByTestId("root")).toHaveAttribute("data-orientation", "vertical");
	});

	it("renders panels", () => {
		const { getByTestId } = render(() => <ResizableExample />);
		expect(getByTestId("panel-1")).toBeInTheDocument();
		expect(getByTestId("panel-2")).toBeInTheDocument();
	});

	it("renders panel content", () => {
		const { getByText } = render(() => <ResizableExample />);
		expect(getByText("Panel 1")).toBeInTheDocument();
		expect(getByText("Panel 2")).toBeInTheDocument();
	});

	it("handle has role='separator'", () => {
		const { getByRole } = render(() => <ResizableExample />);
		expect(getByRole("separator")).toBeInTheDocument();
	});

	it("handle has aria-orientation='horizontal' by default", () => {
		const { getByRole } = render(() => <ResizableExample />);
		expect(getByRole("separator")).toHaveAttribute(
			"aria-orientation",
			"horizontal",
		);
	});

	it("handle has aria-orientation='vertical' when root is vertical", () => {
		const { getByRole } = render(() => (
			<Resizable.Root orientation="vertical">
				<Resizable.Panel initialSize={0.5}>Panel 1</Resizable.Panel>
				<Resizable.Handle />
				<Resizable.Panel initialSize={0.5}>Panel 2</Resizable.Panel>
			</Resizable.Root>
		));
		expect(getByRole("separator")).toHaveAttribute(
			"aria-orientation",
			"vertical",
		);
	});

	it("panels have data-orientation matching root", () => {
		const { getByTestId } = render(() => <ResizableExample />);
		expect(getByTestId("panel-1")).toHaveAttribute(
			"data-orientation",
			"horizontal",
		);
	});

	it("accepts onSizesChange as a controlled prop", () => {
		const onSizesChange = vi.fn();
		const { getByTestId } = render(() => (
			<Resizable.Root
				data-testid="root"
				sizes={[0.5, 0.5]}
				onSizesChange={onSizesChange}
			>
				<Resizable.Panel>Panel 1</Resizable.Panel>
				<Resizable.Handle />
				<Resizable.Panel>Panel 2</Resizable.Panel>
			</Resizable.Root>
		));
		expect(getByTestId("root")).toBeInTheDocument();
	});

	it("lets onCollapse and onExpand update a signal", () => {
		const [collapsed, setCollapsed] = createSignal(false);
		const { getByRole } = render(() => (
			<Resizable.Root>
				<Resizable.Panel
					initialSize={0.5}
					minSize={0.2}
					collapsible
					collapsedSize={0}
					onCollapse={() => setCollapsed(true)}
					onExpand={() => setCollapsed(false)}
				>
					{(panel) => (
						<>
							<button type="button" onClick={() => panel.collapse()}>
								collapse
							</button>
							<button type="button" onClick={() => panel.expand()}>
								expand
							</button>
						</>
					)}
				</Resizable.Panel>
				<Resizable.Handle />
				<Resizable.Panel initialSize={0.5}>Panel 2</Resizable.Panel>
			</Resizable.Root>
		));

		fireEvent.click(getByRole("button", { name: "collapse" }));
		flush();
		expect(collapsed()).toBe(true);

		fireEvent.click(getByRole("button", { name: "expand" }));
		flush();
		expect(collapsed()).toBe(false);
	});
});

describe("Resizable strict reads", () => {
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<Resizable.Root {...extra}>
					<Resizable.Panel initialSize={0.5} {...extra}>
						Panel 1
					</Resizable.Panel>
					<Resizable.Handle {...extra} />
					<Resizable.Panel initialSize={0.5} {...extra}>
						Panel 2
					</Resizable.Panel>
				</Resizable.Root>
			));
			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(4);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});

describe("Resizable signal-driven props", () => {
	// The outer (vertical root) handle's bottom edge touches the inner
	// (horizontal root) handle's top edge, so the inner handle gets a start
	// intersection.
	function mockIntersectingHandles() {
		const rects: Record<string, Partial<DOMRect>> = {
			"outer-handle": { top: 99, bottom: 100, left: 0, right: 1000 },
			"inner-handle": { top: 100, bottom: 200, left: 500, right: 501 },
		};
		const original = HTMLElement.prototype.getBoundingClientRect;
		const spy = vi
			.spyOn(HTMLElement.prototype, "getBoundingClientRect")
			.mockImplementation(function (this: HTMLElement) {
				const rect = rects[this.dataset.testid ?? ""];
				if (!rect) return original.call(this);
				return {
					x: rect.left,
					y: rect.top,
					width: rect.right! - rect.left!,
					height: rect.bottom! - rect.top!,
					...rect,
					toJSON() {},
				} as DOMRect;
			});
		return () => spy.mockRestore();
	}

	it("follows a signal-driven startIntersection without reactivity diagnostics", () => {
		const restore = mockIntersectingHandles();
		const diagnostics = captureReactivityDiagnostics();

		try {
			const [intersection, setIntersection] = createSignal(true);

			const { container } = render(() => (
				<Resizable.Root orientation="vertical">
					<Resizable.Panel initialSize={0.5}>
						<Resizable.Root>
							<Resizable.Panel initialSize={0.5}>A</Resizable.Panel>
							<Resizable.Handle
								data-testid="inner-handle"
								startIntersection={intersection()}
							/>
							<Resizable.Panel initialSize={0.5}>B</Resizable.Panel>
						</Resizable.Root>
					</Resizable.Panel>
					<Resizable.Handle
						data-testid="outer-handle"
						startIntersection={intersection()}
					/>
					<Resizable.Panel initialSize={0.5}>C</Resizable.Panel>
				</Resizable.Root>
			));
			flush();

			const intersections = () =>
				container.querySelectorAll(
					"[data-kb-resizable-handle-start-intersection]",
				);

			expect(intersections()).toHaveLength(1);
			// The other handle registers the intersection from its own effect.
			expect(diagnostics.messages()).toEqual([]);

			setIntersection(false);
			flush();
			expect(intersections()).toHaveLength(0);

			setIntersection(true);
			flush();
			expect(intersections()).toHaveLength(1);

			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
			restore();
		}
	});

	it("applies a changed minSize and onResize after the panel mounted", () => {
		const offsetWidth = vi
			.spyOn(HTMLElement.prototype, "offsetWidth", "get")
			.mockReturnValue(1000);
		const diagnostics = captureReactivityDiagnostics();

		try {
			const first = vi.fn();
			const second = vi.fn();
			const [minSize, setMinSize] = createSignal(0.1);
			// A function passed to `createSignal` is a compute: wrap the handler.
			const [onResize, setOnResize] = createSignal<(size: number) => void>(
				() => first,
			);

			const { getByTestId, getByRole } = render(() => (
				<Resizable.Root>
					<Resizable.Panel
						data-testid="panel-1"
						initialSize={0.5}
						minSize={minSize()}
						onResize={onResize()}
					>
						{(panel) => (
							<button type="button" onClick={() => panel.resize(0.2)}>
								resize
							</button>
						)}
					</Resizable.Panel>
					<Resizable.Handle />
					<Resizable.Panel initialSize={0.5}>Panel 2</Resizable.Panel>
				</Resizable.Root>
			));
			flush();

			setMinSize(0.4);
			setOnResize(() => second);
			flush();

			fireEvent.click(getByRole("button", { name: "resize" }));
			flush();

			expect(getByTestId("panel-1").style.flexBasis).toBe("40%");
			expect(second).toHaveBeenLastCalledWith(0.4);
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
			offsetWidth.mockRestore();
		}
	});

	it("applies a changed altKey to the next drag", () => {
		const offsetWidth = vi
			.spyOn(HTMLElement.prototype, "offsetWidth", "get")
			.mockReturnValue(1000);
		const pointerCapture = HTMLElement.prototype.setPointerCapture;
		HTMLElement.prototype.setPointerCapture = () => {};
		const diagnostics = captureReactivityDiagnostics();

		try {
			const [altKey, setAltKey] = createSignal<boolean | "only">(false);

			const { getByTestId } = render(() => (
				<Resizable.Root>
					<Resizable.Panel data-testid="panel-1" initialSize={0.25}>
						Panel 1
					</Resizable.Panel>
					<Resizable.Handle />
					<Resizable.Panel data-testid="panel-2" initialSize={0.5}>
						Panel 2
					</Resizable.Panel>
					<Resizable.Handle data-testid="handle" altKey={altKey()} />
					<Resizable.Panel data-testid="panel-3" initialSize={0.25}>
						Panel 3
					</Resizable.Panel>
				</Resizable.Root>
			));
			flush();

			// "only" turns every drag of this handle into a symmetric resize of
			// the middle panel, which also moves panel 1 on the far side.
			setAltKey("only");
			flush();

			const handle = getByTestId("handle");
			fireEvent.pointerDown(handle, { clientX: 0, clientY: 0 });
			flush();
			// Switching into alt mode restarts the drag from the current pointer
			// position, so the resize is measured from the second move.
			fireEvent.pointerMove(window, { clientX: 50, clientY: 0 });
			fireEvent.pointerMove(window, { clientX: 150, clientY: 0 });
			fireEvent.pointerUp(window);
			flush();

			// A plain drag would leave panel 1 at 25%.
			expect(getByTestId("panel-1").style.flexBasis).toBe("15%");
			expect(getByTestId("panel-2").style.flexBasis).toBe("70%");
			expect(getByTestId("panel-3").style.flexBasis).toBe("15%");
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
			HTMLElement.prototype.setPointerCapture = pointerCapture;
			offsetWidth.mockRestore();
		}
	});

	describe.each([
		["ltr", 1],
		["rtl", -1],
	] as const)("in %s", (dir, sign) => {
		const pointerCapture = HTMLElement.prototype.setPointerCapture;

		beforeEach(() => {
			vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(
				1000,
			);
			HTMLElement.prototype.setPointerCapture = () => {};
		});

		afterEach(() => {
			vi.restoreAllMocks();
			HTMLElement.prototype.setPointerCapture = pointerCapture;
		});

		function renderExample(
			orientation: "horizontal" | "vertical" = "horizontal",
		) {
			const { getByTestId } = render(() => (
				<div dir={dir}>
					<Resizable.Root orientation={orientation}>
						<Resizable.Panel data-testid="panel-1" initialSize={0.5} />
						<Resizable.Handle data-testid="handle" />
						<Resizable.Panel initialSize={0.5} minSize={0.2} />
					</Resizable.Root>
				</div>
			));
			flush();

			return {
				handle: getByTestId("handle"),
				firstSize: () => getByTestId("panel-1").style.flexBasis,
			};
		}

		it("moves the handle with the pointer", () => {
			const { handle, firstSize } = renderExample();

			fireEvent.mouseEnter(handle);
			flush();
			fireEvent.pointerDown(handle, { clientX: 500, clientY: 0 });
			flush();
			fireEvent.pointerMove(window, { clientX: 500, clientY: 0 });
			fireEvent.pointerMove(window, { clientX: 500 + sign * 100, clientY: 0 });
			flush();
			expect(firstSize()).toBe("60%");

			// Past the minimum size of the other panel, the cursor points back.
			fireEvent.pointerMove(window, { clientX: 500 + sign * 400, clientY: 0 });
			flush();
			expect(firstSize()).toBe("80%");
			expect(document.head.textContent).toContain(
				dir === "ltr" ? "cursor: w-resize" : "cursor: e-resize",
			);

			fireEvent.pointerUp(window);
			fireEvent.mouseLeave(handle);
			flush();
		});

		it("moves the handle with the arrow keys", () => {
			const { handle, firstSize } = renderExample();
			const press = (key: string, shiftKey = false) => {
				fireEvent.keyDown(handle, { key, shiftKey });
				flush();
				return firstSize();
			};
			const [toStart, toEnd] =
				dir === "ltr"
					? ["ArrowLeft", "ArrowRight"]
					: ["ArrowRight", "ArrowLeft"];

			expect(press(toEnd)).toBe("60%");
			expect(press(toStart)).toBe("50%");
			expect(press(toEnd, true)).toBe("80%");
			expect(press("Home")).toBe("0%");
			expect(press("End")).toBe("80%");
		});

		it("keeps the vertical arrow keys", () => {
			const { handle, firstSize } = renderExample("vertical");

			fireEvent.keyDown(handle, { key: "ArrowDown" });
			flush();

			expect(firstSize()).toBe("60%");
		});
	});
});
