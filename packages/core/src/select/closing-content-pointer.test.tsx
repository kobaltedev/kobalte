import { createPointerEvent } from "@kobalte/tests";
import { cleanup, fireEvent, render, within } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { vi } from "vitest";

import * as Select from ".";

// Closed content stays mounted until its exit animation ends. The content here keeps the
// animation name "enter" while it is open and "exit" once it closes, as an exit animation does.
let animationName = "enter";

function mockExitAnimation() {
	const getStyles = window.getComputedStyle.bind(window);

	vi.spyOn(globalThis, "getComputedStyle").mockImplementation(
		(element, pseudoElement) =>
			new Proxy(getStyles(element, pseudoElement), {
				get(styles, property) {
					if (property === "animationName") {
						return animationName;
					}

					const value = Reflect.get(styles, property);

					return typeof value === "function" ? value.bind(styles) : value;
				},
			}),
	);
}

const firePointer = (
	element: Element,
	type: string,
	pointerType: PointerEvent["pointerType"] = "mouse",
) =>
	fireEvent(
		element,
		createPointerEvent(type, {
			pointerId: 1,
			pointerType,
			clientX: 0,
			clientY: 0,
			button: 0,
		}),
	);

async function renderSelect(props: {
	onChange?: (value: string | null) => void;
}) {
	const [open, setOpen] = createSignal(true);

	render(() => (
		<>
			<button type="button" data-testid="outside">
				Outside
			</button>
			<Select.Root<string>
				options={["One", "Two"]}
				open={open()}
				onOpenChange={setOpen}
				onChange={props.onChange}
				itemComponent={(itemProps) => (
					<Select.Item item={itemProps.item}>
						<Select.ItemLabel>{itemProps.item.rawValue}</Select.ItemLabel>
					</Select.Item>
				)}
			>
				<Select.Trigger aria-label="Select">
					<Select.Value<string>>
						{(state) => state.selectedOption()}
					</Select.Value>
				</Select.Trigger>
				<Select.Portal>
					<Select.Content data-testid="content">
						<Select.Listbox />
					</Select.Content>
				</Select.Portal>
			</Select.Root>
		</>
	));

	await Promise.resolve();
	vi.runAllTimers();
	await Promise.resolve();

	return {
		outside: document.querySelector<HTMLElement>("[data-testid=outside]")!,
		trigger: document.querySelector<HTMLElement>("[aria-label=Select]")!,
		options: () =>
			within(
				document.querySelector<HTMLElement>("[data-testid=content]")!,
			).getAllByRole("option"),
		startClosing: async () => {
			animationName = "exit";
			setOpen(false);
			await Promise.resolve();
		},
		finishClosing: async () => {
			const content = document.querySelector<HTMLElement>(
				"[data-testid=content]",
			);
			if (content) {
				const event = new Event("animationend", { bubbles: false });
				Object.assign(event, { animationName: "exit" });
				content.dispatchEvent(event);
			}
			vi.runAllTimers();
			await Promise.resolve();
		},
	};
}

describe("Pointer events on closing select content", () => {
	beforeEach(() => {
		animationName = "enter";
		vi.useFakeTimers();
		mockExitAnimation();
	});

	afterEach(() => {
		try {
			cleanup();
			vi.runAllTimers();
		} finally {
			vi.restoreAllMocks();
			vi.clearAllTimers();
			vi.useRealTimers();
		}
	});

	it("focuses an option on hover while open", async () => {
		const { options } = await renderSelect({});
		const option = options()[0];

		await firePointer(option, "pointermove");

		expect(document.activeElement).toBe(option);
	});

	it("leaves the focus alone on hover while closing", async () => {
		const { outside, options, startClosing, finishClosing } =
			await renderSelect({});
		const option = options()[0];

		await startClosing();
		vi.runAllTimers();
		await Promise.resolve();
		expect(option.isConnected).toBe(true);
		outside.focus();

		await firePointer(option, "pointermove");

		expect(document.activeElement).toBe(outside);

		await finishClosing();

		expect(option.isConnected).toBe(false);
		expect(document.activeElement).toBe(outside);
	});

	it("calls onChange once on a mouse click while an exit animation runs", async () => {
		const onChange = vi.fn();
		const { trigger, options } = await renderSelect({ onChange });
		const option = options()[0];

		animationName = "exit";
		await firePointer(option, "pointerdown");
		await firePointer(option, "pointerup");

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith("One");
		expect(trigger.getAttribute("aria-expanded")).toBe("false");

		await fireEvent.click(option);

		expect(option.isConnected).toBe(true);
		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it("selects on pointerup from a different press origin while open", async () => {
		const onChange = vi.fn();
		const { options } = await renderSelect({ onChange });
		const [first, second] = options();

		await firePointer(second, "pointerdown");
		await firePointer(first, "pointerup");

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith("One");
	});

	it("selects once on click for touch input", async () => {
		const onChange = vi.fn();
		const { options } = await renderSelect({ onChange });
		const option = options()[0];

		animationName = "exit";
		await firePointer(option, "pointerdown", "touch");
		await firePointer(option, "pointerup", "touch");
		await fireEvent.click(option);

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith("One");
	});
});
