import {
	captureReactivityDiagnostics,
	createPointerEvent,
	installAnimationsMock,
} from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createSignal } from "solid-js";
import { vi } from "vitest";

import * as NavigationMenu from ".";

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

describe("NavigationMenu", () => {
	beforeAll(() => {
		vi.stubGlobal(
			"ResizeObserver",
			class {
				observe() {}
				unobserve() {}
				disconnect() {}
			},
		);
	});

	afterAll(() => {
		vi.unstubAllGlobals();
	});

	describe("exit animation", () => {
		const animations = installAnimationsMock();

		it("should keep the viewport mounted until its exit animation finishes", async () => {
			const [value, setValue] = createSignal<string | undefined>("learn");

			const { getByTestId, queryByTestId } = render(() => (
				<NavigationMenu.Root value={value()} autoFocusMenu>
					<NavigationMenu.Menu value="learn">
						<NavigationMenu.Trigger>Learn</NavigationMenu.Trigger>
						<NavigationMenu.Portal>
							<NavigationMenu.Content>content</NavigationMenu.Content>
						</NavigationMenu.Portal>
					</NavigationMenu.Menu>
					<NavigationMenu.Viewport data-testid="viewport" />
				</NavigationMenu.Root>
			));
			await wait();

			const finish = animations.animate(getByTestId("viewport"));

			setValue(undefined);
			await wait();

			expect(queryByTestId("viewport")).toBeInTheDocument();

			finish();
			await wait();

			expect(queryByTestId("viewport")).not.toBeInTheDocument();
		});
	});

	describe("hover", () => {
		it("opens on pointer hover without moving focus", async () => {
			const { getByText, queryByText } = render(() => (
				<>
					<input data-testid="outside" />
					<NavigationMenu.Root delayDuration={50}>
						<NavigationMenu.Menu value="learn">
							<NavigationMenu.Trigger>Learn</NavigationMenu.Trigger>
							<NavigationMenu.Portal>
								<NavigationMenu.Content>
									<NavigationMenu.Item href="#a">
										<NavigationMenu.ItemLabel>Item</NavigationMenu.ItemLabel>
									</NavigationMenu.Item>
								</NavigationMenu.Content>
							</NavigationMenu.Portal>
						</NavigationMenu.Menu>
						<NavigationMenu.Viewport />
					</NavigationMenu.Root>
				</>
			));
			await wait();

			const outside = document.querySelector<HTMLElement>(
				"[data-testid=outside]",
			)!;
			outside.focus();

			const trigger = getByText("Learn");
			trigger.dispatchEvent(
				new PointerEvent("pointerenter", {
					pointerType: "mouse",
					bubbles: false,
				}),
			);
			// A real mouse also sends mouseover.
			trigger.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
			await wait(150);

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(queryByText("Item")).toBeInTheDocument();
			expect(document.activeElement).toBe(outside);
		});

		it("still moves focus into the content on keyboard activation", async () => {
			const { getByText } = render(() => (
				<NavigationMenu.Root>
					<NavigationMenu.Menu value="learn">
						<NavigationMenu.Trigger>Learn</NavigationMenu.Trigger>
						<NavigationMenu.Portal>
							<NavigationMenu.Content>
								<NavigationMenu.Item href="#a">
									<NavigationMenu.ItemLabel>Item</NavigationMenu.ItemLabel>
								</NavigationMenu.Item>
							</NavigationMenu.Content>
						</NavigationMenu.Portal>
					</NavigationMenu.Menu>
					<NavigationMenu.Viewport />
				</NavigationMenu.Root>
			));
			await wait();

			const trigger = getByText("Learn");
			trigger.focus();
			trigger.dispatchEvent(
				new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
			);
			await wait(150);

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(document.activeElement).toBe(getByText("Item").closest("a"));
		});

		const renderTwo = () =>
			render(() => (
				<>
					<input data-testid="outside" />
					<NavigationMenu.Root delayDuration={50}>
						<NavigationMenu.Menu value="learn">
							<NavigationMenu.Trigger>Learn</NavigationMenu.Trigger>
							<NavigationMenu.Portal>
								<NavigationMenu.Content>
									<NavigationMenu.Item href="#a">
										<NavigationMenu.ItemLabel>Item A</NavigationMenu.ItemLabel>
									</NavigationMenu.Item>
								</NavigationMenu.Content>
							</NavigationMenu.Portal>
						</NavigationMenu.Menu>
						<NavigationMenu.Menu value="more">
							<NavigationMenu.Trigger>More</NavigationMenu.Trigger>
							<NavigationMenu.Portal>
								<NavigationMenu.Content>
									<NavigationMenu.Item href="#b">
										<NavigationMenu.ItemLabel>Item B</NavigationMenu.ItemLabel>
									</NavigationMenu.Item>
								</NavigationMenu.Content>
							</NavigationMenu.Portal>
						</NavigationMenu.Menu>
						<NavigationMenu.Viewport />
					</NavigationMenu.Root>
				</>
			));

		const hover = async (el: HTMLElement) => {
			el.dispatchEvent(
				new PointerEvent("pointerenter", { pointerType: "mouse" }),
			);
			await wait(150);
		};

		const renderLink = () =>
			render(() => (
				<NavigationMenu.Root delayDuration={200}>
					<NavigationMenu.Menu value="learn">
						<NavigationMenu.Trigger as="a" href="#learn">
							Learn
						</NavigationMenu.Trigger>
						<NavigationMenu.Portal>
							<NavigationMenu.Content>
								<NavigationMenu.Item href="#a">
									<NavigationMenu.ItemLabel>Item A</NavigationMenu.ItemLabel>
								</NavigationMenu.Item>
							</NavigationMenu.Content>
						</NavigationMenu.Portal>
					</NavigationMenu.Menu>
					<NavigationMenu.Viewport />
				</NavigationMenu.Root>
			));

		const hoverEvents = (el: HTMLElement) => {
			el.dispatchEvent(
				new PointerEvent("pointerenter", { pointerType: "mouse" }),
			);
			el.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
		};

		const leaveEvents = (el: HTMLElement) => {
			el.dispatchEvent(
				new PointerEvent("pointerleave", { pointerType: "mouse" }),
			);
			el.dispatchEvent(new MouseEvent("mouseout", { bubbles: true }));
		};

		const clickEvents = (el: HTMLElement) => {
			el.dispatchEvent(
				new PointerEvent("pointerdown", {
					pointerType: "mouse",
					button: 0,
					bubbles: true,
				}),
			);
			el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		};

		it("does not focus a link trigger when hovering it", async () => {
			const { getByText } = renderLink();
			await wait();

			const outside = document.createElement("input");
			document.body.appendChild(outside);
			outside.focus();

			const trigger = getByText("Learn");
			hoverEvents(trigger);
			await wait(300);

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(document.activeElement).toBe(outside);
			outside.remove();
		});

		it("moves focus to the first item when a link trigger is clicked after an earlier hover open", async () => {
			const { getByText } = renderLink();
			await wait();

			const trigger = getByText("Learn");
			hoverEvents(trigger);
			await wait(300);
			leaveEvents(trigger);
			await wait(700);
			expect(trigger).toHaveAttribute("aria-expanded", "false");

			hoverEvents(trigger);
			clickEvents(trigger);
			await wait(100);

			expect(document.activeElement).toBe(getByText("Item A").closest("a"));
		});

		it("keeps focus off a link trigger clicked after a hover open and close", async () => {
			const { getByText } = renderLink();
			await wait();

			const trigger = getByText("Learn");
			hoverEvents(trigger);
			await wait(300);
			leaveEvents(trigger);
			await wait(700);

			hoverEvents(trigger);
			await wait(20);
			clickEvents(trigger);
			await wait(100);

			expect(document.activeElement).not.toBe(trigger);
			expect(document.activeElement).toBe(getByText("Item A").closest("a"));
		});

		it("moves focus to the first item when a link trigger is hovered, left, then clicked before the hover delay", async () => {
			const { getByText } = renderLink();
			await wait();

			const trigger = getByText("Learn");
			hoverEvents(trigger);
			leaveEvents(trigger);
			await wait(20);
			hoverEvents(trigger);
			trigger.dispatchEvent(
				new PointerEvent("pointerdown", {
					pointerType: "mouse",
					button: 0,
					bubbles: true,
				}),
			);
			trigger.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
			trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
			await wait(500);

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(document.activeElement).toBe(getByText("Item A").closest("a"));
		});

		it("moves focus to the first item when a button trigger is clicked before the hover delay", async () => {
			const { getByText } = renderTwo();
			await wait();

			const trigger = getByText("Learn");
			hoverEvents(trigger);
			clickEvents(trigger);
			await wait(300);

			expect(document.activeElement).toBe(getByText("Item A").closest("a"));
		});

		it("moves focus into the content on Enter after a hover open", async () => {
			const { getByText } = renderTwo();
			await wait();

			const trigger = getByText("Learn");
			await hover(trigger);
			expect(document.activeElement).not.toBe(trigger);

			trigger.focus();
			trigger.dispatchEvent(
				new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
			);
			await wait(150);

			expect(document.activeElement).toBe(getByText("Item A").closest("a"));
		});

		it("returns focus to the trigger when an item is clicked after a hover open", async () => {
			const { getByText } = renderTwo();
			await wait();

			const trigger = getByText("Learn");
			hoverEvents(trigger);
			await wait(150);

			const item = getByText("Item A").closest("a")!;
			item.focus();
			clickEvents(item);
			await wait(150);

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(document.activeElement).toBe(trigger);
		});

		it("does not move focus into the content on Tab after a hover open", async () => {
			const { getByText } = renderTwo();
			await wait();

			const trigger = getByText("Learn");
			await hover(trigger);
			trigger.focus();
			trigger.dispatchEvent(
				new KeyboardEvent("keydown", { key: "Tab", bubbles: true }),
			);
			await wait(150);

			expect(document.activeElement).toBe(trigger);
		});

		it("focuses the last item on ArrowUp after a hover open", async () => {
			const { getByText } = render(() => (
				<NavigationMenu.Root delayDuration={50}>
					<NavigationMenu.Menu value="learn">
						<NavigationMenu.Trigger>Learn</NavigationMenu.Trigger>
						<NavigationMenu.Portal>
							<NavigationMenu.Content>
								<NavigationMenu.Item href="#a">
									<NavigationMenu.ItemLabel>Item A</NavigationMenu.ItemLabel>
								</NavigationMenu.Item>
								<NavigationMenu.Item href="#c">
									<NavigationMenu.ItemLabel>Item C</NavigationMenu.ItemLabel>
								</NavigationMenu.Item>
							</NavigationMenu.Content>
						</NavigationMenu.Portal>
					</NavigationMenu.Menu>
					<NavigationMenu.Viewport />
				</NavigationMenu.Root>
			));
			await wait();

			const trigger = getByText("Learn");
			await hover(trigger);
			trigger.focus();
			trigger.dispatchEvent(
				new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
			);
			await wait(150);

			expect(document.activeElement).toBe(getByText("Item C").closest("a"));
		});

		it("moves focus into the next menu on ArrowRight after a hover open", async () => {
			const { getByText } = renderTwo();
			await wait();

			await hover(getByText("Learn"));
			const itemA = getByText("Item A").closest("a")!;
			itemA.focus();
			itemA.dispatchEvent(
				new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
			);
			await wait(150);

			expect(document.activeElement).toBe(getByText("Item B").closest("a"));
		});

		it("does not take focus from outside or the trigger when hovering a disabled item after a hover open", async () => {
			const { getByText, getByTestId } = render(() => (
				<>
					<input data-testid="outside" />
					<NavigationMenu.Root delayDuration={50}>
						<NavigationMenu.Menu value="learn">
							<NavigationMenu.Trigger>Learn</NavigationMenu.Trigger>
							<NavigationMenu.Portal>
								<NavigationMenu.Content>
									<NavigationMenu.Item disabled>
										<NavigationMenu.ItemLabel>
											Disabled
										</NavigationMenu.ItemLabel>
									</NavigationMenu.Item>
								</NavigationMenu.Content>
							</NavigationMenu.Portal>
						</NavigationMenu.Menu>
						<NavigationMenu.Viewport />
					</NavigationMenu.Root>
				</>
			));
			await wait();

			const trigger = getByText("Learn");
			const outside = getByTestId("outside");
			outside.focus();
			await hover(trigger);

			const disabledItem = getByText("Disabled").closest("[role='menuitem']")!;
			fireEvent(
				disabledItem,
				createPointerEvent("pointermove", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await wait();
			expect(document.activeElement).toBe(outside);

			trigger.focus();
			fireEvent(
				disabledItem,
				createPointerEvent("pointermove", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await wait();
			expect(document.activeElement).toBe(trigger);
		});
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			render(() => (
				<NavigationMenu.Root defaultValue="learn" autoFocusMenu {...extra}>
					<NavigationMenu.Menu value="learn" {...extra}>
						<NavigationMenu.Trigger {...extra}>
							Learn
							<NavigationMenu.Icon {...extra} />
						</NavigationMenu.Trigger>
						<NavigationMenu.Portal {...extra}>
							<NavigationMenu.Content {...extra}>
								<NavigationMenu.Item href="#a" {...extra}>
									<NavigationMenu.ItemLabel {...extra}>
										Item
									</NavigationMenu.ItemLabel>
									<NavigationMenu.ItemDescription {...extra}>
										Description
									</NavigationMenu.ItemDescription>
								</NavigationMenu.Item>
							</NavigationMenu.Content>
						</NavigationMenu.Portal>
					</NavigationMenu.Menu>
					<NavigationMenu.Menu value="other" {...extra}>
						<NavigationMenu.Trigger {...extra}>Other</NavigationMenu.Trigger>
					</NavigationMenu.Menu>
					<NavigationMenu.Viewport {...extra}>
						<NavigationMenu.Arrow {...extra} />
					</NavigationMenu.Viewport>
				</NavigationMenu.Root>
			));
			await wait();

			expect(document.body.querySelectorAll("[data-extra]")).toHaveLength(10);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	describe("closeOnSelect", () => {
		const renderMenu = (closeOnSelect?: boolean) =>
			render(() => (
				<NavigationMenu.Root>
					<NavigationMenu.Menu value="learn">
						<NavigationMenu.Trigger>Learn</NavigationMenu.Trigger>
						<NavigationMenu.Portal>
							<NavigationMenu.Content>
								<NavigationMenu.Item closeOnSelect={closeOnSelect ?? true}>
									Item
								</NavigationMenu.Item>
							</NavigationMenu.Content>
						</NavigationMenu.Portal>
					</NavigationMenu.Menu>
					<NavigationMenu.Viewport data-testid="viewport" />
				</NavigationMenu.Root>
			));

		it("closes when an item is clicked, with the pointer still over it", async () => {
			const user = userEvent.setup();
			const { getByText, getByTestId, queryByTestId } = renderMenu();

			await user.click(getByText("Learn"));
			await wait();
			expect(getByTestId("viewport")).toBeInTheDocument();

			await user.click(getByText("Item"));
			await wait();
			expect(queryByTestId("viewport")).not.toBeInTheDocument();
		});

		it("closes when an item is selected with the keyboard", async () => {
			const user = userEvent.setup();
			const { getByTestId, queryByTestId } = renderMenu();

			await user.tab();
			await user.keyboard("{Enter}");
			await wait();
			expect(getByTestId("viewport")).toBeInTheDocument();

			await user.keyboard("{Enter}");
			await wait();
			expect(queryByTestId("viewport")).not.toBeInTheDocument();
		});

		it("returns focus to the trigger without scrolling back to it", async () => {
			const user = userEvent.setup();
			const { getByText } = renderMenu();

			await user.click(getByText("Learn"));
			await wait();
			const focus = vi.spyOn(getByText("Learn"), "focus");

			await user.click(getByText("Item"));
			await wait();
			expect(getByText("Learn")).toHaveFocus();
			expect(focus).toHaveBeenCalled();
			for (const [options] of focus.mock.calls) {
				expect(options).toEqual({ preventScroll: true });
			}
		});

		describe("with touch", () => {
			const tapWithoutClick = async (result: ReturnType<typeof renderMenu>) => {
				await userEvent.setup().click(result.getByText("Learn"));
				await wait();

				const item = result.getByText("Item");
				for (const type of ["pointerdown", "pointerup"] as const) {
					fireEvent(
						item,
						createPointerEvent(type, {
							pointerId: 1,
							pointerType: "touch",
							button: 0,
						}),
					);
				}
				await wait(50);
				return item;
			};

			it("stays open until the tap's click arrives", async () => {
				const result = renderMenu();
				const item = await tapWithoutClick(result);
				expect(result.getByTestId("viewport")).toBeInTheDocument();

				fireEvent.click(item, { detail: 1 });
				await wait();
				expect(result.queryByTestId("viewport")).not.toBeInTheDocument();
			});

			it("stays open when it was closed and reopened after the tap", async () => {
				const [value, setValue] = createSignal<string | null | undefined>();
				const { getByText, getByTestId } = render(() => (
					<NavigationMenu.Root value={value()} onValueChange={setValue}>
						<NavigationMenu.Menu value="learn">
							<NavigationMenu.Trigger>Learn</NavigationMenu.Trigger>
							<NavigationMenu.Portal>
								<NavigationMenu.Content>
									<NavigationMenu.Item onSelect={() => setValue(undefined)}>
										Item
									</NavigationMenu.Item>
								</NavigationMenu.Content>
							</NavigationMenu.Portal>
						</NavigationMenu.Menu>
						<NavigationMenu.Viewport data-testid="viewport" />
					</NavigationMenu.Root>
				));
				await userEvent.setup().click(getByText("Learn"));
				await wait();

				fireEvent(
					getByText("Item"),
					createPointerEvent("pointerup", {
						pointerId: 1,
						pointerType: "touch",
						button: 0,
					}),
				);
				await wait(50);
				expect(getByText("Learn")).toHaveAttribute("aria-expanded", "false");

				await userEvent.setup().click(getByText("Learn"));
				await wait(550);
				expect(getByText("Learn")).toHaveAttribute("aria-expanded", "true");
				expect(getByTestId("viewport")).toHaveAttribute("data-expanded");
			});

			it("closes when no click follows the tap", async () => {
				const result = renderMenu();
				await tapWithoutClick(result);
				await wait(500);
				expect(result.queryByTestId("viewport")).not.toBeInTheDocument();
			});
		});

		it("keeps another menu open when onSelect switches to it", async () => {
			const user = userEvent.setup();
			const [value, setValue] = createSignal<string | null | undefined>();
			const { getByText, getByTestId } = render(() => (
				<NavigationMenu.Root value={value()} onValueChange={setValue}>
					<NavigationMenu.Menu value="learn">
						<NavigationMenu.Trigger>Learn</NavigationMenu.Trigger>
						<NavigationMenu.Portal>
							<NavigationMenu.Content>
								<NavigationMenu.Item onSelect={() => setValue("more")}>
									Go to More
								</NavigationMenu.Item>
							</NavigationMenu.Content>
						</NavigationMenu.Portal>
					</NavigationMenu.Menu>
					<NavigationMenu.Menu value="more">
						<NavigationMenu.Trigger>More</NavigationMenu.Trigger>
						<NavigationMenu.Portal>
							<NavigationMenu.Content>
								<NavigationMenu.Item>More item</NavigationMenu.Item>
							</NavigationMenu.Content>
						</NavigationMenu.Portal>
					</NavigationMenu.Menu>
					<NavigationMenu.Viewport data-testid="viewport" />
				</NavigationMenu.Root>
			));
			await user.click(getByText("Learn"));
			await wait();
			await user.click(getByText("Go to More"));
			await wait(50);

			expect(getByText("More item")).toBeInTheDocument();
			expect(getByTestId("viewport")).toHaveAttribute("data-expanded");
		});

		it("stays open when closeOnSelect is false", async () => {
			const user = userEvent.setup();
			const { getByText, getByTestId } = renderMenu(false);

			await user.click(getByText("Learn"));
			await wait();
			await user.click(getByText("Item"));
			await wait();
			expect(getByTestId("viewport")).toBeInTheDocument();
		});
	});

	describe("reactivity", () => {
		// Other relays (popper sizing, content motion, menu force mount) are
		// outside this check: only the menu open state and the viewport
		// expanded/show state are.
		const openStateRelays = (messages: string[]) =>
			messages.filter((message) =>
				/(writing|wrote) "(computed|expanded|show|triggerRef)"/.test(message),
			);

		const ui = (value: () => string | undefined, onValueChange: any) => (
			<NavigationMenu.Root
				value={value()}
				onValueChange={onValueChange}
				autoFocusMenu
			>
				<NavigationMenu.Menu value="learn">
					<NavigationMenu.Trigger>Learn</NavigationMenu.Trigger>
					<NavigationMenu.Portal>
						<NavigationMenu.Content>learn content</NavigationMenu.Content>
					</NavigationMenu.Portal>
				</NavigationMenu.Menu>
				<NavigationMenu.Menu value="other">
					<NavigationMenu.Trigger>Other</NavigationMenu.Trigger>
					<NavigationMenu.Portal>
						<NavigationMenu.Content>other content</NavigationMenu.Content>
					</NavigationMenu.Portal>
				</NavigationMenu.Menu>
				<NavigationMenu.Viewport data-testid="viewport" />
			</NavigationMenu.Root>
		);

		it("mounts an open menu without relaying its open state through effects", async () => {
			const [value, setValue] = createSignal<string | undefined>("learn");
			const diagnostics = captureReactivityDiagnostics();

			try {
				const { getByText, getByTestId } = render(() => ui(value, setValue));
				await wait();

				expect(getByText("Learn")).toHaveAttribute("aria-expanded", "true");
				expect(getByTestId("viewport")).toHaveAttribute("data-expanded");
				expect(openStateRelays(diagnostics.messages())).toEqual([]);
			} finally {
				diagnostics.stop();
			}
		});

		it("follows a value change without relaying the open state through effects", async () => {
			const [value, setValue] = createSignal<string | undefined>("learn");

			const { getByText, queryByTestId } = render(() => ui(value, setValue));
			await wait();

			const diagnostics = captureReactivityDiagnostics();

			try {
				setValue("other");
				await wait();

				expect(getByText("Learn")).toHaveAttribute("aria-expanded", "false");
				expect(getByText("Other")).toHaveAttribute("aria-expanded", "true");

				setValue(undefined);
				await wait();

				expect(getByText("Other")).toHaveAttribute("aria-expanded", "false");
				expect(queryByTestId("viewport")).not.toBeInTheDocument();
				expect(openStateRelays(diagnostics.messages())).toEqual([]);
			} finally {
				diagnostics.stop();
			}
		});
	});
});
