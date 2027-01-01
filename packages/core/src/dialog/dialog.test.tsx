/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/810579b671791f1593108f62cdc1893de3a220e3/packages/@react-spectrum/dialog/test/Dialog.test.js
 */

import {
	captureReactivityDiagnostics,
	installAnimationsMock,
} from "@kobalte/tests";
import { fireEvent, render, screen, waitFor } from "@solidjs/testing-library";
import { Portal } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import { DismissableLayer } from "../dismissable-layer/index.ts";
import * as DropdownMenu from "../dropdown-menu/index.tsx";
import * as Popover from "../popover/index.tsx";
import * as Dialog from ".";

describe("Dialog", () => {
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

		try {
			const extra = () => ({ "data-extra": "" });

			const { baseElement: container } = render(() => (
				<Dialog.Root defaultOpen {...extra}>
					<Dialog.Trigger {...extra}>trigger</Dialog.Trigger>
					<Dialog.Portal {...extra}>
						<Dialog.Overlay {...extra} />
						<Dialog.Content {...extra}>
							<Dialog.Title {...extra}>title</Dialog.Title>
							<Dialog.Description {...extra}>description</Dialog.Description>
							<Dialog.CloseButton {...extra}>close</Dialog.CloseButton>
						</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(6);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	it("should be labelled by its dialog title", () => {
		const { getByRole, getByTestId } = render(() => (
			<Dialog.Root open>
				<Dialog.Content>
					<Dialog.Title data-testid="title">title</Dialog.Title>
				</Dialog.Content>
			</Dialog.Root>
		));

		const panel = getByRole("dialog");
		const title = getByTestId("title");

		expect(panel).toHaveAttribute("aria-labelledby", title.id);
	});

	it("should be described by its dialog description", () => {
		const { getByRole, getByTestId } = render(() => (
			<Dialog.Root open>
				<Dialog.Content>
					<Dialog.Description data-testid="description">
						description
					</Dialog.Description>
				</Dialog.Content>
			</Dialog.Root>
		));

		const panel = getByRole("dialog");
		const description = getByTestId("description");

		expect(panel).toHaveAttribute("aria-describedby", description.id);
	});

	describe("hide outside", () => {
		const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

		const outside: HTMLElement[] = [];

		const addToBody = (attrs: Record<string, string> = {}) => {
			const el = document.createElement("div");
			for (const [name, value] of Object.entries(attrs)) {
				el.setAttribute(name, value);
			}
			document.body.appendChild(el);
			outside.push(el);
			return el;
		};

		afterEach(() => {
			for (const el of outside.splice(0)) el.remove();
		});

		it("should aria-hide everything outside a modal dialog while open and restore it on close", async () => {
			const sibling = addToBody();
			const topLayer = addToBody({ "data-kb-top-layer": "" });
			const announcer = addToBody({ "data-live-announcer": "true" });

			const [open, setOpen] = createSignal(false);

			render(() => (
				<Dialog.Root open={open()}>
					<Dialog.Portal>
						<Dialog.Content>content</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			));

			setOpen(true);
			await wait();

			const dialog = document.querySelector<HTMLElement>("[role=dialog]")!;
			expect(dialog).toBeInTheDocument();
			expect(sibling).toHaveAttribute("aria-hidden", "true");
			expect(topLayer).not.toHaveAttribute("aria-hidden");
			expect(announcer).not.toHaveAttribute("aria-hidden");
			expect(dialog.closest("[aria-hidden]")).toBeNull();

			const late = addToBody();
			await wait();

			expect(late).toHaveAttribute("aria-hidden", "true");

			// A top layer nested in content added while open stays visible.
			const lateWrapper = addToBody();
			const lateTopLayer = document.createElement("div");
			lateTopLayer.setAttribute("data-kb-top-layer", "");
			lateWrapper.appendChild(lateTopLayer);
			await wait();

			expect(lateTopLayer.closest('[aria-hidden="true"]')).toBeNull();

			setOpen(false);
			await wait();

			expect(sibling).not.toHaveAttribute("aria-hidden");
			expect(late).not.toHaveAttribute("aria-hidden");
		});

		it("should not aria-hide anything outside a non-modal dialog", async () => {
			const sibling = addToBody();

			render(() => (
				<Dialog.Root open modal={false}>
					<Dialog.Portal>
						<Dialog.Content>content</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			));

			await wait();

			expect(sibling).not.toHaveAttribute("aria-hidden");
		});

		it("should keep the lower dialog's nodes hidden until both stacked dialogs close", async () => {
			const sibling = addToBody();

			const [outerOpen, setOuterOpen] = createSignal(true);
			const [innerOpen, setInnerOpen] = createSignal(false);

			render(() => (
				<Dialog.Root open={outerOpen()}>
					<Dialog.Portal>
						<Dialog.Content>
							outer
							<Dialog.Root open={innerOpen()}>
								<Dialog.Portal>
									<Dialog.Content>inner</Dialog.Content>
								</Dialog.Portal>
							</Dialog.Root>
						</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			));

			await wait();
			setInnerOpen(true);
			await wait();

			const [outer, inner] = Array.from(
				document.querySelectorAll<HTMLElement>("[role=dialog]"),
			);
			expect(inner.closest("[aria-hidden]")).toBeNull();
			expect(outer.closest("[aria-hidden]")).not.toBeNull();
			expect(sibling).toHaveAttribute("aria-hidden", "true");

			setInnerOpen(false);
			await wait();

			expect(outer.closest("[aria-hidden]")).toBeNull();
			expect(sibling).toHaveAttribute("aria-hidden", "true");

			setOuterOpen(false);
			await wait();

			expect(sibling).not.toHaveAttribute("aria-hidden");
		});
	});

	describe("exit animation", () => {
		const animations = installAnimationsMock();

		const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

		const renderDialog = (style?: Dialog.DialogOverlayCommonProps["style"]) => {
			const [open, setOpen] = createSignal(true);

			const result = render(() => (
				<Dialog.Root open={open()}>
					<Dialog.Overlay data-testid="overlay" style={style} />
					<Dialog.Content>content</Dialog.Content>
				</Dialog.Root>
			));

			return { ...result, setOpen };
		};

		it("should keep the content mounted until its exit animation finishes", async () => {
			const { getByRole, queryByRole, queryByTestId, setOpen } = renderDialog();

			const content = getByRole("dialog");
			expect(content.style.pointerEvents).toBe("auto");
			const finish = animations.animate(content);

			setOpen(false);
			await wait();

			expect(queryByRole("dialog")).toBeInTheDocument();
			expect(content).toHaveAttribute("data-closed");
			expect(content.style.pointerEvents).toBe("none");
			expect(queryByTestId("overlay")).not.toBeInTheDocument();

			finish();
			await wait();

			expect(queryByRole("dialog")).not.toBeInTheDocument();
		});

		it("should keep the overlay mounted until its exit animation finishes", async () => {
			const { getByTestId, queryByRole, queryByTestId, setOpen } =
				renderDialog();

			const overlay = getByTestId("overlay");
			expect(overlay.style.pointerEvents).toBe("auto");
			const finish = animations.animate(overlay);

			setOpen(false);
			await wait();

			expect(overlay).toBeInTheDocument();
			expect(overlay).toHaveAttribute("data-closed");
			expect(overlay.style.pointerEvents).toBe("none");
			expect(queryByRole("dialog")).not.toBeInTheDocument();

			finish();
			await wait();

			expect(queryByTestId("overlay")).not.toBeInTheDocument();
		});

		const renderNested = async (forceMount?: boolean) => {
			const [open, setOpen] = createSignal(true);

			render(() => (
				<Dialog.Root open={open()} forceMount={forceMount}>
					<Dialog.Portal>
						<Dialog.Content data-testid="outer">
							<Popover.Root defaultOpen>
								<Popover.Trigger>trigger</Popover.Trigger>
								<Popover.Portal>
									<Popover.Content data-testid="inner">inner</Popover.Content>
								</Popover.Portal>
							</Popover.Root>
						</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			));

			await wait();
			const inner = screen.getByTestId("inner");
			const positioner = inner.closest<HTMLElement>(
				"[data-popper-positioner]",
			)!;

			return { setOpen, inner, positioner };
		};

		it("should let clicks through open layers nested in exiting content", async () => {
			const { setOpen, inner, positioner } = await renderNested();
			expect(inner.style.pointerEvents).toBe("auto");
			expect(positioner.style.pointerEvents).not.toBe("none");

			animations.animate(screen.getByTestId("outer"));
			setOpen(false);
			await wait();

			expect(inner).toBeInTheDocument();
			expect(inner.style.pointerEvents).toBe("none");
			expect(positioner.style.pointerEvents).toBe("none");

			setOpen(true);
			await wait();
			expect(inner.style.pointerEvents).toBe("auto");
			expect(positioner.style.pointerEvents).not.toBe("none");
		});

		it("should keep open layers nested in closed force-mounted content interactive", async () => {
			const { setOpen, inner, positioner } = await renderNested(true);

			setOpen(false);
			await wait();

			expect(screen.getByTestId("outer").style.pointerEvents).toBe("none");
			expect(inner.style.pointerEvents).toBe("auto");
			expect(positioner.style.pointerEvents).not.toBe("none");
		});

		it("should respect custom overlay pointer events during exit", async () => {
			const { getByTestId, setOpen } = renderDialog({
				"pointer-events": "all",
			});
			const overlay = getByTestId("overlay");
			expect(overlay.style.pointerEvents).toBe("all");
			const finish = animations.animate(overlay);

			setOpen(false);
			await wait();

			expect(overlay).toHaveAttribute("data-closed");
			expect(overlay.style.pointerEvents).toBe("all");

			finish();
			await wait();
		});

		it("should restore body pointer events and scrolling at the right time during the exit animation", async () => {
			const { getByRole, queryByRole, setOpen } = renderDialog();

			expect(document.body.style.pointerEvents).toBe("none");
			expect(document.documentElement.style.overflow).toBe("hidden");

			const finish = animations.animate(getByRole("dialog"));

			setOpen(false);
			await wait();

			// Pointer blocking follows the open state, so it ends when the close starts.
			expect(queryByRole("dialog")).toBeInTheDocument();
			expect(document.body.style.pointerEvents).not.toBe("none");
			// Scroll locking follows the mounted content, so it lasts until the exit ends.
			expect(document.documentElement.style.overflow).toBe("hidden");

			finish();
			await wait();

			expect(queryByRole("dialog")).not.toBeInTheDocument();
			expect(document.documentElement.style.overflow).not.toBe("hidden");
		});

		it("should unmount the content and overlay when no exit animation runs", async () => {
			const { queryByRole, queryByTestId, setOpen } = renderDialog();

			setOpen(false);
			await wait();

			expect(queryByRole("dialog")).not.toBeInTheDocument();
			expect(queryByTestId("overlay")).not.toBeInTheDocument();
		});
	});

	describe("#755 - portalled modal dialog registers its dismissable layer", () => {
		// The bug: DismissableLayer registered itself with the layer stack in a
		// one-shot onSettled guarded by `if (ref())`. For content inside
		// Dialog.Portal the ref had not landed at settle time, so the layer was
		// never registered: Escape and outside pointer-downs were ignored and the
		// body never got `pointer-events: none`.
		const renderControlledDialog = (initialOpen: boolean) => {
			const [open, setOpen] = createSignal(initialOpen);

			render(() => (
				<Dialog.Root open={open()} onOpenChange={setOpen}>
					<Dialog.Trigger data-testid="trigger">open</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Overlay data-testid="overlay" />
						<Dialog.Content data-testid="content">
							<Dialog.Title>title</Dialog.Title>
						</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			));

			return { open };
		};

		const pressEscape = () => {
			fireEvent.keyDown(document.activeElement ?? document.body, {
				key: "Escape",
				code: "Escape",
			});
		};

		const clickOutside = () => {
			fireEvent.pointerDown(document.body);
			fireEvent.pointerUp(document.body);
			fireEvent.click(document.body);
		};

		it.each([
			["opened from the trigger", false],
			["open on the first render", true],
		])(
			"closes on Escape and outside pointer-down when %s",
			async (_, initialOpen) => {
				const diagnostics = captureReactivityDiagnostics();

				try {
					const { open } = renderControlledDialog(initialOpen);

					if (!initialOpen) {
						fireEvent.click(screen.getByTestId("trigger"));
					}

					await waitFor(() => expect(open()).toBe(true));
					expect(screen.getByTestId("content")).toBeInTheDocument();
					// The layer is registered once the body is blocked.
					await waitFor(() =>
						expect(document.body.style.pointerEvents).toBe("none"),
					);

					pressEscape();

					await waitFor(() => expect(open()).toBe(false));
					await waitFor(() =>
						expect(screen.queryByTestId("content")).not.toBeInTheDocument(),
					);
					await waitFor(() =>
						expect(document.body.style.pointerEvents).toBe(""),
					);

					fireEvent.click(screen.getByTestId("trigger"));

					await waitFor(() => expect(open()).toBe(true));
					await waitFor(() =>
						expect(document.body.style.pointerEvents).toBe("none"),
					);

					// interactOutside attaches its document listeners on a timer after
					// the layer mounts (so the opening click can't dismiss it), so
					// retry the outside click until one lands.
					await waitFor(() => {
						clickOutside();
						expect(open()).toBe(false);
					});
					await waitFor(() =>
						expect(screen.queryByTestId("content")).not.toBeInTheDocument(),
					);
					await waitFor(() =>
						expect(document.body.style.pointerEvents).toBe(""),
					);

					expect(diagnostics.messages()).toEqual([]);
				} finally {
					diagnostics.stop();
				}
			},
		);
	});

	it("keeps custom focus when onCloseAutoFocus is prevented in a modal dialog with a trigger", async () => {
		vi.useFakeTimers({ toFake: ["requestAnimationFrame"] });

		try {
			const { getByRole, queryByRole } = render(() => (
				<div>
					<button type="button">target</button>
					<Dialog.Root modal>
						<Dialog.Trigger>open</Dialog.Trigger>
						<Dialog.Content
							onCloseAutoFocus={(e) => {
								e.preventDefault();
								customTarget.focus();
							}}
						>
							<Dialog.Title>title</Dialog.Title>
							<Dialog.CloseButton aria-label="close" />
						</Dialog.Content>
					</Dialog.Root>
				</div>
			));

			const customTarget = getByRole("button", { name: "target" });
			const trigger = getByRole("button", { name: "open" });
			trigger.focus();
			fireEvent.click(trigger);
			await waitFor(() => expect(getByRole("dialog")).toBeInTheDocument());
			await vi.runAllTimersAsync();

			fireEvent.click(getByRole("button", { name: "close" }));
			await waitFor(() => expect(queryByRole("dialog")).toBeNull());
			await vi.runAllTimersAsync();
			expect(document.activeElement).toBe(customTarget);
		} finally {
			vi.useRealTimers();
		}
	});

	describe("#768 - modal dialog without trigger restores focus correctly", () => {
		it("restores focus to the previously-focused element when no Dialog.Trigger is rendered", async () => {
			// The bug: onCloseAutoFocus called e.preventDefault() unconditionally in modal
			// mode, cancelling createFocusTrap's restore to originalFocusedElement when
			// triggerRef() was undefined. Focus was left on <body>.
			//
			// createFocusTrap's focus-restore path goes through afterPaint (double rAF).
			// jsdom has no requestAnimationFrame by default, so we fake it here to
			// exercise the actual code path; without faking rAF this test always passes
			// because focus never moves in the first place.
			vi.useFakeTimers({ toFake: ["requestAnimationFrame"] });

			try {
				const [open, setOpen] = createSignal(false);

				const { getByTestId, getByRole, queryByRole } = render(() => (
					<div>
						{/* Plain button - not a Dialog.Trigger, so triggerRef() is undefined */}
						<button
							data-testid="opener"
							type="button"
							onClick={() => setOpen(true)}
						>
							open
						</button>
						<Dialog.Root open={open()} onOpenChange={setOpen} modal>
							<Dialog.Content>
								<Dialog.Title>title</Dialog.Title>
							</Dialog.Content>
						</Dialog.Root>
					</div>
				));

				const opener = getByTestId("opener");
				opener.focus();
				expect(document.activeElement).toBe(opener);

				// Open the dialog - opener becomes originalFocusedElement inside createFocusTrap
				fireEvent.click(opener);
				await waitFor(() => expect(getByRole("dialog")).toBeTruthy());

				// Advance rAF to let triggerInitialFocus run; focus moves into the dialog
				await vi.runAllTimersAsync();
				expect(document.activeElement).not.toBe(opener);

				// Close via Escape - createFocusTrap cleanup schedules triggerRestoreFocus
				fireEvent.keyDown(document.activeElement ?? document.body, {
					key: "Escape",
					code: "Escape",
				});
				await waitFor(() => expect(queryByRole("dialog")).toBeNull());

				// Advance rAF to let scheduleFocusRestore run.
				// Bug: main unconditionally called e.preventDefault() in onCloseAutoFocus,
				// which blocked createFocusTrap from calling originalFocusedElement.focus().
				// Fix: e.preventDefault() is only called when triggerRef() is defined.
				await vi.runAllTimersAsync();
				expect(document.activeElement).toBe(opener);
			} finally {
				vi.useRealTimers();
			}
		});
	});

	describe("focus return when opened from a menu", () => {
		beforeEach(() => {
			vi.useFakeTimers();
		});

		afterEach(() => {
			vi.clearAllTimers();
			vi.useRealTimers();
		});

		const press = async (key: string) => {
			fireEvent.keyDown(document.activeElement!, { key });
			// Mounting, focusing after paint and closing each take a pass.
			for (let i = 0; i < 4; i++) {
				await Promise.resolve();
				vi.runAllTimers();
			}
			await Promise.resolve();
		};

		const renderMenu = (options?: {
			modal?: boolean;
			closeOnSelect?: boolean;
		}) => {
			const [open, setOpen] = createSignal(false);
			const onSelect = () => setOpen(true);

			render(() => (
				<>
					<DropdownMenu.Root modal={options?.modal ?? false}>
						<DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
						<DropdownMenu.Portal>
							<DropdownMenu.Content>
								<DropdownMenu.Item
									onSelect={onSelect}
									closeOnSelect={options?.closeOnSelect}
								>
									Rename
								</DropdownMenu.Item>
								<DropdownMenu.Sub>
									<DropdownMenu.SubTrigger>More</DropdownMenu.SubTrigger>
									<DropdownMenu.Portal>
										<DropdownMenu.SubContent>
											<DropdownMenu.Item onSelect={onSelect}>
												Share
											</DropdownMenu.Item>
										</DropdownMenu.SubContent>
									</DropdownMenu.Portal>
								</DropdownMenu.Sub>
							</DropdownMenu.Content>
						</DropdownMenu.Portal>
					</DropdownMenu.Root>
					<Dialog.Root open={open()} onOpenChange={setOpen}>
						<Dialog.Portal>
							<Dialog.Content>
								<button type="button">Save</button>
							</Dialog.Content>
						</Dialog.Portal>
					</Dialog.Root>
				</>
			));

			screen.getByText("Actions").focus();
		};

		it("returns focus to the menu's trigger once the menu item is gone", async () => {
			renderMenu();
			await press("Enter");
			await press("Enter");
			expect(screen.queryByRole("menu")).toBeNull();
			expect(document.activeElement).toBe(screen.getByText("Save"));

			await press("Escape");
			expect(screen.queryByRole("dialog")).toBeNull();
			expect(document.activeElement).toBe(screen.getByText("Actions"));
		});

		it("returns focus to the root menu's trigger from a submenu item", async () => {
			renderMenu();
			await press("Enter");
			await press("ArrowDown");
			await press("ArrowRight");
			expect(document.activeElement).toBe(screen.getByText("Share"));
			await press("Enter");
			expect(document.activeElement).toBe(screen.getByText("Save"));

			await press("Escape");
			expect(document.activeElement).toBe(screen.getByText("Actions"));
		});

		it("returns focus to the item when the menu stays open", async () => {
			renderMenu({ modal: true, closeOnSelect: false });
			await press("Enter");
			await press("Enter");
			expect(document.activeElement).toBe(screen.getByText("Save"));

			await press("Escape");
			expect(document.activeElement).toBe(screen.getByText("Rename"));
		});
	});

	describe("#766 - portalled child overlay inside modal dialog is not aria-hidden", () => {
		it("portalled child layer rendered via Portal is not aria-hidden by the modal dialog", async () => {
			// The bug: createInertOthers only had Dialog.Content as its target, so a
			// DismissableLayer rendered via Portal (outside the dialog's DOM subtree)
			// was made inert and aria-hidden along with the rest of the page.
			const [nestedOpen, setNestedOpen] = createSignal(false);

			const { getByRole } = render(() => (
				<Dialog.Root open modal>
					<Dialog.Content>
						<Dialog.Title>title</Dialog.Title>
						<button type="button" onClick={() => setNestedOpen(true)}>
							open nested
						</button>
						{/*
						 * Portal renders outside the dialog's DOM subtree (into document.body).
						 * Without the fix, createInertOthers would set aria-hidden="true" on it
						 * because it is a sibling of the render root, not inside the target.
						 */}
						<Portal>
							{nestedOpen() && (
								<DismissableLayer data-testid="portalled-layer" />
							)}
						</Portal>
					</Dialog.Content>
				</Dialog.Root>
			));

			fireEvent.click(getByRole("button", { name: "open nested" }));

			await waitFor(() => {
				expect(screen.getByTestId("portalled-layer")).not.toHaveAttribute(
					"aria-hidden",
					"true",
				);
			});
		});
	});

	it("ignores repeated or modified Escape keydown events", async () => {
		const onEscapeKeyDown = vi.fn();
		const onOpenChange = vi.fn();

		render(() => (
			<Dialog.Root defaultOpen onOpenChange={onOpenChange}>
				<Dialog.Content onEscapeKeyDown={onEscapeKeyDown}>
					<Dialog.Title>title</Dialog.Title>
				</Dialog.Content>
			</Dialog.Root>
		));

		await Promise.resolve();

		fireEvent.keyDown(document, { key: "Escape", repeat: true });
		fireEvent.keyDown(document, { key: "Escape", shiftKey: true });
		fireEvent.keyDown(document, { key: "Escape", ctrlKey: true });
		fireEvent.keyDown(document, { key: "Escape", altKey: true });
		fireEvent.keyDown(document, { key: "Escape", metaKey: true });

		expect(onEscapeKeyDown).not.toHaveBeenCalled();
		expect(onOpenChange).not.toHaveBeenCalled();

		fireEvent.keyDown(document, { key: "Escape" });

		expect(onEscapeKeyDown).toHaveBeenCalledTimes(1);
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});
});
