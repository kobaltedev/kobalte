import { fireEvent, render, screen } from "@solidjs/testing-library";
import { type DiagnosticEvent, OBSERVE } from "solid-js";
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
});
