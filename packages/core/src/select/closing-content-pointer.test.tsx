import { createPointerEvent } from "@kobalte/tests";
import { cleanup, fireEvent, render, within } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { vi } from "vitest";

import * as Select from "./index.tsx";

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
				forceMount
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
			setOpen(false);
			await Promise.resolve();
		},
	};
}

describe("Pointer events on closing select content", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		cleanup();
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	it("focuses an option on hover while open", async () => {
		const { options } = await renderSelect({});
		const option = options()[0];

		await firePointer(option, "pointermove");

		expect(document.activeElement).toBe(option);
	});

	it("leaves the focus alone on hover while closing", async () => {
		const { outside, options, startClosing } = await renderSelect({});
		const option = options()[0];

		await startClosing();
		vi.runAllTimers();
		await Promise.resolve();
		expect(option.isConnected).toBe(true);
		outside.focus();

		await firePointer(option, "pointermove");

		expect(document.activeElement).toBe(outside);
	});

	it("calls onChange once on a mouse click while closing content stays mounted", async () => {
		const onChange = vi.fn();
		const { trigger, options } = await renderSelect({ onChange });
		const option = options()[0];

		await firePointer(option, "pointerdown");
		await firePointer(option, "pointerup");
		await Promise.resolve();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith("One");
		expect(trigger).toHaveAttribute("aria-expanded", "false");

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

		await firePointer(option, "pointerdown", "touch");
		await firePointer(option, "pointerup", "touch");
		await fireEvent.click(option);

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith("One");
	});
});
