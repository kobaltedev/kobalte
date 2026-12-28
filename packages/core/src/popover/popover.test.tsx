import { installAnimationsMock } from "@kobalte/tests";
import { fireEvent, render, screen, waitFor } from "@solidjs/testing-library";
import { Portal } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import { DismissableLayer } from "../dismissable-layer/index.ts";
import * as Popover from ".";

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

describe("Popover", () => {
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

		try {
			const extra = () => ({ "data-extra": "" });

			const { baseElement: container } = render(() => (
				<Popover.Root defaultOpen {...extra}>
					<Popover.Anchor {...extra}>
						<Popover.Trigger {...extra}>trigger</Popover.Trigger>
					</Popover.Anchor>
					<Popover.Portal {...extra}>
						<Popover.Content {...extra}>
							<Popover.Arrow {...extra} />
							<Popover.Title {...extra}>title</Popover.Title>
							<Popover.Description {...extra}>description</Popover.Description>
							<Popover.CloseButton {...extra}>close</Popover.CloseButton>
						</Popover.Content>
					</Popover.Portal>
				</Popover.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(7);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	it("calls 'onCurrentPlacementChange' with the flipped placement (#547)", async () => {
		// JSDOM has no layout, so give the viewport a size to flip in.
		const root = document.documentElement;
		const width = vi.spyOn(root, "clientWidth", "get").mockReturnValue(1000);
		const height = vi.spyOn(root, "clientHeight", "get").mockReturnValue(1000);

		try {
			const onCurrentPlacementChange = vi.fn();

			const { getByTestId } = render(() => (
				<Popover.Root
					defaultOpen
					placement="top"
					getAnchorRect={() => ({ x: 100, y: 0, width: 40, height: 20 })}
					onCurrentPlacementChange={onCurrentPlacementChange}
				>
					<Popover.Trigger>trigger</Popover.Trigger>
					<Popover.Content>
						<Popover.Arrow data-testid="arrow" />
						content
					</Popover.Content>
				</Popover.Root>
			));

			await waitFor(() => {
				expect(onCurrentPlacementChange).toHaveBeenCalledExactlyOnceWith(
					"bottom",
				);
			});

			// The popover keeps following the placement itself.
			await waitFor(() => {
				expect(getByTestId("arrow").style.bottom).toBe("100%");
			});
		} finally {
			width.mockRestore();
			height.mockRestore();
		}
	});

	describe("exit animation", () => {
		const animations = installAnimationsMock();

		it("should keep the content mounted until its exit animation finishes", async () => {
			const [open, setOpen] = createSignal(true);

			const { getByTestId, queryByTestId } = render(() => (
				<Popover.Root open={open()}>
					<Popover.Trigger>trigger</Popover.Trigger>
					<Popover.Content data-testid="content">content</Popover.Content>
				</Popover.Root>
			));

			const content = getByTestId("content");
			const positioner = content.closest<HTMLElement>(
				"[data-popper-positioner]",
			);
			expect(positioner).toBeInTheDocument();
			expect(content.style.pointerEvents).toBe("auto");
			expect(positioner?.style.pointerEvents).not.toBe("none");
			const finish = animations.animate(content);

			setOpen(false);
			await wait();

			expect(queryByTestId("content")).toBeInTheDocument();
			expect(content).toHaveAttribute("data-closed");
			expect(positioner?.style.pointerEvents).toBe("none");
			expect(content.style.pointerEvents).toBe("none");

			finish();
			await wait();

			expect(queryByTestId("content")).not.toBeInTheDocument();
		});
	});

	it("leaves body pointer events alone when non-modal content closes", () => {
		const [open, setOpen] = createSignal(true);
		render(() => (
			<Popover.Root open={open()} modal={false} forceMount>
				<Popover.Trigger>trigger</Popover.Trigger>
				<Popover.Content>content</Popover.Content>
			</Popover.Root>
		));

		// Give the stack a body style to restore before the page sets its own.
		const blocker = render(() => (
			<DismissableLayer disableOutsidePointerEvents />
		));
		blocker.unmount();
		flush();

		const original = document.body.style.pointerEvents;
		try {
			document.body.style.pointerEvents = "none";
			setOpen(false);
			flush();
			expect(document.body.style.pointerEvents).toBe("none");
		} finally {
			document.body.style.pointerEvents = original;
		}
	});

	it("keeps force-mounted content in sync with open state and blocking layers", () => {
		const [open, setOpen] = createSignal(false);
		const [blocked, setBlocked] = createSignal(false);
		const { getByTestId } = render(() => (
			<>
				<Popover.Root forceMount open={open()}>
					<Popover.Trigger>trigger</Popover.Trigger>
					<Popover.Content data-testid="content">content</Popover.Content>
				</Popover.Root>
				{blocked() && <DismissableLayer disableOutsidePointerEvents />}
			</>
		));

		const content = getByTestId("content");
		const positioner = content.closest<HTMLElement>("[data-popper-positioner]");
		expect(content.style.pointerEvents).toBe("none");
		expect(positioner?.style.pointerEvents).toBe("none");

		setOpen(true);
		flush();
		expect(content.style.pointerEvents).toBe("auto");
		expect(positioner?.style.pointerEvents).not.toBe("none");

		setBlocked(true);
		flush();
		expect(content.style.pointerEvents).toBe("none");
		setOpen(false);
		flush();
		setOpen(true);
		flush();
		expect(content.style.pointerEvents).toBe("none");

		setOpen(false);
		flush();
		setBlocked(false);
		flush();
		expect(content.style.pointerEvents).toBe("none");
		expect(positioner?.style.pointerEvents).toBe("none");
	});

	describe("non-modal focus", () => {
		beforeEach(() => {
			vi.useFakeTimers();
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		async function settle() {
			flush();
			await Promise.resolve();
			vi.runAllTimers();
			await Promise.resolve();
			flush();
		}

		it("moves focus into the content on open and back to the trigger on close", async () => {
			const onOpenAutoFocus = vi.fn();
			const onCloseAutoFocus = vi.fn();

			render(() => (
				<Popover.Root>
					<Popover.Trigger data-testid="trigger">trigger</Popover.Trigger>
					<Popover.Content
						data-testid="content"
						onOpenAutoFocus={onOpenAutoFocus}
						onCloseAutoFocus={onCloseAutoFocus}
					>
						<button type="button" data-testid="inside">
							inside
						</button>
					</Popover.Content>
				</Popover.Root>
			));

			const trigger = screen.getByTestId("trigger");
			trigger.focus();
			fireEvent.click(trigger);
			await settle();

			expect(screen.getByTestId("inside")).toHaveFocus();
			expect(onOpenAutoFocus).toHaveBeenCalledTimes(1);

			fireEvent.keyDown(screen.getByTestId("inside"), { key: "Escape" });
			await settle();

			expect(screen.queryByTestId("content")).not.toBeInTheDocument();
			expect(trigger).toHaveFocus();
			expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
		});

		it("keeps focus on the trigger when 'onOpenAutoFocus' is prevented", async () => {
			render(() => (
				<Popover.Root>
					<Popover.Trigger data-testid="trigger">trigger</Popover.Trigger>
					<Popover.Content onOpenAutoFocus={(e) => e.preventDefault()}>
						<button type="button">inside</button>
					</Popover.Content>
				</Popover.Root>
			));

			const trigger = screen.getByTestId("trigger");
			trigger.focus();
			fireEvent.click(trigger);
			await settle();

			expect(trigger).toHaveFocus();
		});

		it("does not move focus to the trigger when 'onCloseAutoFocus' is prevented", async () => {
			render(() => (
				<Popover.Root>
					<Popover.Trigger data-testid="trigger">trigger</Popover.Trigger>
					<Popover.Content
						data-testid="content"
						onCloseAutoFocus={(e) => e.preventDefault()}
					>
						<button type="button" data-testid="inside">
							inside
						</button>
					</Popover.Content>
				</Popover.Root>
			));

			const trigger = screen.getByTestId("trigger");
			trigger.focus();
			fireEvent.click(trigger);
			await settle();

			fireEvent.keyDown(screen.getByTestId("inside"), { key: "Escape" });
			await settle();

			expect(screen.queryByTestId("content")).not.toBeInTheDocument();
			expect(trigger).not.toHaveFocus();
		});

		it("does not move focus into the content when closed before the next paint", async () => {
			const onOpenAutoFocus = vi.fn();

			render(() => (
				<Popover.Root>
					<Popover.Trigger data-testid="trigger">trigger</Popover.Trigger>
					<Popover.Content
						data-testid="content"
						onOpenAutoFocus={onOpenAutoFocus}
					>
						<button type="button">inside</button>
					</Popover.Content>
				</Popover.Root>
			));

			const trigger = screen.getByTestId("trigger");
			trigger.focus();
			fireEvent.click(trigger);
			flush();
			fireEvent.click(trigger);
			await settle();

			expect(screen.queryByTestId("content")).not.toBeInTheDocument();
			expect(trigger).toHaveFocus();
			expect(onOpenAutoFocus).not.toHaveBeenCalled();
		});

		it("does not move focus to the trigger after an outside click", async () => {
			render(() => (
				<>
					<Popover.Root>
						<Popover.Trigger data-testid="trigger">trigger</Popover.Trigger>
						<Popover.Content data-testid="content">
							<button type="button">inside</button>
						</Popover.Content>
					</Popover.Root>
					<button type="button" data-testid="outside">
						outside
					</button>
				</>
			));

			fireEvent.click(screen.getByTestId("trigger"));
			await settle();

			const outside = screen.getByTestId("outside");
			fireEvent.pointerDown(outside);
			outside.focus();
			fireEvent.pointerUp(outside);
			fireEvent.click(outside);
			await settle();

			expect(screen.queryByTestId("content")).not.toBeInTheDocument();
			expect(outside).toHaveFocus();
		});
	});

	describe("modal focus", () => {
		beforeEach(() => {
			vi.useFakeTimers();
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		async function settle() {
			flush();
			await Promise.resolve();
			vi.runAllTimers();
			await Promise.resolve();
			flush();
		}

		it("moves focus into the content on open and back to the trigger on close", async () => {
			render(() => (
				<Popover.Root modal>
					<Popover.Trigger data-testid="trigger">trigger</Popover.Trigger>
					<Popover.Content data-testid="content">
						<button type="button" data-testid="inside">
							inside
						</button>
					</Popover.Content>
				</Popover.Root>
			));

			const trigger = screen.getByTestId("trigger");
			trigger.focus();
			fireEvent.click(trigger);
			await settle();

			expect(screen.getByTestId("inside")).toHaveFocus();

			fireEvent.keyDown(screen.getByTestId("inside"), { key: "Escape" });
			await settle();

			expect(screen.queryByTestId("content")).not.toBeInTheDocument();
			expect(trigger).toHaveFocus();
		});

		it("does not move focus to the trigger after a right-click outside", async () => {
			// The right-click path: onPointerDownOutside sets isRightClickOutside=true.
			// onCloseAutoFocus then calls e.preventDefault() (suppressing focus restore)
			// but does NOT call trigger.focus() - focus stays where right-click landed.
			render(() => (
				<>
					<Popover.Root modal>
						<Popover.Trigger data-testid="trigger">trigger</Popover.Trigger>
						<Popover.Content data-testid="content">
							<button type="button" data-testid="inside">
								inside
							</button>
						</Popover.Content>
					</Popover.Root>
					<button type="button" data-testid="outside">
						outside
					</button>
				</>
			));

			const trigger = screen.getByTestId("trigger");
			trigger.focus();
			fireEvent.click(trigger);
			await settle();

			expect(screen.getByTestId("inside")).toHaveFocus();

			// Simulate right-click outside: button=2 triggers isContextMenu detection
			// in @solid-primitives/interaction's interactOutside.
			fireEvent.pointerDown(screen.getByTestId("outside"), { button: 2 });
			await settle();

			expect(screen.queryByTestId("content")).not.toBeInTheDocument();
			// Focus must NOT jump to the trigger - right-click should not cause focus movement.
			expect(trigger).not.toHaveFocus();
		});
	});

	describe("modal popover without a trigger", () => {
		it("restores focus to the previously focused element (#768)", async () => {
			// createFocusTrap restores focus after a double rAF, which jsdom only
			// runs when rAF is faked.
			vi.useFakeTimers({ toFake: ["requestAnimationFrame"] });

			try {
				const [open, setOpen] = createSignal(false);

				const { getByTestId } = render(() => (
					<div>
						<button
							data-testid="opener"
							type="button"
							onClick={() => setOpen(true)}
						>
							open
						</button>
						<Popover.Root open={open()} onOpenChange={setOpen} modal>
							<Popover.Anchor>anchor</Popover.Anchor>
							<Popover.Portal>
								<Popover.Content data-testid="content">
									<button type="button">inside</button>
								</Popover.Content>
							</Popover.Portal>
						</Popover.Root>
					</div>
				));

				const opener = getByTestId("opener");
				opener.focus();
				fireEvent.click(opener);
				await waitFor(() => expect(screen.getByTestId("content")).toBeTruthy());
				await vi.runAllTimersAsync();
				expect(document.activeElement).not.toBe(opener);

				fireEvent.keyDown(document.activeElement ?? document.body, {
					key: "Escape",
				});
				await waitFor(() => expect(screen.queryByTestId("content")).toBeNull());
				await vi.runAllTimersAsync();

				expect(document.activeElement).toBe(opener);
			} finally {
				vi.useRealTimers();
			}
		});
	});

	describe("modal popover with a portalled child layer", () => {
		it("does not make the child layer aria-hidden (#766)", async () => {
			const [childOpen, setChildOpen] = createSignal(false);

			render(() => (
				<Popover.Root open modal>
					<Popover.Trigger>trigger</Popover.Trigger>
					<Popover.Portal>
						<Popover.Content>
							<Portal>
								{childOpen() && <DismissableLayer data-testid="child" />}
							</Portal>
						</Popover.Content>
					</Popover.Portal>
				</Popover.Root>
			));

			setChildOpen(true);
			flush();

			// Let the inert sweep run before asserting: `waitFor` would pass on its
			// first check, before the sweep had hidden anything.
			await wait(50);
			flush();

			const child = screen.getByTestId("child");
			expect(child.closest('[aria-hidden="true"]')).toBeNull();
			expect(child.closest("[inert]")).toBeNull();
		});
	});
});
