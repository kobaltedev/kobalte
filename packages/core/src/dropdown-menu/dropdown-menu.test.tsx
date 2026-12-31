import {
	captureReactivityDiagnostics,
	captureReruns,
	createPointerEvent,
	installAnimationsMock,
	installPointerEvent,
} from "@kobalte/tests";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, type DiagnosticEvent, OBSERVE } from "solid-js";
import { attribution } from "solid-js/attribution";
import { vi } from "vitest";

import * as Dialog from "../dialog/index.tsx";
import * as Popover from "../popover/index.tsx";
import * as Select from "../select/index.tsx";
import * as DropdownMenu from ".";

/** Settle pending mounts, then the deferred autofocus timers, then their effects. */
async function flush() {
	await Promise.resolve();
	vi.runAllTimers();
	await Promise.resolve();
}

describe("DropdownMenu", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	it("returns focus to the sub trigger when its submenu closes with ArrowLeft", async () => {
		render(() => (
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content>
						<DropdownMenu.Item>Expelliarmus</DropdownMenu.Item>
						<DropdownMenu.Sub>
							<DropdownMenu.SubTrigger>More</DropdownMenu.SubTrigger>
							<DropdownMenu.Portal>
								<DropdownMenu.SubContent>
									<DropdownMenu.Item>Lumos</DropdownMenu.Item>
								</DropdownMenu.SubContent>
							</DropdownMenu.Portal>
						</DropdownMenu.Sub>
						<DropdownMenu.Item>Nox</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		));

		const trigger = screen.getByText("Spells");

		fireEvent.keyDown(trigger, { key: "ArrowDown" });
		await flush();

		expect(document.activeElement).toBe(screen.getByText("Expelliarmus"));

		fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
		await flush();

		const more = screen.getByText("More");
		expect(document.activeElement).toBe(more);

		fireEvent.keyDown(more, { key: "ArrowRight" });
		await flush();

		expect(document.activeElement).toBe(screen.getByText("Lumos"));

		fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
		await flush();

		expect(document.activeElement).toBe(more);
	});

	it("only recomputes the dataset of items whose highlight changes (#829)", async () => {
		// Between losing and regaining the highlight, an item sees one focus move
		// per other item but one, and the diagnostic needs 4 equivalent outputs
		// in a row, so the list needs at least 6 items.
		const spells = ["Accio", "Lumos", "Nox", "Reparo", "Stupefy", "Tergeo"];

		render(() => (
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content>
						{spells.map((spell) => (
							<DropdownMenu.Item data-testid={spell} closeOnSelect={false}>
								<DropdownMenu.ItemLabel>{spell}</DropdownMenu.ItemLabel>
							</DropdownMenu.Item>
						))}
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		));

		fireEvent.keyDown(screen.getByText("Spells"), { key: "ArrowDown" });
		await flush();

		expect(document.activeElement).toBe(screen.getByTestId("Accio"));

		const diagnostics = captureReactivityDiagnostics({
			codes: ["UNSTABLE_MEMO_OUTPUT"],
		});

		try {
			// Wrap around the whole list twice.
			for (let step = 1; step <= spells.length * 2; step++) {
				fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
				await flush();

				const highlighted = spells[step % spells.length];

				expect(document.activeElement).toBe(screen.getByTestId(highlighted));

				for (const spell of spells) {
					const expected = spell === highlighted ? "" : null;

					expect(
						screen.getByTestId(spell).getAttribute("data-highlighted"),
					).toBe(expected);
					expect(screen.getByText(spell).getAttribute("data-highlighted")).toBe(
						expected,
					);
				}
			}

			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it("only reruns the sub triggers whose highlight changes on a focus move", async () => {
		const spells = ["Accio", "Lumos", "Nox", "Reparo", "Stupefy", "Tergeo"];

		render(() => (
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content>
						{spells.map((spell) => (
							<DropdownMenu.Sub>
								<DropdownMenu.SubTrigger data-testid={spell}>
									{spell}
								</DropdownMenu.SubTrigger>
								<DropdownMenu.Portal>
									<DropdownMenu.SubContent>
										<DropdownMenu.Item>{spell} item</DropdownMenu.Item>
									</DropdownMenu.SubContent>
								</DropdownMenu.Portal>
							</DropdownMenu.Sub>
						))}
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		));

		fireEvent.keyDown(screen.getByText("Spells"), { key: "ArrowDown" });
		await flush();

		expect(document.activeElement).toBe(screen.getByTestId("Accio"));

		// The effect applying each sub trigger's props to its element.
		const reruns = captureReruns({ nodeName: /\.spread$/ });

		try {
			// Wrap around the whole list twice.
			for (let step = 1; step <= spells.length * 2; step++) {
				reruns.clear();

				fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
				await flush();

				const highlighted = spells[step % spells.length];

				expect(document.activeElement).toBe(screen.getByTestId(highlighted));

				for (const spell of spells) {
					expect(
						screen.getByTestId(spell).getAttribute("data-highlighted"),
					).toBe(spell === highlighted ? "" : null);
				}

				// Only the sub trigger losing and the one gaining the highlight.
				expect(reruns.nodes()).toHaveLength(2);
			}
		} finally {
			reruns.stop();
		}
	});

	it("registers items without relaying writes through their refs (#824)", async () => {
		// The relay findings come from the attribution engine, so enable it for
		// this test and capture the diagnostics channel.
		const release = attribution.enable({ log: false });
		const capture = OBSERVE!.diagnostics.capture();
		let events: DiagnosticEvent[];

		try {
			render(() => (
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
					<DropdownMenu.Portal>
						<DropdownMenu.Content>
							<DropdownMenu.Item>Expelliarmus</DropdownMenu.Item>
							<DropdownMenu.Sub>
								<DropdownMenu.SubTrigger>More</DropdownMenu.SubTrigger>
								<DropdownMenu.Portal>
									<DropdownMenu.SubContent>
										<DropdownMenu.Item>
											<DropdownMenu.ItemLabel>Lumos</DropdownMenu.ItemLabel>
										</DropdownMenu.Item>
									</DropdownMenu.SubContent>
								</DropdownMenu.Portal>
							</DropdownMenu.Sub>
							<DropdownMenu.Item>Nox</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu.Root>
			));

			fireEvent.keyDown(screen.getByText("Spells"), { key: "ArrowDown" });
			await flush();

			expect(document.activeElement).toBe(screen.getByText("Expelliarmus"));

			// Typeahead still matches the text content of items and sub triggers.
			fireEvent.keyDown(document.activeElement!, { key: "n" });
			await flush();

			expect(document.activeElement).toBe(screen.getByText("Nox"));

			fireEvent.keyDown(document.activeElement!, { key: "m" });
			await flush();

			const more = screen.getByText("More");
			expect(document.activeElement).toBe(more);

			fireEvent.keyDown(more, { key: "ArrowRight" });
			await flush();

			expect(document.activeElement).toBe(
				screen.getByText("Lumos").closest("[role=menuitem]"),
			);
		} finally {
			events = capture.stop();
			release();
		}

		const relays = events.filter(
			(event) =>
				(event.code === "EFFECT_WRITES_OWN_SOURCE" ||
					event.code === "EFFECT_RELAY_TEAR") &&
				// The focused key reset in `createListState` is tracked in #828.
				!event.message.includes(
					're-ran because of its own write: it wrote "focusedKey"',
				),
		);

		expect(relays.map((event) => event.message)).toEqual([]);
	});

	it("takes a modal menu's trigger out of the tab order while it is open", async () => {
		render(() => (
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content>
						<DropdownMenu.Item>Lumos</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		));

		const trigger = screen.getByText("Spells");
		expect(trigger.hasAttribute("tabindex")).toBe(false);

		fireEvent.keyDown(trigger, { key: "ArrowDown" });
		await flush();

		expect(trigger.getAttribute("tabindex")).toBe("-1");

		fireEvent.keyDown(document.activeElement!, { key: "Escape" });
		await flush();

		expect(trigger.hasAttribute("tabindex")).toBe(false);
		expect(document.activeElement).toBe(trigger);
	});

	it("keeps a non-modal menu's trigger in the tab order while it is open", async () => {
		render(() => (
			<DropdownMenu.Root modal={false}>
				<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content>
						<DropdownMenu.Item>Lumos</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		));

		const trigger = screen.getByText("Spells");

		fireEvent.keyDown(trigger, { key: "ArrowDown" });
		await flush();

		expect(trigger.hasAttribute("tabindex")).toBe(false);
	});

	describe("item activation", () => {
		const renderMenu = (onSelect: () => void, disabled = false) => {
			render(() => (
				<DropdownMenu.Root defaultOpen>
					<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
					<DropdownMenu.Portal>
						<DropdownMenu.Content>
							<DropdownMenu.Item onSelect={onSelect} disabled={disabled}>
								Lumos
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu.Root>
			));
		};

		it("selects an item on a click with no pointer or keyboard events before it", async () => {
			const onSelect = vi.fn();
			renderMenu(onSelect);
			await flush();

			// What a screen reader's default action or `element.click()` sends.
			fireEvent.click(screen.getByText("Lumos"), { detail: 0 });
			await flush();
			await flush();

			expect(onSelect).toHaveBeenCalledTimes(1);
			expect(screen.queryByText("Lumos")).not.toBeInTheDocument();
		});

		it("selects a disabled item never", async () => {
			const onSelect = vi.fn();
			renderMenu(onSelect, true);
			await flush();

			fireEvent.click(screen.getByText("Lumos"), { detail: 0 });
			await flush();

			expect(onSelect).not.toHaveBeenCalled();
		});

		it("selects once for a pointer click", async () => {
			const onSelect = vi.fn();
			renderMenu(onSelect);
			await flush();

			const item = screen.getByText("Lumos");
			fireEvent.pointerUp(item, { button: 0 });
			fireEvent.click(item, { detail: 1 });
			await flush();

			expect(onSelect).toHaveBeenCalledTimes(1);
		});

		it("selects once when a key press is followed by the click it produces", async () => {
			const onSelect = vi.fn();
			renderMenu(onSelect);
			await flush();

			const item = screen.getByText("Lumos");
			fireEvent.keyDown(item, { key: "Enter" });
			fireEvent.click(item, { detail: 0 });
			await flush();

			expect(onSelect).toHaveBeenCalledTimes(1);
		});
	});

	describe("item rendered as a link (#859)", () => {
		const renderLinkMenu = (onSelect: () => void, onClick: () => void) => {
			render(() => (
				<DropdownMenu.Root defaultOpen>
					<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
					<DropdownMenu.Portal>
						<DropdownMenu.Content>
							<DropdownMenu.Item
								as="a"
								href="#settings"
								onSelect={onSelect}
								onClick={onClick}
							>
								Settings
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu.Root>
			));
		};

		it("activates the link when Space selects the item", async () => {
			const onSelect = vi.fn();
			const onClick = vi.fn();
			renderLinkMenu(onSelect, onClick);
			await flush();

			const item = screen.getByText("Settings");
			fireEvent.keyDown(item, { key: " " });
			fireEvent.keyUp(item, { key: " " });
			await flush();

			expect(onSelect).toHaveBeenCalledTimes(1);
			expect(onClick).toHaveBeenCalledTimes(1);
		});

		it("leaves Enter to the link's own activation", async () => {
			const onSelect = vi.fn();
			const onClick = vi.fn();
			renderLinkMenu(onSelect, onClick);
			await flush();

			const item = screen.getByText("Settings");
			fireEvent.keyDown(item, { key: "Enter" });
			// The click a browser sends for Enter on a link.
			fireEvent.click(item, { detail: 0 });
			await flush();

			expect(onSelect).toHaveBeenCalledTimes(1);
			expect(onClick).toHaveBeenCalledTimes(1);
		});
	});

	describe("focus after the focus trap's initial focus (#822)", () => {
		/**
		 * Advance one frame at a time, settling microtasks in between as a browser
		 * does, until past the double `requestAnimationFrame` the focus trap waits
		 * for before its initial focus. `vi.runAllTimers()` would run the list auto
		 * focus and the trap in one synchronous pass, which hides the bug.
		 */
		async function frames() {
			for (let frame = 0; frame < 4; frame++) {
				await Promise.resolve();
				vi.advanceTimersByTime(16);
				await Promise.resolve();
			}
		}

		/** Open the menu from a focused trigger, as a keyboard user does after tabbing to it. */
		function openWith(key: string) {
			const trigger = screen.getByText("Spells");
			trigger.focus();
			fireEvent.keyDown(trigger, { key });
		}

		it("keeps focus on the first item after a keyboard open, so Enter selects it", async () => {
			const onSelect = vi.fn();

			render(() => (
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
					<DropdownMenu.Portal>
						<DropdownMenu.Content>
							<DropdownMenu.Item onSelect={onSelect}>
								Expelliarmus
							</DropdownMenu.Item>
							<DropdownMenu.Item>Lumos</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu.Root>
			));

			openWith("ArrowDown");
			await frames();

			const item = screen.getByText("Expelliarmus");
			expect(document.activeElement).toBe(item);
			expect(item.getAttribute("data-highlighted")).toBe("");

			fireEvent.keyDown(item, { key: "Enter" });
			fireEvent.keyUp(item, { key: "Enter" });
			await flush();

			expect(onSelect).toHaveBeenCalledTimes(1);
		});

		it("keeps focus on the last item after an ArrowUp open", async () => {
			render(() => (
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
					<DropdownMenu.Portal>
						<DropdownMenu.Content>
							<DropdownMenu.Item>Expelliarmus</DropdownMenu.Item>
							<DropdownMenu.Item>Lumos</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu.Root>
			));

			openWith("ArrowUp");
			await frames();

			expect(document.activeElement).toBe(screen.getByText("Lumos"));
		});

		it("keeps focus on a sub trigger in the first row, so ArrowRight opens its submenu", async () => {
			render(() => (
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
					<DropdownMenu.Portal>
						<DropdownMenu.Content>
							<DropdownMenu.Sub>
								<DropdownMenu.SubTrigger>More</DropdownMenu.SubTrigger>
								<DropdownMenu.Portal>
									<DropdownMenu.SubContent>
										<DropdownMenu.Item>Lumos</DropdownMenu.Item>
									</DropdownMenu.SubContent>
								</DropdownMenu.Portal>
							</DropdownMenu.Sub>
							<DropdownMenu.Item>Nox</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu.Root>
			));

			openWith("ArrowDown");
			await frames();

			const more = screen.getByText("More");
			expect(document.activeElement).toBe(more);

			fireEvent.keyDown(more, { key: "ArrowRight" });
			await frames();

			expect(document.activeElement).toBe(screen.getByText("Lumos"));
		});

		it("still focuses the content after a pointer open", async () => {
			render(() => (
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
					<DropdownMenu.Portal>
						<DropdownMenu.Content data-testid="content">
							<DropdownMenu.Item>Expelliarmus</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu.Root>
			));

			fireEvent.pointerDown(screen.getByText("Spells"), {
				button: 0,
				pointerType: "mouse",
			});
			await frames();

			expect(document.activeElement).toBe(screen.getByTestId("content"));
		});

		it("still calls onOpenAutoFocus once after a keyboard open", async () => {
			const onOpenAutoFocus = vi.fn();

			render(() => (
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
					<DropdownMenu.Portal>
						<DropdownMenu.Content onOpenAutoFocus={onOpenAutoFocus}>
							<DropdownMenu.Item>Expelliarmus</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu.Root>
			));

			openWith("ArrowDown");
			await frames();

			expect(onOpenAutoFocus).toHaveBeenCalledTimes(1);
			expect(document.activeElement).toBe(screen.getByText("Expelliarmus"));
		});
	});

	describe("focus on close", () => {
		const renderMenu = (props: {
			onSelect?: () => void;
			onCloseAutoFocus?: (e: Event) => void;
		}) => {
			const [isDialogOpen, setIsDialogOpen] = createSignal(false);

			render(() => (
				<>
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
						<DropdownMenu.Portal>
							<DropdownMenu.Content onCloseAutoFocus={props.onCloseAutoFocus}>
								<DropdownMenu.Item
									onSelect={() =>
										props.onSelect ? props.onSelect() : setIsDialogOpen(true)
									}
								>
									Rename
								</DropdownMenu.Item>
								<DropdownMenu.Sub>
									<DropdownMenu.SubTrigger>More</DropdownMenu.SubTrigger>
									<DropdownMenu.Portal>
										<DropdownMenu.SubContent>
											<DropdownMenu.Item>Copy</DropdownMenu.Item>
										</DropdownMenu.SubContent>
									</DropdownMenu.Portal>
								</DropdownMenu.Sub>
							</DropdownMenu.Content>
						</DropdownMenu.Portal>
					</DropdownMenu.Root>
					<Dialog.Root open={isDialogOpen()} onOpenChange={setIsDialogOpen}>
						<Dialog.Portal>
							<Dialog.Content>
								<button type="button">Save</button>
							</Dialog.Content>
						</Dialog.Portal>
					</Dialog.Root>
					<input data-testid="input" />
				</>
			));
		};

		const press = async (key: string) => {
			fireEvent.keyDown(document.activeElement!, { key });
			// Closing, and then restoring focus after paint, each take a flush.
			await flush();
			await flush();
			await flush();
		};

		const openMenu = async () => {
			screen.getByText("Actions").focus();
			await press("Enter");
			expect(document.activeElement).toBe(screen.getByText("Rename"));
		};

		it("keeps focus in a dialog opened by an item", async () => {
			renderMenu({});
			await openMenu();
			await press("Enter");

			expect(screen.queryByRole("menu")).toBeNull();
			expect(document.activeElement).toBe(screen.getByText("Save"));
		});

		it("keeps focus where onSelect moved it", async () => {
			renderMenu({ onSelect: () => screen.getByTestId("input").focus() });
			await openMenu();
			await press("Enter");

			expect(screen.queryByRole("menu")).toBeNull();
			expect(document.activeElement).toBe(screen.getByTestId("input"));
		});

		it("returns focus to the trigger after a plain item or a submenu item", async () => {
			renderMenu({ onSelect: () => {} });
			await openMenu();
			await press("Enter");
			expect(document.activeElement).toBe(screen.getByText("Actions"));

			await openMenu();
			await press("ArrowDown");
			await press("ArrowRight");
			expect(document.activeElement).toBe(screen.getByText("Copy"));
			await press("Enter");
			expect(screen.queryByRole("menu")).toBeNull();
			expect(document.activeElement).toBe(screen.getByText("Actions"));
		});

		it("does not focus the trigger when onCloseAutoFocus is prevented", async () => {
			renderMenu({
				onSelect: () => {},
				onCloseAutoFocus: (e) => e.preventDefault(),
			});
			await openMenu();
			await press("Enter");

			expect(screen.queryByRole("menu")).toBeNull();
			expect(document.activeElement).not.toBe(screen.getByText("Actions"));
		});
	});

	it("does not log STRICT_READ_UNTRACKED for a reactive placement", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const [placement] = createSignal<"top" | "bottom">("top");

		render(() => (
			<DropdownMenu.Root placement={placement()}>
				<DropdownMenu.Trigger>trigger</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content>
						<DropdownMenu.Item>item</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		));

		const strict = warn.mock.calls
			.map((c) => c.join(" "))
			.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

		expect(strict).toEqual([]);
		warn.mockRestore();
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			render(() => (
				<DropdownMenu.Root defaultOpen {...extra}>
					<DropdownMenu.Trigger {...extra}>
						Open
						<DropdownMenu.Icon {...extra} />
					</DropdownMenu.Trigger>
					<DropdownMenu.Portal {...extra}>
						<DropdownMenu.Content {...extra}>
							<DropdownMenu.Arrow {...extra} />
							<DropdownMenu.Group {...extra}>
								<DropdownMenu.GroupLabel {...extra}>
									Group
								</DropdownMenu.GroupLabel>
								<DropdownMenu.Item {...extra}>
									<DropdownMenu.ItemLabel {...extra}>
										Item
									</DropdownMenu.ItemLabel>
									<DropdownMenu.ItemDescription {...extra}>
										Description
									</DropdownMenu.ItemDescription>
								</DropdownMenu.Item>
							</DropdownMenu.Group>
							<DropdownMenu.Separator {...extra} />
							<DropdownMenu.CheckboxItem defaultChecked {...extra}>
								<DropdownMenu.ItemIndicator {...extra} />
								Checkbox
							</DropdownMenu.CheckboxItem>
							<DropdownMenu.RadioGroup defaultValue="a" {...extra}>
								<DropdownMenu.RadioItem value="a" {...extra}>
									<DropdownMenu.ItemIndicator {...extra} />A
								</DropdownMenu.RadioItem>
							</DropdownMenu.RadioGroup>
							<DropdownMenu.Sub {...extra}>
								<DropdownMenu.SubTrigger {...extra}>
									More
								</DropdownMenu.SubTrigger>
								<DropdownMenu.Portal {...extra}>
									<DropdownMenu.SubContent {...extra}>
										<DropdownMenu.Item {...extra}>Sub item</DropdownMenu.Item>
									</DropdownMenu.SubContent>
								</DropdownMenu.Portal>
							</DropdownMenu.Sub>
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu.Root>
			));

			await flush();

			// Open the submenu so SubContent and its item mount too.
			fireEvent.keyDown(screen.getByText("More"), { key: "ArrowRight" });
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

	it("treats Space as part of an active typeahead search without selecting the focused item", async () => {
		const onSelect = vi.fn();

		render(() => (
			<DropdownMenu.Root open>
				<DropdownMenu.Trigger>Range</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content>
						<DropdownMenu.Item onSelect={onSelect}>Today</DropdownMenu.Item>
						<DropdownMenu.Item onSelect={onSelect}>This week</DropdownMenu.Item>
						<DropdownMenu.Item onSelect={onSelect}>
							This month
						</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		));

		await flush();

		const menu = screen.getByRole("menu");
		const items = screen.getAllByRole("menuitem");
		items[0]!.focus();

		for (const key of ["t", "h", "i", "s", " ", "m"]) {
			fireEvent.keyDown(document.activeElement ?? menu, { key });
			await Promise.resolve();
		}

		expect(onSelect).not.toHaveBeenCalled();
		expect(items[2]).toHaveAttribute("data-highlighted");
		expect(document.activeElement).toBe(items[2]);
	});
});

describe("DropdownMenu - pointer leaving an item", () => {
	installPointerEvent();

	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	const renderMenu = async (isDialogModal: boolean) => {
		const [open, setOpen] = createSignal(false);

		render(() => (
			<>
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
					<DropdownMenu.Portal>
						<DropdownMenu.Content>
							<DropdownMenu.Item
								closeOnSelect={false}
								onSelect={() => setOpen(true)}
							>
								Rename
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu.Root>
				<Dialog.Root modal={isDialogModal} open={open()} onOpenChange={setOpen}>
					<Dialog.Portal>
						<Dialog.Content>
							<button type="button">Save</button>
						</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			</>
		));

		screen.getByText("Actions").focus();
		await press("Enter");
		expect(document.activeElement).toBe(screen.getByText("Rename"));
	};

	const settle = async () => {
		await flush();
		await flush();
		await flush();
	};

	const press = async (key: string) => {
		fireEvent.keyDown(document.activeElement!, { key });
		await settle();
	};

	const leaveItem = async () => {
		fireEvent(
			screen.getByText("Rename"),
			createPointerEvent("pointerleave", {
				pointerId: 1,
				pointerType: "mouse",
			}),
		);
		await settle();
	};

	it("focuses the menu while focus is in it", async () => {
		await renderMenu(true);
		await leaveItem();
		expect(document.activeElement).toBe(screen.getByRole("menu"));
	});

	it("keeps focus in a modal dialog the item opened, so Escape closes it", async () => {
		await renderMenu(true);
		await press("Enter");
		const save = screen.getByText("Save");
		expect(document.activeElement).toBe(save);

		await leaveItem();
		expect(document.activeElement).toBe(save);

		await press("Escape");
		expect(screen.queryByText("Save")).toBeNull();
	});

	it("keeps a non-modal dialog the item opened open and focused", async () => {
		await renderMenu(false);
		await press("Enter");
		const save = screen.getByText("Save");
		save.focus();
		await settle();

		await leaveItem();
		// Not found by role: the open modal menu hides everything outside it.
		expect(screen.queryByText("Save")).not.toBeNull();
		expect(document.activeElement).toBe(save);
	});
});

describe("DropdownMenu exit animation", () => {
	const animations = installAnimationsMock();

	const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

	it("should keep the content mounted until its exit animation finishes", async () => {
		const [open, setOpen] = createSignal(true);

		const { getByTestId, queryByTestId } = render(() => (
			<DropdownMenu.Root open={open()}>
				<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
				<DropdownMenu.Content data-testid="content">
					<DropdownMenu.Item>Lumos</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		));

		const finish = animations.animate(getByTestId("content"));

		setOpen(false);
		await wait();

		expect(queryByTestId("content")).toBeInTheDocument();

		finish();
		await wait();

		expect(queryByTestId("content")).not.toBeInTheDocument();
	});
});

describe("DropdownMenu - portalled child overlay (#766)", () => {
	const wait = (ms = 50) => new Promise((r) => setTimeout(r, ms));

	// A modal menu hides everything outside its content. Overlays portalled out
	// of the menu register with its DismissableLayer and must stay visible.
	function expectVisible(el: Element) {
		expect(el.closest('[aria-hidden="true"]')).toBeNull();
		expect(el.closest("[inert]")).toBeNull();
	}

	it("does not hide a portalled Popover opened inside a modal menu", async () => {
		const diagnostics = captureReactivityDiagnostics();

		try {
			render(() => (
				<>
					<button type="button">outside</button>
					<DropdownMenu.Root open>
						<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
						<DropdownMenu.Portal>
							<DropdownMenu.Content>
								<DropdownMenu.Item>Lumos</DropdownMenu.Item>
								<Popover.Root open>
									<Popover.Trigger>details</Popover.Trigger>
									<Popover.Portal>
										<Popover.Content data-testid="popover">
											Popover body
										</Popover.Content>
									</Popover.Portal>
								</Popover.Root>
							</DropdownMenu.Content>
						</DropdownMenu.Portal>
					</DropdownMenu.Root>
				</>
			));

			// Let the inert sweep run before asserting.
			await wait();

			expectVisible(screen.getByTestId("popover"));
			expectVisible(screen.getByRole("menu"));
			expect(
				screen
					.getByRole("button", { name: "outside", hidden: true })
					.closest('[aria-hidden="true"]'),
			).not.toBeNull();
			expect(document.body).not.toHaveAttribute("aria-hidden");
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it("does not hide a portalled Select listbox opened inside a modal menu", async () => {
		render(() => (
			<DropdownMenu.Root open>
				<DropdownMenu.Trigger>Spells</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content>
						<DropdownMenu.Item>Lumos</DropdownMenu.Item>
						<Select.Root
							open
							options={["One", "Two"]}
							itemComponent={(props) => (
								<Select.Item item={props.item}>
									{props.item.rawValue}
								</Select.Item>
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
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		));

		await wait();

		expectVisible(screen.getByRole("listbox"));
		expectVisible(screen.getByRole("menu"));
	});
});
