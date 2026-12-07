import { installAnimationsMock } from "@kobalte/tests";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, type DiagnosticEvent, OBSERVE } from "solid-js";
import { attribution } from "solid-js/attribution";
import { vi } from "vitest";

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
