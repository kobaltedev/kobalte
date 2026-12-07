import { fireEvent, render, screen } from "@solidjs/testing-library";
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
});
