import { createPointerEvent } from "@kobalte/tests";
import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as DropdownMenu from "../dropdown-menu/index.tsx";

const firePointer = (element: Element, type: string) =>
	fireEvent(
		element,
		createPointerEvent(type, {
			pointerId: 1,
			pointerType: "mouse",
			clientX: 0,
			clientY: 0,
		}),
	);

async function renderMenu() {
	const [open, setOpen] = createSignal(true);

	render(() => (
		<>
			<button type="button" data-testid="outside">
				Outside
			</button>
			<DropdownMenu.Root
				forceMount
				modal={false}
				open={open()}
				onOpenChange={setOpen}
			>
				<DropdownMenu.Trigger data-testid="parent-trigger">
					Open
				</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content data-testid="content">
						<DropdownMenu.Item data-testid="item">One</DropdownMenu.Item>
						<DropdownMenu.Sub>
							<DropdownMenu.SubTrigger data-testid="sub-trigger">
								More
							</DropdownMenu.SubTrigger>
						</DropdownMenu.Sub>
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		</>
	));

	await Promise.resolve();
	vi.runAllTimers();
	await Promise.resolve();

	return {
		outside: document.querySelector<HTMLElement>("[data-testid=outside]")!,
		trigger: document.querySelector<HTMLElement>(
			"[data-testid=parent-trigger]",
		)!,
		content: document.querySelector<HTMLElement>("[data-testid=content]")!,
		startClosing: async () => {
			setOpen(false);
			flush();
			await Promise.resolve();
		},
		reopen: async () => {
			setOpen(true);
			flush();
			await Promise.resolve();
		},
	};
}

const ITEMS = [
	["an item", "[data-testid=item]"],
	["a sub trigger", "[data-testid=sub-trigger]"],
];

const inContent = (selector: string) =>
	document.querySelector<HTMLElement>(`[data-testid=content] ${selector}`)!;

describe("Pointer events on closing menu content", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		cleanup();
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	it.each(ITEMS)("%s takes the focus while open", async (_name, selector) => {
		await renderMenu();
		const element = inContent(selector);

		await firePointer(element, "pointermove");

		expect(document.activeElement).toBe(element);
	});

	it.each(ITEMS)(
		"%s leaves the focus alone once closed",
		async (_name, selector) => {
			const { outside, startClosing } = await renderMenu();
			const element = inContent(selector);

			await startClosing();
			vi.runAllTimers();
			await Promise.resolve();
			expect(element.isConnected).toBe(true);
			outside.focus();

			await firePointer(element, "pointermove");
			await firePointer(element, "pointerleave");

			expect(document.activeElement).toBe(outside);
		},
	);

	it("a sub trigger still cancels its pending open once closed", async () => {
		const { startClosing } = await renderMenu();
		const subTrigger = inContent("[data-testid=sub-trigger]");

		await firePointer(subTrigger, "pointermove");
		await startClosing();
		await firePointer(subTrigger, "pointerleave");
		vi.runAllTimers();
		await Promise.resolve();

		expect(subTrigger.isConnected).toBe(true);
		expect(subTrigger).not.toHaveAttribute("aria-expanded", "true");
	});

	it("a sub trigger does not open after the parent closes without pointerleave", async () => {
		const { startClosing } = await renderMenu();
		const subTrigger = inContent("[data-testid=sub-trigger]");

		await firePointer(subTrigger, "pointermove");
		await startClosing();
		vi.runAllTimers();
		await Promise.resolve();

		expect(subTrigger.isConnected).toBe(true);
		expect(subTrigger).not.toHaveAttribute("aria-expanded", "true");
	});

	it("a sub trigger cancels its pending open when the parent closes and reopens without pointerleave", async () => {
		const { trigger, content, startClosing, reopen } = await renderMenu();
		const subTrigger = inContent("[data-testid=sub-trigger]");

		expect(trigger).toHaveAttribute("aria-expanded", "true");

		await firePointer(subTrigger, "pointermove");
		await startClosing();

		expect(trigger).toHaveAttribute("aria-expanded", "false");
		expect(content).toHaveAttribute("data-closed");

		await reopen();

		expect(trigger).toHaveAttribute("aria-expanded", "true");
		expect(content).not.toHaveAttribute("data-closed");

		vi.advanceTimersByTime(100);
		flush();
		await Promise.resolve();

		expect(subTrigger.isConnected).toBe(true);
		expect(subTrigger).toHaveAttribute("aria-expanded", "false");
	});
});
