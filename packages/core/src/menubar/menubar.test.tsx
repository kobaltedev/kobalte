import {
	captureReactivityDiagnostics,
	createPointerEvent,
	installPointerEvent,
} from "@kobalte/tests";
import { fireEvent, render, within } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { I18nProvider } from "../i18n/index.tsx";
import * as Menubar from ".";

const commonUI = () => (
	<>
		<Menubar.Root>
			<Menubar.Menu value="test-1-menu">
				<Menubar.Trigger>Test 1</Menubar.Trigger>

				<Menubar.Portal>
					<Menubar.Content>
						<Menubar.Item>Item 1</Menubar.Item>

						<Menubar.Item>Item 2</Menubar.Item>

						<Menubar.Sub>
							<Menubar.SubTrigger>{"Sub 3 >"}</Menubar.SubTrigger>
							<Menubar.Portal>
								<Menubar.SubContent>
									<Menubar.Item>Item 4</Menubar.Item>

									<Menubar.Item>Item 5</Menubar.Item>
								</Menubar.SubContent>
							</Menubar.Portal>
						</Menubar.Sub>
					</Menubar.Content>
				</Menubar.Portal>
			</Menubar.Menu>

			<Menubar.Menu value="test-2-menu">
				<Menubar.Trigger>Test 2</Menubar.Trigger>

				<Menubar.Portal>
					<Menubar.Content>
						<Menubar.Item>Item A</Menubar.Item>

						<Menubar.Item>Item B</Menubar.Item>

						<Menubar.Sub>
							<Menubar.SubTrigger>{"Sub C >"}</Menubar.SubTrigger>
							<Menubar.Portal>
								<Menubar.SubContent>
									<Menubar.Item>Item D</Menubar.Item>

									<Menubar.Item>Item E</Menubar.Item>
								</Menubar.SubContent>
							</Menubar.Portal>
						</Menubar.Sub>
					</Menubar.Content>
				</Menubar.Portal>
			</Menubar.Menu>

			<Menubar.Menu value="test-3-menu">
				<Menubar.Trigger>Test 3</Menubar.Trigger>

				<Menubar.Portal>
					<Menubar.Content>
						<Menubar.Item>Item Z</Menubar.Item>

						<Menubar.Item>Item Y</Menubar.Item>

						<Menubar.Sub>
							<Menubar.SubTrigger>{"Sub X >"}</Menubar.SubTrigger>
							<Menubar.Portal>
								<Menubar.SubContent>
									<Menubar.Item>Item W</Menubar.Item>

									<Menubar.Item>Item V</Menubar.Item>
								</Menubar.SubContent>
							</Menubar.Portal>
						</Menubar.Sub>
					</Menubar.Content>
				</Menubar.Portal>
			</Menubar.Menu>
		</Menubar.Root>

		<span>External</span>
	</>
);

/**
 * Menu content is mounted/unmounted through `createPresence`, and item
 * autofocus is deferred via `setTimeout(fn, 0)` until the content has
 * settled. Solid's signal writes are batched to a microtask, so we must
 * flush once (`await Promise.resolve()`) to let pending mounts/unmounts
 * apply *before* running timers - otherwise a `setTimeout` registered by a
 * mount that hasn't happened yet would be missed - then flush again after
 * `vi.runAllTimers()` so the effects triggered by those timers apply too.
 */
async function flush() {
	await Promise.resolve();
	vi.runAllTimers();
	await Promise.resolve();
}

/**
 * Simulates a real mouse click: jsdom doesn't synthesize a "click" event
 * from a `PointerEvent` sequence, and menu trigger/item open logic is a mix
 * of "pointerdown"/"pointerup" (e.g. `Menu.Trigger`) and native "click"
 * (e.g. `Menu.SubTrigger`), just like in a real browser.
 */
async function pointerClick(element: Element) {
	fireEvent(
		element,
		createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
	);
	await Promise.resolve();

	fireEvent(
		element,
		createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
	);
	await Promise.resolve();

	fireEvent.click(element);
	await flush();
}

/**
 * Simulates moving the mouse over a trigger and clicking it: the browser fires
 * "mouseover" before "pointerdown", and focuses the trigger after it unless the
 * "pointerdown" was prevented.
 */
async function hoverAndClick(element: HTMLElement) {
	fireEvent.mouseOver(element);
	await flush();

	const shouldFocus = fireEvent(
		element,
		createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
	);
	await Promise.resolve();

	if (shouldFocus) element.focus();
	await Promise.resolve();

	fireEvent(
		element,
		createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
	);
	fireEvent.click(element);
	await flush();
}

describe("Menubar", () => {
	installPointerEvent();

	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	it("renders correctly", async () => {
		const { getByText } = render(commonUI);

		expect(getByText("Test 1")).toBeVisible();
		expect(getByText("Test 2")).toBeVisible();
		expect(getByText("Test 3")).toBeVisible();

		await pointerClick(getByText("Test 1"));

		expect(getByText("Test 1")).toHaveAttribute("data-highlighted");

		expect(within(document.body).getByText("Item 1")).toBeVisible();
		expect(within(document.body).getByText("Item 2")).toBeVisible();
		expect(
			within(document.body).getByText("Sub 3", { exact: false }),
		).toBeVisible();

		await pointerClick(getByText("Test 2"));

		expect(getByText("Test 1")).not.toHaveAttribute("data-highlighted");
		expect(getByText("Test 2")).toHaveAttribute("data-highlighted");

		expect(within(document.body).queryByText("Item 1")).not.toBeInTheDocument();
		expect(within(document.body).queryByText("Item 2")).not.toBeInTheDocument();
		expect(
			within(document.body).queryByText("Sub 3", { exact: false }),
		).not.toBeInTheDocument();

		expect(within(document.body).getByText("Item A")).toBeVisible();
		expect(within(document.body).getByText("Item B")).toBeVisible();
		expect(
			within(document.body).getByText("Sub C", { exact: false }),
		).toBeVisible();

		await pointerClick(
			within(document.body).getByText("Sub C", { exact: false }),
		);

		expect(within(document.body).getByText("Item D")).toBeVisible();
		expect(within(document.body).getByText("Item E")).toBeVisible();

		await pointerClick(getByText("External"));

		expect(getByText("Test 2")).not.toHaveAttribute("data-highlighted");

		expect(within(document.body).queryByText("Item A")).not.toBeInTheDocument();
		expect(within(document.body).queryByText("Item B")).not.toBeInTheDocument();
		expect(
			within(document.body).queryByText("Sub C", { exact: false }),
		).not.toBeInTheDocument();
	});

	it("handles keyboard navigation correctly", async () => {
		const { getByText } = render(commonUI);

		expect(getByText("Test 1")).toHaveAttribute("tabindex", "0");
		expect(getByText("Test 2")).toHaveAttribute("tabindex", "-1");
		expect(getByText("Test 3")).toHaveAttribute("tabindex", "-1");

		expect(getByText("Test 1")).not.toHaveAttribute("data-highlighted");

		fireEvent.focus(getByText("Test 1"));
		await flush();

		expect(within(document.body).queryByText("Item 1")).not.toBeInTheDocument();

		expect(getByText("Test 1")).toHaveAttribute("data-highlighted");

		fireEvent.keyDown(getByText("Test 1"), {
			key: "ArrowRight",
			code: "ArrowRight",
		});
		await flush();

		expect(within(document.body).queryByText("Item A")).not.toBeInTheDocument();

		expect(getByText("Test 1")).not.toHaveAttribute("data-highlighted");
		expect(getByText("Test 2")).toHaveAttribute("data-highlighted");

		expect(getByText("Test 1")).toHaveAttribute("tabindex", "-1");
		expect(getByText("Test 2")).toHaveAttribute("tabindex", "0");

		expect(getByText("Test 2")).toHaveFocus();

		fireEvent.keyDown(getByText("Test 2"), {
			key: "ArrowRight",
			code: "ArrowRight",
		});
		await flush();

		expect(within(document.body).queryByText("Item Z")).not.toBeInTheDocument();

		expect(getByText("Test 2")).not.toHaveAttribute("data-highlighted");
		expect(getByText("Test 3")).toHaveAttribute("data-highlighted");

		expect(getByText("Test 2")).toHaveAttribute("tabindex", "-1");
		expect(getByText("Test 3")).toHaveAttribute("tabindex", "0");

		expect(getByText("Test 3")).toHaveFocus();

		fireEvent.keyDown(getByText("Test 3"), {
			key: "ArrowRight",
			code: "ArrowRight",
		});
		await flush();

		expect(getByText("Test 1")).toHaveFocus();

		fireEvent.keyDown(getByText("Test 1"), {
			key: "ArrowDown",
			code: "ArrowDown",
		});
		await flush();

		expect(within(document.body).getByText("Item 1")).toBeVisible();

		fireEvent.keyDown(document.activeElement as Element, {
			key: "ArrowRight",
			code: "ArrowRight",
		});
		await flush();

		// Navigating to the next menu while focus is already inside an open
		// menu's item list (as opposed to switching via the top-level trigger
		// itself) enters the new menu's item list directly, focusing its first
		// item, instead of merely opening the menu with focus left on its
		// trigger.
		expect(within(document.body).getByText("Item A")).toHaveFocus();

		fireEvent.keyDown(document.activeElement as Element, {
			key: "ArrowDown",
			code: "ArrowDown",
		});
		await flush();
		fireEvent.keyDown(document.activeElement as Element, {
			key: "ArrowDown",
			code: "ArrowDown",
		});
		await flush();

		expect(
			within(document.body).getByText("Sub C", { exact: false }),
		).toHaveFocus();

		fireEvent.keyDown(document.activeElement as Element, {
			key: "ArrowRight",
			code: "ArrowRight",
		});
		await flush();

		expect(within(document.body).getByText("Item D")).toHaveFocus();

		fireEvent.keyDown(document.activeElement as Element, {
			key: "ArrowLeft",
			code: "ArrowLeft",
		});
		await flush();

		expect(
			within(document.body).getByText("Sub C", { exact: false }),
		).toHaveFocus();

		fireEvent.keyDown(document.activeElement as Element, {
			key: "ArrowRight",
			code: "ArrowRight",
		});
		await flush();
		fireEvent.keyDown(document.activeElement as Element, {
			key: "ArrowRight",
			code: "ArrowRight",
		});
		await flush();

		expect(within(document.body).getByText("Item Z")).toBeVisible();
	});

	it("handles hover correctly", async () => {
		const { getByText } = render(commonUI);

		fireEvent.mouseEnter(getByText("Test 2"));
		await flush();

		expect(getByText("Test 1")).toHaveAttribute("tabindex", "0");

		expect(within(document.body).queryByText("Item A")).not.toBeInTheDocument();

		await pointerClick(getByText("Test 1"));

		expect(within(document.body).getByText("Item 1")).toBeVisible();

		await pointerClick(getByText("Test 2"));

		expect(within(document.body).queryByText("Item 1")).not.toBeInTheDocument();
		expect(within(document.body).getByText("Item A")).toBeVisible();
	});

	it("keeps a menu opened by hover open on the first click", async () => {
		const { getByText } = render(commonUI);

		await hoverAndClick(getByText("Test 1"));
		expect(getByText("Test 1")).toHaveAttribute("aria-expanded", "true");

		await hoverAndClick(getByText("Test 2"));
		expect(getByText("Test 1")).toHaveAttribute("aria-expanded", "false");
		expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "true");
		expect(within(document.body).getByText("Item A")).toHaveFocus();

		await hoverAndClick(getByText("Test 2"));
		expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "false");
	});

	it("closes a hover-opened menu on the first click after the pointer leaves the trigger", async () => {
		const { getByText } = render(commonUI);

		await hoverAndClick(getByText("Test 1"));
		fireEvent.mouseOver(getByText("Test 2"));
		await flush();
		expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "true");

		fireEvent.mouseLeave(getByText("Test 2"));
		await flush();

		await hoverAndClick(getByText("Test 2"));
		expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "false");
	});

	it("opens another menu on the first click after an item is selected", async () => {
		const { getByText } = render(commonUI);

		await hoverAndClick(getByText("Test 1"));
		await pointerClick(within(document.body).getByText("Item 1"));
		expect(getByText("Test 1")).toHaveAttribute("aria-expanded", "false");

		await hoverAndClick(getByText("Test 2"));
		expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "true");
	});

	it("does not open another menu on hover after an item is selected", async () => {
		const { getByText } = render(commonUI);

		await hoverAndClick(getByText("Test 1"));
		await pointerClick(within(document.body).getByText("Item 1"));

		fireEvent.mouseOver(getByText("Test 2"));
		await flush();
		expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "false");
	});

	it("returns focus to the trigger after an item is selected with the keyboard", async () => {
		const { getByText } = render(commonUI);

		getByText("Test 1").focus();
		fireEvent.keyDown(getByText("Test 1"), { key: "Enter" });
		await flush();
		expect(document.activeElement).toHaveTextContent("Item 1");

		fireEvent.keyDown(document.activeElement as Element, { key: "Enter" });
		await flush();
		expect(getByText("Test 1")).toHaveAttribute("aria-expanded", "false");
		expect(getByText("Test 1")).toHaveFocus();

		fireEvent.keyDown(getByText("Test 1"), { key: "ArrowRight" });
		await flush();
		expect(getByText("Test 2")).toHaveFocus();
		expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "false");
	});

	it("leaves focus where onSelect moved it", async () => {
		const { getByText, getByTestId } = render(() => (
			<>
				<Menubar.Root>
					<Menubar.Menu>
						<Menubar.Trigger>File</Menubar.Trigger>
						<Menubar.Portal>
							<Menubar.Content>
								<Menubar.Item onSelect={() => getByTestId("input").focus()}>
									Rename
								</Menubar.Item>
							</Menubar.Content>
						</Menubar.Portal>
					</Menubar.Menu>
				</Menubar.Root>
				<input data-testid="input" />
			</>
		));

		await hoverAndClick(getByText("File"));
		await pointerClick(within(document.body).getByText("Rename"));
		expect(getByText("File")).toHaveAttribute("aria-expanded", "false");
		expect(getByTestId("input")).toHaveFocus();
	});

	it("closes a menu opened by click or keyboard on the next click", async () => {
		const { getByText } = render(commonUI);

		await hoverAndClick(getByText("Test 1"));
		await hoverAndClick(getByText("Test 1"));
		expect(getByText("Test 1")).toHaveAttribute("aria-expanded", "false");

		// Opened by hover, closed with Escape, then opened again by keyboard.
		await hoverAndClick(getByText("Test 1"));
		fireEvent.mouseOver(getByText("Test 2"));
		await flush();
		expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "true");

		fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
		await flush();
		expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "false");

		fireEvent.keyDown(getByText("Test 2"), { key: "Enter" });
		await flush();
		expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "true");

		await hoverAndClick(getByText("Test 2"));
		expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "false");
	});

	it("does not close when interacting inside a top-layer element", async () => {
		const onValueChange = vi.fn();

		const { getByText } = render(() => (
			<>
				<Menubar.Root onValueChange={onValueChange}>
					<Menubar.Menu value="test-1-menu">
						<Menubar.Trigger>Test 1</Menubar.Trigger>

						<Menubar.Portal>
							<Menubar.Content>
								<Menubar.Item>Item 1</Menubar.Item>
							</Menubar.Content>
						</Menubar.Portal>
					</Menubar.Menu>
				</Menubar.Root>

				<div data-kb-top-layer>
					<button type="button">Top layer</button>
				</div>

				<button type="button">External</button>
			</>
		));

		await pointerClick(getByText("Test 1"));

		expect(within(document.body).getByText("Item 1")).toBeVisible();

		onValueChange.mockClear();

		await pointerClick(getByText("Top layer"));

		expect(onValueChange).not.toHaveBeenCalled();
		expect(within(document.body).getByText("Item 1")).toBeVisible();

		await pointerClick(getByText("External"));

		expect(onValueChange).toHaveBeenCalledWith(undefined);
		expect(within(document.body).queryByText("Item 1")).not.toBeInTheDocument();
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			render(() => (
				<Menubar.Root defaultValue="file" autoFocusMenu {...extra}>
					<Menubar.Menu value="file" {...extra}>
						<Menubar.Trigger {...extra}>File</Menubar.Trigger>
						<Menubar.Portal {...extra}>
							<Menubar.Content {...extra}>
								<Menubar.Group {...extra}>
									<Menubar.GroupLabel {...extra}>Group</Menubar.GroupLabel>
									<Menubar.Item {...extra}>
										<Menubar.ItemLabel {...extra}>Item</Menubar.ItemLabel>
										<Menubar.ItemDescription {...extra}>
											Description
										</Menubar.ItemDescription>
									</Menubar.Item>
								</Menubar.Group>
								<Menubar.Separator {...extra} />
								<Menubar.CheckboxItem defaultChecked {...extra}>
									<Menubar.ItemIndicator {...extra} />
									Checkbox
								</Menubar.CheckboxItem>
								<Menubar.RadioGroup defaultValue="a" {...extra}>
									<Menubar.RadioItem value="a" {...extra}>
										<Menubar.ItemIndicator {...extra} />A
									</Menubar.RadioItem>
								</Menubar.RadioGroup>
								<Menubar.Sub open {...extra}>
									<Menubar.SubTrigger {...extra}>More</Menubar.SubTrigger>
									<Menubar.Portal {...extra}>
										<Menubar.SubContent {...extra}>
											<Menubar.Item {...extra}>Sub item</Menubar.Item>
										</Menubar.SubContent>
									</Menubar.Portal>
								</Menubar.Sub>
							</Menubar.Content>
						</Menubar.Portal>
					</Menubar.Menu>
					<Menubar.Menu value="edit" {...extra}>
						<Menubar.Trigger {...extra}>Edit</Menubar.Trigger>
					</Menubar.Menu>
				</Menubar.Root>
			));

			await flush();

			expect(document.body.querySelectorAll("[data-extra]")).toHaveLength(18);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	describe("reactivity", () => {
		it("opens and switches menus without relaying the open state through effects", async () => {
			const { getByText } = render(commonUI);
			await flush();

			const diagnostics = captureReactivityDiagnostics();

			try {
				await pointerClick(getByText("Test 1"));

				expect(getByText("Test 1")).toHaveAttribute("aria-expanded", "true");
				expect(diagnostics.messages()).toEqual([]);

				await pointerClick(getByText("Test 2"));

				expect(getByText("Test 1")).toHaveAttribute("aria-expanded", "false");
				expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "true");
				expect(diagnostics.messages()).toEqual([]);

				fireEvent.keyDown(getByText("Test 2"), { key: "ArrowRight" });
				await flush();

				expect(getByText("Test 2")).toHaveAttribute("aria-expanded", "false");
				expect(getByText("Test 3")).toHaveAttribute("aria-expanded", "true");
				expect(diagnostics.messages()).toEqual([]);
			} finally {
				diagnostics.stop();
			}
		});

		it("reports menubar-driven open changes once through onOpenChange", async () => {
			const onOpenChange1 = vi.fn();
			const onOpenChange2 = vi.fn();

			const { getByText } = render(() => (
				<Menubar.Root>
					<Menubar.Menu value="one" onOpenChange={onOpenChange1}>
						<Menubar.Trigger>One</Menubar.Trigger>
						<Menubar.Portal>
							<Menubar.Content>
								<Menubar.Item>Item 1</Menubar.Item>
							</Menubar.Content>
						</Menubar.Portal>
					</Menubar.Menu>
					<Menubar.Menu value="two" onOpenChange={onOpenChange2}>
						<Menubar.Trigger>Two</Menubar.Trigger>
						<Menubar.Portal>
							<Menubar.Content>
								<Menubar.Item>Item 2</Menubar.Item>
							</Menubar.Content>
						</Menubar.Portal>
					</Menubar.Menu>
				</Menubar.Root>
			));
			await flush();

			await pointerClick(getByText("One"));

			expect(onOpenChange1.mock.calls).toEqual([[true]]);
			expect(onOpenChange2).not.toHaveBeenCalled();

			// Hovering another trigger while a menu is open switches menus.
			fireEvent.mouseOver(getByText("Two"));
			await flush();

			expect(onOpenChange1.mock.calls).toEqual([[true], [false]]);
			expect(onOpenChange2.mock.calls).toEqual([[true]]);
			expect(within(document.body).getByText("Item 2")).toBeVisible();
		});

		// Menu "one" is controlled. Its content ignores outside focus and
		// interaction, so only the menubar can close it.
		const controlledUI = (
			open: () => boolean,
			onOpenChange: (open: boolean) => void,
		) => (
			<Menubar.Root>
				<Menubar.Menu value="one" open={open()} onOpenChange={onOpenChange}>
					<Menubar.Trigger>One</Menubar.Trigger>
					<Menubar.Portal>
						<Menubar.Content
							onFocusOutside={(e) => e.preventDefault()}
							onInteractOutside={(e) => e.preventDefault()}
						>
							<Menubar.Item>Item 1</Menubar.Item>
						</Menubar.Content>
					</Menubar.Portal>
				</Menubar.Menu>
				<Menubar.Menu value="two">
					<Menubar.Trigger>Two</Menubar.Trigger>
					<Menubar.Portal>
						<Menubar.Content>
							<Menubar.Item>Item 2</Menubar.Item>
						</Menubar.Content>
					</Menubar.Portal>
				</Menubar.Menu>
			</Menubar.Root>
		);

		it("keeps a menu with a controlled open of true at mount open", async () => {
			const [open, setOpen] = createSignal(true);
			const calls: boolean[] = [];

			const { getByText } = render(() =>
				controlledUI(open, (isOpen) => {
					calls.push(isOpen);
					setOpen(isOpen);
				}),
			);
			await flush();

			expect(calls).toEqual([]);
			expect(open()).toBe(true);
			expect(getByText("One")).toHaveAttribute("aria-expanded", "true");
		});

		it("reports a controlled-open menu closed when the menubar moves to another menu", async () => {
			const [open, setOpen] = createSignal(false);
			const calls: boolean[] = [];

			const { getByText } = render(() =>
				controlledUI(open, (isOpen) => {
					calls.push(isOpen);
					setOpen(isOpen);
				}),
			);
			await flush();

			setOpen(true);
			await flush();

			expect(getByText("One")).toHaveAttribute("aria-expanded", "true");
			expect(calls).toEqual([]);

			fireEvent.keyDown(getByText("One"), { key: "ArrowRight" });
			await flush();

			expect(calls).toEqual([false]);
			expect(open()).toBe(false);
			expect(getByText("One")).toHaveAttribute("aria-expanded", "false");
		});

		it("keeps a controlled menu closed after an item is selected", async () => {
			const [open, setOpen] = createSignal(false);
			const calls: boolean[] = [];

			const { getByText } = render(() =>
				controlledUI(open, (isOpen) => {
					calls.push(isOpen);
					setOpen(isOpen);
				}),
			);
			await flush();

			await pointerClick(getByText("One"));
			expect(calls).toEqual([true]);
			expect(open()).toBe(true);

			await pointerClick(within(document.body).getByText("Item 1"));
			await flush();
			await flush();

			expect(calls).toEqual([true, false]);
			expect(open()).toBe(false);
			expect(getByText("One")).toHaveAttribute("aria-expanded", "false");
		});

		it("reports opening a controlled menu once when the parent declines it", async () => {
			const calls: boolean[] = [];

			const { getByText } = render(() =>
				controlledUI(
					() => false,
					(isOpen) => calls.push(isOpen),
				),
			);
			await flush();

			await pointerClick(getByText("One"));
			await flush();

			expect(calls).toEqual([true]);
			expect(getByText("One")).toHaveAttribute("aria-expanded", "false");
		});

		it("reports a controlled menu closed when the menubar moves on after an earlier Escape", async () => {
			const [open, setOpen] = createSignal(false);
			const calls: boolean[] = [];

			const { getByText } = render(() =>
				controlledUI(open, (isOpen) => {
					calls.push(isOpen);
					setOpen(isOpen);
				}),
			);
			await flush();

			setOpen(true);
			await flush();

			fireEvent.keyDown(within(document.body).getByRole("menu"), {
				key: "Escape",
			});
			await flush();

			expect(calls).toEqual([false]);
			expect(open()).toBe(false);

			setOpen(true);
			await flush();

			expect(getByText("One")).toHaveAttribute("aria-expanded", "true");

			fireEvent.keyDown(getByText("One"), { key: "ArrowRight" });
			await flush();

			expect(calls).toEqual([false, false]);
			expect(open()).toBe(false);
			expect(getByText("One")).toHaveAttribute("aria-expanded", "false");
		});

		it("keeps an uncontrolled menu closed when the menubar value is pinned", async () => {
			const onOpenChange = vi.fn();
			const onValueChange = vi.fn();

			const { getByText } = render(() => (
				<Menubar.Root value={null} onValueChange={onValueChange}>
					<Menubar.Menu value="one" onOpenChange={onOpenChange}>
						<Menubar.Trigger>One</Menubar.Trigger>
						<Menubar.Portal>
							<Menubar.Content>
								<Menubar.Item>Item 1</Menubar.Item>
							</Menubar.Content>
						</Menubar.Portal>
					</Menubar.Menu>
				</Menubar.Root>
			));
			await flush();

			await pointerClick(getByText("One"));
			await flush();

			expect(onValueChange.mock.calls).toEqual([["one"]]);
			expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
			expect(getByText("One")).toHaveAttribute("aria-expanded", "false");
			expect(within(document.body).queryByRole("menu")).toBeNull();
		});

		// Guards the open state staying writable by user interaction: the menubar
		// is not expanded (autoFocusMenu off), so only the key press opens it.
		it("opens a focused trigger's menu with ArrowUp while the menubar is not expanded", async () => {
			const { getByText } = render(commonUI);
			await flush();

			fireEvent.focus(getByText("Test 1"));
			await flush();

			expect(getByText("Test 1")).toHaveAttribute("aria-expanded", "false");

			fireEvent.keyDown(getByText("Test 1"), { key: "ArrowUp" });
			await flush();

			expect(getByText("Test 1")).toHaveAttribute("aria-expanded", "true");
			expect(within(document.body).getByText("Item 1")).toBeVisible();
		});
	});
	describe("navigation with disabled triggers", () => {
		const renderMenubar = (
			options: { loop?: boolean; locale?: string } = {},
		) => {
			const [disableMiddle, setDisableMiddle] = createSignal(true);
			const [disableAll, setDisableAll] = createSignal(false);
			const [disableLast, setDisableLast] = createSignal(false);
			const onValueChange = vi.fn();

			return {
				...render(() => (
					<I18nProvider locale={options.locale ?? "en"}>
						<Menubar.Root
							focusOnAlt
							loop={options.loop}
							onValueChange={onValueChange}
						>
							<Menubar.Menu value="first">
								<Menubar.Trigger disabled={disableAll()}>First</Menubar.Trigger>
								<Menubar.Content>
									<Menubar.Item>First item</Menubar.Item>
								</Menubar.Content>
							</Menubar.Menu>
							<Menubar.Menu value="middle">
								<Menubar.Trigger as="a" href="#" disabled={disableMiddle()}>
									Middle
								</Menubar.Trigger>
								<Menubar.Content>
									<Menubar.Item>Middle item</Menubar.Item>
								</Menubar.Content>
							</Menubar.Menu>
							<Menubar.Menu value="last">
								<Menubar.Trigger disabled={disableAll() || disableLast()}>
									Last
								</Menubar.Trigger>
								<Menubar.Content>
									<Menubar.Item>Last item</Menubar.Item>
								</Menubar.Content>
							</Menubar.Menu>
						</Menubar.Root>
					</I18nProvider>
				)),
				onValueChange,
				setDisableMiddle,
				setDisableAll,
				setDisableLast,
			};
		};

		it.each([
			{ locale: "en", next: "ArrowRight", previous: "ArrowLeft" },
			{ locale: "ar", next: "ArrowLeft", previous: "ArrowRight" },
		])(
			"skips a disabled trigger in both directions in $locale",
			async ({ locale, next, previous }) => {
				const { getByText } = renderMenubar({ locale });
				await pointerClick(getByText("First"));

				fireEvent.keyDown(getByText("First item"), { key: next });
				await flush();
				expect(getByText("Middle")).toHaveAttribute("aria-expanded", "false");
				expect(getByText("Last item")).toBeVisible();

				fireEvent.keyDown(getByText("Last item"), { key: previous });
				await flush();
				expect(getByText("Middle")).toHaveAttribute("aria-expanded", "false");
				expect(getByText("First item")).toBeVisible();
			},
		);

		it.each([true, false])(
			"respects loop=%s at a disabled end trigger",
			async (loop) => {
				const { getByText, setDisableMiddle, setDisableLast } = renderMenubar({
					loop,
				});
				setDisableMiddle(false);
				setDisableLast(true);
				await flush();
				await pointerClick(getByText("Middle"));

				fireEvent.keyDown(getByText("Middle item"), { key: "ArrowRight" });
				await flush();
				expect(getByText("Last")).toHaveAttribute("aria-expanded", "false");
				expect(getByText(loop ? "First" : "Middle")).toHaveAttribute(
					"data-highlighted",
				);
			},
		);

		it("uses the current disabled state when moving between triggers", async () => {
			const { getByText, setDisableMiddle } = renderMenubar();
			fireEvent.focus(getByText("First"));
			await flush();
			setDisableMiddle(false);
			await flush();

			fireEvent.keyDown(getByText("First"), { key: "ArrowRight" });
			await flush();
			expect(getByText("Middle")).toHaveFocus();

			fireEvent.keyDown(getByText("Middle"), { key: "ArrowLeft" });
			await flush();
			expect(getByText("First")).toHaveFocus();

			setDisableMiddle(true);
			await flush();
			fireEvent.keyDown(getByText("First"), { key: "ArrowRight" });
			await flush();
			expect(getByText("Last")).toHaveFocus();
		});

		it("does not select a trigger with Alt when all triggers are disabled", async () => {
			const { getByText, onValueChange, setDisableAll } = renderMenubar();
			setDisableAll(true);
			await flush();

			fireEvent.keyDown(getByText("First"), { key: "Alt" });
			await flush();
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it.each(["ArrowRight", "ArrowLeft"])(
			"keeps the menu open on %s when there is no other menu to move to",
			async (key) => {
				const { getByText, setDisableLast } = renderMenubar();
				setDisableLast(true);
				await flush();
				await pointerClick(getByText("First"));
				const item = getByText("First item");
				item.focus();

				fireEvent.keyDown(item, { key });
				await flush();
				expect(getByText("First item")).toBeVisible();
				expect(getByText("First")).toHaveAttribute("aria-expanded", "true");
				expect(document.body).not.toHaveFocus();
			},
		);
	});

	describe("navigation after a menu value changes", () => {
		const renderMenubar = () => {
			const [values, setValues] = createSignal(["a", "b", "c"]);
			const onValueChange = vi.fn();
			const menu = (index: number) => (
				<Menubar.Menu value={values()[index]}>
					<Menubar.Trigger>{`Trigger ${index}`}</Menubar.Trigger>
				</Menubar.Menu>
			);
			return {
				...render(() => (
					<Menubar.Root onValueChange={onValueChange}>
						{menu(0)}
						{menu(1)}
						{menu(2)}
					</Menubar.Root>
				)),
				setValues,
				onValueChange,
			};
		};

		it.each([
			{ name: "renamed", values: ["a", "b2", "c"] },
			{ name: "swapped", values: ["b", "a", "c"] },
		])("keeps the menu order when values are $name", async ({ values }) => {
			const { getByText, setValues, onValueChange } = renderMenubar();
			setValues(values);
			await flush();
			fireEvent.focus(getByText("Trigger 2"));
			await flush();

			for (const index of [1, 0, 2]) {
				fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
				await flush();
				expect(onValueChange).toHaveBeenLastCalledWith(values[index]);
				expect(getByText(`Trigger ${index}`)).toHaveFocus();
			}
		});
	});
});
