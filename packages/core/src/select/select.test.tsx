/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/5c1920e50d4b2b80c826ca91aff55c97350bf9f9/packages/@react-spectrum/picker/test/Picker.test.js
 */
import {
	captureReactivityDiagnostics,
	createPointerEvent,
	installAnimationsMock,
	installPointerEvent,
} from "@kobalte/tests";
import {
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createMemo, createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as Select from ".";

interface DataSourceItem {
	key: string;
	label: string;
	textValue: string;
	disabled: boolean;
}

const DATA_SOURCE: DataSourceItem[] = [
	{ key: "1", label: "One", textValue: "One", disabled: false },
	{ key: "2", label: "Two", textValue: "Two", disabled: false },
	{ key: "3", label: "Three", textValue: "Three", disabled: false },
];

describe("Select", () => {
	installPointerEvent();

	const onValueChange = vi.fn();

	beforeEach(() => {
		vi.useFakeTimers();
		vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
			cb(0);
			return 0;
		});
	});

	afterEach(() => {
		// @ts-expect-error
		window.requestAnimationFrame.mockRestore();
		vi.clearAllMocks();
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	it("renders correctly", () => {
		const { getByRole, getByText } = render(() => (
			<Select.Root
				options={DATA_SOURCE}
				optionValue="key"
				optionTextValue="textValue"
				optionDisabled="disabled"
				placeholder="Placeholder"
				itemComponent={(props) => (
					<Select.Item item={props.item}>
						{props.item.rawValue.label}
					</Select.Item>
				)}
			>
				<Select.HiddenSelect />
				<Select.Label>Label</Select.Label>
				<Select.Trigger>
					<Select.Value<DataSourceItem>>
						{(state) => state.selectedOption().label}
					</Select.Value>
				</Select.Trigger>
				<Select.Portal>
					<Select.Content>
						<Select.Listbox />
					</Select.Content>
				</Select.Portal>
			</Select.Root>
		));

		const root = getByRole("group");

		expect(root).toBeInTheDocument();
		expect(root).toBeInstanceOf(HTMLDivElement);

		const select = getByRole("textbox", { hidden: true });

		expect(select).not.toBeDisabled();

		const trigger = getByRole("button");

		expect(trigger).toHaveAttribute("aria-haspopup", "listbox");

		const label = getByText("Label");
		const value = getByText("Placeholder");

		expect(label).toBeVisible();
		expect(value).toBeVisible();
	});

	it("does not log STRICT_READ_UNTRACKED when the trigger props are spread from a function", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		const { getByRole } = render(() => (
			<Select.Root<DataSourceItem>
				options={DATA_SOURCE}
				optionValue="key"
				optionTextValue="textValue"
				optionDisabled="disabled"
				placeholder="Placeholder"
				itemComponent={(props) => (
					<Select.Item item={props.item}>
						{props.item.rawValue.label}
					</Select.Item>
				)}
			>
				<Select.HiddenSelect />
				<Select.Label>Label</Select.Label>
				<Select.Trigger {...extra}>
					<Select.Value<DataSourceItem>>
						{(state) => state.selectedOption().label}
					</Select.Value>
				</Select.Trigger>
				<Select.Portal>
					<Select.Content>
						<Select.Listbox />
					</Select.Content>
				</Select.Portal>
			</Select.Root>
		));

		flush();

		expect(getByRole("button")).toHaveAttribute("data-extra");

		const strict = warn.mock.calls
			.map((c) => c.join(" "))
			.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

		expect(strict).toEqual([]);
		warn.mockRestore();
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			render(() => (
				<Select.Root
					{...extra}
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					defaultValue={DATA_SOURCE[0]}
					defaultOpen
					validationState="invalid"
					itemComponent={(props) => (
						<Select.Item {...extra} item={props.item}>
							<Select.ItemLabel {...extra}>
								{props.item.rawValue.label}
							</Select.ItemLabel>
							<Select.ItemDescription {...extra}>
								Description
							</Select.ItemDescription>
							<Select.ItemIndicator {...extra} forceMount />
						</Select.Item>
					)}
				>
					<Select.HiddenSelect {...extra} />
					<Select.Label {...extra}>Label</Select.Label>
					<Select.Trigger {...extra}>
						<Select.Value<DataSourceItem> {...extra}>
							{(state) => state.selectedOption().label}
						</Select.Value>
						<Select.Icon {...extra} />
					</Select.Trigger>
					<Select.Description {...extra}>Description</Select.Description>
					<Select.ErrorMessage {...extra}>Error</Select.ErrorMessage>
					<Select.Portal {...extra}>
						<Select.Content {...extra}>
							<Select.Arrow {...extra} />
							<Select.Listbox {...extra} />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			vi.runAllTimers();
			flush();

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
			// Content is portalled, so count across the whole document. Portal
			// renders no element of its own; every other part mounts once (3 items).
			expect(document.body.querySelectorAll("[data-extra]").length).toBe(23);
		} finally {
			warn.mockRestore();
		}
	});

	describe("option mapping", () => {
		const CUSTOM_DATA_SOURCE_WITH_STRING_KEY = [
			{
				name: "Section 1",
				items: [
					{ id: "1", name: "One", valueText: "One", disabled: false },
					{ id: "2", name: "Two", valueText: "Two", disabled: true },
					{ id: "3", name: "Three", valueText: "Three", disabled: false },
				],
			},
		];

		it("supports string based option mapping for object options with string keys", async () => {
			const { getByRole } = render(() => (
				<Select.Root<any, any>
					options={CUSTOM_DATA_SOURCE_WITH_STRING_KEY}
					optionValue="id"
					optionTextValue="valueText"
					optionDisabled="disabled"
					optionGroupChildren="items"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.name}
						</Select.Item>
					)}
					sectionComponent={(props) => (
						<Select.Section>{props.section.rawValue.name}</Select.Section>
					)}
				>
					<Select.HiddenSelect />
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<any>>
							{(state) => state.selectedOption().name}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);

			expect(items[0]).toHaveTextContent("One");
			expect(items[0]).toHaveAttribute("data-key", "1");
			expect(items[0]).not.toHaveAttribute("data-disabled");

			expect(items[1]).toHaveTextContent("Two");
			expect(items[1]).toHaveAttribute("data-key", "2");
			expect(items[1]).toHaveAttribute("data-disabled");

			expect(items[2]).toHaveTextContent("Three");
			expect(items[2]).toHaveAttribute("data-key", "3");
			expect(items[2]).not.toHaveAttribute("data-disabled");

			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(
				CUSTOM_DATA_SOURCE_WITH_STRING_KEY[0].items[2],
			);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Three");
		});

		it("supports function based option mapping for object options with string keys", async () => {
			const { getByRole } = render(() => (
				<Select.Root<any, any>
					options={CUSTOM_DATA_SOURCE_WITH_STRING_KEY}
					optionValue={(option) => option.id}
					optionTextValue={(option) => option.valueText}
					optionDisabled={(option) => option.disabled}
					optionGroupChildren="items"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.name}
						</Select.Item>
					)}
					sectionComponent={(props) => (
						<Select.Section>{props.section.rawValue.name}</Select.Section>
					)}
				>
					<Select.HiddenSelect />
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<any>>
							{(state) => state.selectedOption().name}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);

			expect(items[0]).toHaveTextContent("One");
			expect(items[0]).toHaveAttribute("data-key", "1");
			expect(items[0]).not.toHaveAttribute("data-disabled");

			expect(items[1]).toHaveTextContent("Two");
			expect(items[1]).toHaveAttribute("data-key", "2");
			expect(items[1]).toHaveAttribute("data-disabled");

			expect(items[2]).toHaveTextContent("Three");
			expect(items[2]).toHaveAttribute("data-key", "3");
			expect(items[2]).not.toHaveAttribute("data-disabled");

			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(
				CUSTOM_DATA_SOURCE_WITH_STRING_KEY[0].items[2],
			);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Three");
		});

		const CUSTOM_DATA_SOURCE_WITH_NUMBER_KEY = [
			{
				name: "Section 1",
				items: [
					{ id: 1, name: "One", valueText: "One", disabled: false },
					{ id: 2, name: "Two", valueText: "Two", disabled: true },
					{ id: 3, name: "Three", valueText: "Three", disabled: false },
				],
			},
		];

		it("supports string based option mapping for object options with number keys", async () => {
			const { getByRole } = render(() => (
				<Select.Root<any, any>
					options={CUSTOM_DATA_SOURCE_WITH_NUMBER_KEY}
					optionValue="id"
					optionTextValue="valueText"
					optionDisabled="disabled"
					optionGroupChildren="items"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.name}
						</Select.Item>
					)}
					sectionComponent={(props) => (
						<Select.Section>{props.section.rawValue.name}</Select.Section>
					)}
				>
					<Select.HiddenSelect />
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<any>>
							{(state) => state.selectedOption().name}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);

			expect(items[0]).toHaveTextContent("One");
			expect(items[0]).toHaveAttribute("data-key", "1");
			expect(items[0]).not.toHaveAttribute("data-disabled");

			expect(items[1]).toHaveTextContent("Two");
			expect(items[1]).toHaveAttribute("data-key", "2");
			expect(items[1]).toHaveAttribute("data-disabled");

			expect(items[2]).toHaveTextContent("Three");
			expect(items[2]).toHaveAttribute("data-key", "3");
			expect(items[2]).not.toHaveAttribute("data-disabled");

			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(
				CUSTOM_DATA_SOURCE_WITH_NUMBER_KEY[0].items[2],
			);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Three");
		});

		it("supports function based option mapping for object options with number keys", async () => {
			const { getByRole } = render(() => (
				<Select.Root<any, any>
					options={CUSTOM_DATA_SOURCE_WITH_NUMBER_KEY}
					optionValue={(option) => option.id}
					optionTextValue={(option) => option.valueText}
					optionDisabled={(option) => option.disabled}
					optionGroupChildren="items"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.name}
						</Select.Item>
					)}
					sectionComponent={(props) => (
						<Select.Section>{props.section.rawValue.name}</Select.Section>
					)}
				>
					<Select.HiddenSelect />
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<any>>
							{(state) => state.selectedOption().name}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);

			expect(items[0]).toHaveTextContent("One");
			expect(items[0]).toHaveAttribute("data-key", "1");
			expect(items[0]).not.toHaveAttribute("data-disabled");

			expect(items[1]).toHaveTextContent("Two");
			expect(items[1]).toHaveAttribute("data-key", "2");
			expect(items[1]).toHaveAttribute("data-disabled");

			expect(items[2]).toHaveTextContent("Three");
			expect(items[2]).toHaveAttribute("data-key", "3");
			expect(items[2]).not.toHaveAttribute("data-disabled");

			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(
				CUSTOM_DATA_SOURCE_WITH_NUMBER_KEY[0].items[2],
			);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Three");
		});

		it("supports string options without mapping", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={["One", "Two", "Three"]}
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
					)}
				>
					<Select.HiddenSelect />
					<Select.Label>Label</Select.Label>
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
			));

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);

			expect(items[0]).toHaveTextContent("One");
			expect(items[0]).toHaveAttribute("data-key", "One");
			expect(items[0]).not.toHaveAttribute("data-disabled");

			expect(items[1]).toHaveTextContent("Two");
			expect(items[1]).toHaveAttribute("data-key", "Two");
			expect(items[1]).not.toHaveAttribute("data-disabled");

			expect(items[2]).toHaveTextContent("Three");
			expect(items[2]).toHaveAttribute("data-key", "Three");
			expect(items[2]).not.toHaveAttribute("data-disabled");

			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe("Three");

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Three");
		});

		it("supports function based option mapping for string options", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={["One", "Two", "Three"]}
					optionValue={(option) => option}
					optionTextValue={(option) => option}
					optionDisabled={(option) => option === "Two"}
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
					)}
				>
					<Select.HiddenSelect />
					<Select.Label>Label</Select.Label>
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
			));

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);

			expect(items[0]).toHaveTextContent("One");
			expect(items[0]).toHaveAttribute("data-key", "One");
			expect(items[0]).not.toHaveAttribute("data-disabled");

			expect(items[1]).toHaveTextContent("Two");
			expect(items[1]).toHaveAttribute("data-key", "Two");
			expect(items[1]).toHaveAttribute("data-disabled");

			expect(items[2]).toHaveTextContent("Three");
			expect(items[2]).toHaveAttribute("data-key", "Three");
			expect(items[2]).not.toHaveAttribute("data-disabled");

			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe("Three");

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Three");
		});

		it("supports number options without mapping", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={[1, 2, 3]}
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
					)}
				>
					<Select.HiddenSelect />
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<number>>
							{(state) => state.selectedOption()}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);

			expect(items[0]).toHaveTextContent("1");
			expect(items[0]).toHaveAttribute("data-key", "1");
			expect(items[0]).not.toHaveAttribute("data-disabled");

			expect(items[1]).toHaveTextContent("2");
			expect(items[1]).toHaveAttribute("data-key", "2");
			expect(items[1]).not.toHaveAttribute("data-disabled");

			expect(items[2]).toHaveTextContent("3");
			expect(items[2]).toHaveAttribute("data-key", "3");
			expect(items[2]).not.toHaveAttribute("data-disabled");

			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(3);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("3");
		});

		it("supports function based option mapping for number options", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={[1, 2, 3]}
					optionValue={(option) => option}
					optionTextValue={(option) => option.toString()}
					optionDisabled={(option) => option === 2}
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
					)}
				>
					<Select.HiddenSelect />
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<number>>
							{(state) => state.selectedOption()}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);

			expect(items[0]).toHaveTextContent("1");
			expect(items[0]).toHaveAttribute("data-key", "1");
			expect(items[0]).not.toHaveAttribute("data-disabled");

			expect(items[1]).toHaveTextContent("2");
			expect(items[1]).toHaveAttribute("data-key", "2");
			expect(items[1]).toHaveAttribute("data-disabled");

			expect(items[2]).toHaveTextContent("3");
			expect(items[2]).toHaveAttribute("data-key", "3");
			expect(items[2]).not.toHaveAttribute("data-disabled");

			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(3);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("3");
		});
	});

	describe("opening", () => {
		it("can be opened on mouse down", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(listbox);
		});

		it("can be opened on touch up", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "touch",
				}),
			);
			await Promise.resolve();

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", {
					pointerId: 1,
					pointerType: "touch",
					clientX: 0,
					clientY: 0,
				}),
			);
			await Promise.resolve();

			fireEvent.click(trigger);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(listbox);
		});

		it("can be opened on Space key down", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");

			fireEvent.keyDown(trigger, { key: " " });
			fireEvent.keyUp(trigger, { key: " " });
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(items[0]);
		});

		it("can be opened on Enter key down", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");

			fireEvent.keyDown(trigger, { key: "Enter" });
			fireEvent.keyUp(trigger, { key: "Enter" });
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(items[0]);
		});

		it("can be opened on ArrowDown key down and auto focuses the first item", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");

			fireEvent.keyDown(trigger, { key: "ArrowDown" });
			fireEvent.keyUp(trigger, { key: "ArrowDown" });
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(items[0]);
		});

		it("can be opened on ArrowUp key down and auto focuses the last item", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");

			fireEvent.keyDown(trigger, { key: "ArrowUp" });
			fireEvent.keyUp(trigger, { key: "ArrowUp" });
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(items[2]);
		});

		it("can change item focus with arrow keys", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");

			fireEvent.keyDown(trigger, { key: "ArrowDown" });
			fireEvent.keyUp(trigger, { key: "ArrowDown" });
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(items[0]);

			fireEvent.keyDown(listbox, { key: "ArrowDown" });
			fireEvent.keyUp(listbox, { key: "ArrowDown" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[1]);

			fireEvent.keyDown(listbox, { key: "ArrowDown" });
			fireEvent.keyUp(listbox, { key: "ArrowDown" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[2]);

			fireEvent.keyDown(listbox, { key: "ArrowUp" });
			fireEvent.keyUp(listbox, { key: "ArrowUp" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[1]);
		});

		it("supports controlled open state", () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					open
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).not.toBeCalled();

			const trigger = getByRole("button", { hidden: true });

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(listbox);
		});

		it("supports default open state", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					defaultOpen
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).not.toBeCalled();

			const trigger = getByRole("button", { hidden: true });

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(listbox);
		});
	});

	describe("closing", () => {
		it("can be closed by clicking on the button", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			vi.runAllTimers();
			await Promise.resolve();

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).not.toHaveAttribute("aria-controls");
			expect(onOpenChange).toBeCalledTimes(2);
			expect(onOpenChange).toHaveBeenCalledWith(false);

			expect(document.activeElement).toBe(trigger);
		});

		it("can be closed by clicking outside", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			fireEvent(
				document.body,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				document.body,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).not.toHaveAttribute("aria-controls");
			expect(onOpenChange).toBeCalledTimes(2);
			expect(onOpenChange).toHaveBeenCalledWith(false);
		});

		it("can be closed by pressing the Escape key", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			fireEvent.keyDown(listbox, { key: "Escape" });
			await Promise.resolve();

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).not.toHaveAttribute("aria-controls");
			expect(onOpenChange).toBeCalledTimes(2);
			expect(onOpenChange).toHaveBeenCalledWith(false);

			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
		});

		it("does not close in controlled open state", async () => {
			const onOpenChange = vi.fn();

			const { getByLabelText } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					open
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).not.toBeCalled();

			const trigger = getByLabelText("Placeholder");

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			fireEvent.keyDown(listbox, { key: "Escape" });
			fireEvent.keyUp(listbox, { key: "Escape" });
			await Promise.resolve();

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(false);
		});

		it("closes in default open state", async () => {
			const onOpenChange = vi.fn();

			const { getByLabelText } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					defaultOpen
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).not.toBeCalled();

			const trigger = getByLabelText("Placeholder");

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls", listbox.id);

			fireEvent.keyDown(listbox, { key: "Escape" });
			fireEvent.keyUp(listbox, { key: "Escape" });
			await Promise.resolve();

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).not.toHaveAttribute("aria-controls");
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(false);
		});
	});

	describe("labeling", () => {
		it("focuses on the trigger when you click the label", async () => {
			const { getByRole, getAllByText } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const label = getAllByText("Label")[0];

			fireEvent.click(label);
			await Promise.resolve();

			const trigger = getByRole("button");

			expect(document.activeElement).toBe(trigger);
		});

		it("supports labeling with a visible label", async () => {
			const { getByRole, getAllByText, getByText } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			expect(trigger).toHaveAttribute("aria-haspopup", "listbox");

			const label = getAllByText("Label")[0];
			const value = getByText("Placeholder");

			expect(label).toHaveAttribute("id");
			expect(value).toHaveAttribute("id");
			expect(trigger).toHaveAttribute(
				"aria-labelledby",
				`${label.id} ${value.id}`,
			);

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(listbox).toHaveAttribute("aria-labelledby", label.id);
		});

		it("supports labeling via aria-label", async () => {
			const { getByRole, getByText } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Trigger aria-label="foo">
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			const value = getByText("Placeholder");

			expect(trigger).toHaveAttribute("id");
			expect(value).toHaveAttribute("id");
			expect(trigger).toHaveAttribute("aria-label", "foo");
			expect(trigger).toHaveAttribute(
				"aria-labelledby",
				`${trigger.id} ${value.id}`,
			);

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(listbox).toHaveAttribute("aria-labelledby", trigger.id);
		});

		it("supports labeling via aria-labelledby", async () => {
			const { getByRole, getByText } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Trigger aria-labelledby="foo">
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			const value = getByText("Placeholder");

			expect(trigger).toHaveAttribute("id");
			expect(value).toHaveAttribute("id");
			expect(trigger).toHaveAttribute("aria-labelledby", `foo ${value.id}`);

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(listbox).toHaveAttribute("aria-labelledby", "foo");
		});

		it("supports labeling via aria-label and aria-labelledby", async () => {
			const { getByRole, getByText } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Trigger aria-label="bar" aria-labelledby="foo">
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			const value = getByText("Placeholder");

			expect(trigger).toHaveAttribute("id");
			expect(value).toHaveAttribute("id");
			expect(trigger).toHaveAttribute("aria-label", "bar");
			expect(trigger).toHaveAttribute(
				"aria-labelledby",
				`foo ${trigger.id} ${value.id}`,
			);

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			expect(listbox).toBeVisible();
			expect(listbox).toHaveAttribute("aria-labelledby", `foo ${trigger.id}`);
		});
	});

	describe("help text", () => {
		it("supports description", () => {
			const { getByRole, getByText } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Description>Description</Select.Description>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			const description = getByText("Description");

			expect(description).toHaveAttribute("id");
			expect(trigger).toHaveAttribute("aria-describedby", description.id);
		});

		it("supports error message", () => {
			const { getByRole, getByText } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					validationState="invalid"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.ErrorMessage>ErrorMessage</Select.ErrorMessage>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			const errorMessage = getByText("ErrorMessage");

			expect(errorMessage).toHaveAttribute("id");
			expect(trigger).toHaveAttribute("aria-describedby", errorMessage.id);
		});
	});

	describe("selection", () => {
		it("can select items on press", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			expect(trigger).toHaveTextContent("Placeholder");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(listbox);

			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(DATA_SOURCE[2]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Three");
		});

		it("can select items with the Space key", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			expect(trigger).toHaveTextContent("Placeholder");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(listbox);

			fireEvent.keyDown(listbox, { key: "ArrowDown" });
			await Promise.resolve();

			fireEvent.keyUp(listbox, { key: "ArrowDown" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[0]);

			fireEvent.keyDown(document.activeElement!, { key: " " });
			await Promise.resolve();

			fireEvent.keyUp(document.activeElement!, { key: " " });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(DATA_SOURCE[0]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("One");
		});

		it("can select items with the Enter key", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			expect(trigger).toHaveTextContent("Placeholder");

			fireEvent.focus(trigger);
			await Promise.resolve();

			fireEvent.keyDown(trigger, { key: "ArrowUp" });
			await Promise.resolve();

			fireEvent.keyUp(trigger, { key: "ArrowUp" });
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(items[2]);

			fireEvent.keyDown(listbox, { key: "ArrowUp" });
			await Promise.resolve();

			fireEvent.keyUp(listbox, { key: "ArrowUp" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[1]);

			fireEvent.keyDown(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(DATA_SOURCE[1]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();
			expect(trigger).toHaveTextContent("Two");
		});

		it("focuses items on hover", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			expect(trigger).toHaveTextContent("Placeholder");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(listbox);

			fireEvent(
				items[1],
				createPointerEvent("pointermove", {
					pointerId: 1,
					pointerType: "mouse",
					clientX: 0,
					clientY: 0,
				}),
			);
			await Promise.resolve();

			expect(document.activeElement).toBe(items[1]);

			fireEvent.keyDown(listbox, { key: "ArrowDown" });
			await Promise.resolve();

			fireEvent.keyUp(listbox, { key: "ArrowDown" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[2]);

			fireEvent.keyDown(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(DATA_SOURCE[2]);
			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Three");
		});

		it("does not clear selection on escape closing the listbox", async () => {
			const onOpenChangeSpy = vi.fn();
			const { getByRole, getAllByText } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					onOpenChange={onOpenChangeSpy}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			expect(trigger).toHaveTextContent("Placeholder");
			expect(onOpenChangeSpy).toHaveBeenCalledTimes(0);

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			expect(onOpenChangeSpy).toHaveBeenCalledTimes(1);

			let listbox = within(document.body).getByRole("listbox");
			const label = getAllByText("Label")[0];

			expect(listbox).toBeVisible();
			expect(listbox).toHaveAttribute("aria-labelledby", label.id);

			let item1 = within(listbox).getByText("One");
			const item2 = within(listbox).getByText("Two");
			const item3 = within(listbox).getByText("Three");

			expect(item1).toBeTruthy();
			expect(item2).toBeTruthy();
			expect(item3).toBeTruthy();

			fireEvent(
				item3,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				item3,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);

			expect(onOpenChangeSpy).toHaveBeenCalledTimes(2);

			vi.runAllTimers();
			await Promise.resolve();

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			expect(onOpenChangeSpy).toHaveBeenCalledTimes(3);

			listbox = within(document.body).getByRole("listbox");
			item1 = within(listbox).getByText("One");

			fireEvent.keyDown(item1, { key: "Escape" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1); // still expecting it to have only been called once

			expect(onOpenChangeSpy).toHaveBeenCalledTimes(4);

			vi.runAllTimers();
			await Promise.resolve();

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Three");
		});

		it("supports controlled selection", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					value={DATA_SOURCE[1]}
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			expect(trigger).toHaveTextContent("Two");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(items[1]);

			expect(items[1]).toHaveAttribute("aria-selected", "true");

			fireEvent.keyDown(listbox, { key: "ArrowUp" });
			await Promise.resolve();

			fireEvent.keyUp(listbox, { key: "ArrowUp" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[0]);

			fireEvent.keyDown(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(DATA_SOURCE[0]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Two");
		});

		it("supports controlled clear selection", async () => {
			const { getByTestId } = render(() => {
				const [value, setValue] = createSignal(DATA_SOURCE[1]);

				return (
					<>
						<button
							type="button"
							data-testid="clear-button"
							onClick={() => setValue(null as any)}
						>
							Clear selection
						</button>
						<Select.Root
							options={DATA_SOURCE}
							optionValue="key"
							optionTextValue="textValue"
							optionDisabled="disabled"
							placeholder="Placeholder"
							value={value()}
							onChange={onValueChange}
							itemComponent={(props) => (
								<Select.Item item={props.item}>
									{props.item.rawValue.label}
								</Select.Item>
							)}
						>
							<Select.Label>Label</Select.Label>
							<Select.Trigger data-testid="trigger">
								<Select.Value<DataSourceItem>>
									{(state) => state.selectedOption().label}
								</Select.Value>
							</Select.Trigger>
							<Select.Portal>
								<Select.Content>
									<Select.Listbox />
								</Select.Content>
							</Select.Portal>
						</Select.Root>
					</>
				);
			});

			const clearButton = getByTestId("clear-button");

			const trigger = getByTestId("trigger");
			expect(trigger).toHaveTextContent("Two");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(items[1]);

			expect(items[1]).toHaveAttribute("aria-selected", "true");

			fireEvent.keyDown(listbox, { key: "ArrowUp" });
			await Promise.resolve();

			fireEvent.keyUp(listbox, { key: "ArrowUp" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[0]);

			fireEvent.keyDown(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(DATA_SOURCE[0]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Two");

			fireEvent.click(clearButton);
			await Promise.resolve();

			expect(trigger).toHaveTextContent("Placeholder");
		});

		it("supports default selection", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					defaultValue={DATA_SOURCE[1]}
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			expect(trigger).toHaveTextContent("Two");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(items[1]);
			expect(items[1]).toHaveAttribute("aria-selected", "true");

			fireEvent.keyDown(listbox, { key: "ArrowUp" });
			await Promise.resolve();

			fireEvent.keyUp(listbox, { key: "ArrowUp" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[0]);

			fireEvent.keyDown(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(DATA_SOURCE[0]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("One");
		});

		it("skips disabled items", async () => {
			const dataSource = [
				{ key: "1", label: "One", textValue: "One", disabled: false },
				{ key: "2", label: "Two", textValue: "Two", disabled: true },
				{ key: "3", label: "Three", textValue: "Three", disabled: false },
			];

			const { getByRole } = render(() => (
				<Select.Root
					options={dataSource}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			expect(trigger).toHaveTextContent("Placeholder");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(listbox);
			expect(items[1]).toHaveAttribute("aria-disabled", "true");

			fireEvent.keyDown(listbox, { key: "ArrowDown" });
			await Promise.resolve();

			fireEvent.keyUp(listbox, { key: "ArrowDown" });
			await Promise.resolve();

			fireEvent.keyDown(listbox, { key: "ArrowDown" });
			await Promise.resolve();

			fireEvent.keyUp(listbox, { key: "ArrowDown" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[2]);

			fireEvent.keyDown(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(dataSource[2]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Three");
		});

		it("supports type to select", async () => {
			const dataSource: DataSourceItem[] = [
				{ key: "1", label: "One", textValue: "One", disabled: false },
				{ key: "2", label: "Two", textValue: "Two", disabled: false },
				{ key: "3", label: "Three", textValue: "Three", disabled: false },
				{ key: "4", label: "Four", textValue: "Four", disabled: false },
			];

			const { getByRole } = render(() => (
				<Select.Root
					options={dataSource}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent.focus(trigger);
			await Promise.resolve();

			expect(trigger).toHaveTextContent("Placeholder");

			fireEvent.keyDown(trigger, { key: "ArrowDown" });
			await Promise.resolve();

			let listbox = within(document.body).getByRole("listbox");
			let items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(4);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");
			expect(items[3]).toHaveTextContent("Four");

			expect(document.activeElement).toBe(items[0]);

			fireEvent.keyDown(listbox, { key: "t" });
			await Promise.resolve();

			fireEvent.keyUp(listbox, { key: "t" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[1]);

			fireEvent.keyDown(listbox, { key: "h" });
			await Promise.resolve();

			fireEvent.keyUp(listbox, { key: "h" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[2]);

			fireEvent.keyDown(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(dataSource[2]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();
			expect(trigger).toHaveTextContent("Three");

			fireEvent.focus(trigger);
			await Promise.resolve();

			fireEvent.keyDown(trigger, { key: "ArrowDown" });
			await Promise.resolve();

			listbox = within(document.body).getByRole("listbox");
			items = within(listbox).getAllByRole("option");

			expect(document.activeElement).toBe(items[2]);

			fireEvent.keyDown(listbox, { key: "f" });
			await Promise.resolve();

			fireEvent.keyDown(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(document.activeElement!, { key: "Enter" });
			await Promise.resolve();

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();
			expect(trigger).toHaveTextContent("Four");
			expect(onValueChange).toHaveBeenCalledTimes(2);
			expect(onValueChange.mock.calls[1][0]).toBe(dataSource[3]);
		});

		it("does not deselect when pressing an already selected item when 'disallowEmptySelection' is true", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					defaultValue={DATA_SOURCE[1]}
					disallowEmptySelection
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			expect(trigger).toHaveTextContent("Two");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(document.activeElement).toBe(items[1]);

			fireEvent(
				items[1],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[1],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(DATA_SOURCE[1]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();
			await Promise.resolve();

			expect(document.activeElement).toBe(trigger);
			expect(trigger).toHaveTextContent("Two");
		});

		it("move selection on Arrow-Left/Right", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent.focus(trigger);
			await Promise.resolve();

			expect(trigger).toHaveTextContent("Placeholder");

			fireEvent.keyDown(trigger, { key: "ArrowLeft" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(trigger).toHaveTextContent("One");

			fireEvent.keyDown(trigger, { key: "ArrowLeft" });
			await Promise.resolve();

			expect(trigger).toHaveTextContent("One");

			fireEvent.keyDown(trigger, { key: "ArrowRight" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(2);
			expect(trigger).toHaveTextContent("Two");

			fireEvent.keyDown(trigger, { key: "ArrowRight" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(3);
			expect(trigger).toHaveTextContent("Three");

			fireEvent.keyDown(trigger, { key: "ArrowRight" });
			await Promise.resolve();

			expect(trigger).toHaveTextContent("Three");

			fireEvent.keyDown(trigger, { key: "ArrowLeft" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(4);
			expect(trigger).toHaveTextContent("Two");
		});
	});

	describe("multi-select", () => {
		it("supports selecting multiple options", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					multiple
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{({ selectedOptions }) =>
								selectedOptions()
									.map((opt) => opt.label)
									.join(", ")
							}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			expect(trigger).toHaveTextContent("Placeholder");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(listbox).toHaveAttribute("aria-multiselectable", "true");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(listbox);

			fireEvent(
				items[0],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[0],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(items[0]).toHaveAttribute("aria-selected", "true");
			expect(items[2]).toHaveAttribute("aria-selected", "true");

			expect(onValueChange).toBeCalledTimes(2);
			expect(
				onValueChange.mock.calls[0][0].includes(DATA_SOURCE[0]),
			).toBeTruthy();
			expect(
				onValueChange.mock.calls[1][0].includes(DATA_SOURCE[2]),
			).toBeTruthy();

			// Does not close on multi-select
			expect(listbox).toBeVisible();

			expect(trigger).toHaveTextContent("One, Three");
		});

		it("supports multiple defaultValue (uncontrolled)", async () => {
			const defaultValue = [DATA_SOURCE[0], DATA_SOURCE[1]];

			const { getByRole } = render(() => (
				<Select.Root<DataSourceItem>
					multiple
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					defaultValue={defaultValue}
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{({ selectedOptions }) =>
								selectedOptions()
									.map((opt) => opt.label)
									.join(", ")
							}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items[0]).toHaveAttribute("aria-selected", "true");
			expect(items[1]).toHaveAttribute("aria-selected", "true");

			// SelectBase a different option
			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(items[2]).toHaveAttribute("aria-selected", "true");

			expect(onValueChange).toBeCalledTimes(1);
			expect(
				onValueChange.mock.calls[0][0].includes(DATA_SOURCE[0]),
			).toBeTruthy();
			expect(
				onValueChange.mock.calls[0][0].includes(DATA_SOURCE[1]),
			).toBeTruthy();
			expect(
				onValueChange.mock.calls[0][0].includes(DATA_SOURCE[2]),
			).toBeTruthy();
		});

		it("supports multiple value (controlled)", async () => {
			const value = [DATA_SOURCE[0], DATA_SOURCE[1]];

			const { getByRole } = render(() => (
				<Select.Root<DataSourceItem>
					multiple
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					value={value}
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{({ selectedOptions }) =>
								selectedOptions()
									.map((opt) => opt.label)
									.join(", ")
							}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items[0]).toHaveAttribute("aria-selected", "true");
			expect(items[1]).toHaveAttribute("aria-selected", "true");

			// SelectBase a different option
			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(items[2]).toHaveAttribute("aria-selected", "false");

			expect(onValueChange).toBeCalledTimes(1);
			expect(
				onValueChange.mock.calls[0][0].includes(DATA_SOURCE[2]),
			).toBeTruthy();
		});

		it("should keep the selection order", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					multiple
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{({ selectedOptions }) =>
								selectedOptions()
									.map((opt) => opt.label)
									.join(", ")
							}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			expect(trigger).toHaveTextContent("Placeholder");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				trigger,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(listbox).toHaveAttribute("aria-multiselectable", "true");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(listbox);

			fireEvent(
				items[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			fireEvent(
				items[0],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[0],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(items[0]).toHaveAttribute("aria-selected", "true");
			expect(items[2]).toHaveAttribute("aria-selected", "true");

			expect(onValueChange).toBeCalledTimes(2);
			expect(
				onValueChange.mock.calls[0][0].includes(DATA_SOURCE[2]),
			).toBeTruthy();
			expect(
				onValueChange.mock.calls[1][0].includes(DATA_SOURCE[0]),
			).toBeTruthy();

			// Does not close on multi-select
			expect(listbox).toBeVisible();

			expect(trigger).toHaveTextContent("Three, One");
		});

		it("supports deselection", async () => {
			const defaultValue = [DATA_SOURCE[0], DATA_SOURCE[1]];

			const { getByRole } = render(() => (
				<Select.Root<DataSourceItem>
					multiple
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					defaultValue={defaultValue}
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{({ selectedOptions }) =>
								selectedOptions()
									.map((opt) => opt.label)
									.join(", ")
							}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items[0]).toHaveAttribute("aria-selected", "true");
			expect(items[1]).toHaveAttribute("aria-selected", "true");

			// Deselect first option
			fireEvent(
				items[0],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				items[0],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(items[0]).toHaveAttribute("aria-selected", "false");

			expect(onValueChange).toBeCalledTimes(1);
			expect(
				onValueChange.mock.calls[0][0].includes(DATA_SOURCE[0]),
			).toBeFalsy();
			expect(
				onValueChange.mock.calls[0][0].includes(DATA_SOURCE[1]),
			).toBeTruthy();
		});
	});

	describe("type to select", () => {
		it("supports focusing items by typing letters in rapid succession without opening the menu", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent.focus(trigger);
			await Promise.resolve();

			expect(trigger).toHaveTextContent("Placeholder");

			fireEvent.keyDown(trigger, { key: "t" });
			await Promise.resolve();

			fireEvent.keyUp(trigger, { key: "t" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(DATA_SOURCE[1]);
			expect(trigger).toHaveTextContent("Two");

			fireEvent.keyDown(trigger, { key: "h" });
			await Promise.resolve();

			fireEvent.keyUp(trigger, { key: "h" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(2);
			expect(onValueChange.mock.calls[1][0]).toBe(DATA_SOURCE[2]);
			expect(trigger).toHaveTextContent("Three");
		});

		it("resets the search text after a timeout", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			fireEvent.focus(trigger);
			await Promise.resolve();

			expect(trigger).toHaveTextContent("Placeholder");

			fireEvent.keyDown(trigger, { key: "t" });
			await Promise.resolve();

			fireEvent.keyUp(trigger, { key: "t" });
			await Promise.resolve();

			vi.runAllTimers();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(DATA_SOURCE[1]);
			expect(trigger).toHaveTextContent("Two");

			fireEvent.keyDown(trigger, { key: "h" });
			await Promise.resolve();

			fireEvent.keyUp(trigger, { key: "h" });
			await Promise.resolve();

			vi.runAllTimers();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(trigger).toHaveTextContent("Two");
		});

		it("wraps around when no items past the current one match", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			fireEvent.focus(trigger);
			await Promise.resolve();

			expect(trigger).toHaveTextContent("Placeholder");

			fireEvent.keyDown(trigger, { key: "t" });
			await Promise.resolve();

			fireEvent.keyUp(trigger, { key: "t" });
			await Promise.resolve();

			vi.runAllTimers();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(DATA_SOURCE[1]);
			expect(trigger).toHaveTextContent("Two");

			fireEvent.keyDown(trigger, { key: "o" });
			await Promise.resolve();

			fireEvent.keyUp(trigger, { key: "o" });
			await Promise.resolve();

			vi.runAllTimers();

			expect(onValueChange).toHaveBeenCalledTimes(2);
			expect(trigger).toHaveTextContent("One");
		});

		it("keeps focus on the first matching option across multi-letter typing in an open listbox (#862)", async () => {
			const rangeOptions: DataSourceItem[] = [
				{ key: "today", label: "Today", textValue: "Today", disabled: false },
				{
					key: "week",
					label: "This week",
					textValue: "This week",
					disabled: false,
				},
				{
					key: "month",
					label: "This month",
					textValue: "This month",
					disabled: false,
				},
			];

			const { getByRole } = render(() => (
				<Select.Root
					options={rangeOptions}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			fireEvent.keyDown(trigger, { key: "ArrowDown" });
			await Promise.resolve();
			vi.runAllTimers();
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");
			expect(document.activeElement).toBe(items[0]);

			for (const key of ["t", "h", "i", "s"]) {
				fireEvent.keyDown(document.activeElement!, { key });
				await Promise.resolve();
			}

			expect(document.activeElement).toBe(items[1]);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("treats Space mid-search as part of the search in an open listbox without selecting (#862)", async () => {
			const rangeOptions: DataSourceItem[] = [
				{ key: "today", label: "Today", textValue: "Today", disabled: false },
				{
					key: "week",
					label: "This week",
					textValue: "This week",
					disabled: false,
				},
				{
					key: "month",
					label: "This month",
					textValue: "This month",
					disabled: false,
				},
			];

			const { getByRole } = render(() => (
				<Select.Root
					options={rangeOptions}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			fireEvent.keyDown(trigger, { key: "ArrowDown" });
			await Promise.resolve();
			vi.runAllTimers();
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");
			expect(document.activeElement).toBe(items[0]);

			for (const key of ["t", "h", "i", "s"]) {
				fireEvent.keyDown(document.activeElement!, { key });
				await Promise.resolve();
			}

			const spaceEvent = new KeyboardEvent("keydown", {
				key: " ",
				bubbles: true,
				cancelable: true,
			});
			document.activeElement!.dispatchEvent(spaceEvent);
			await Promise.resolve();

			expect(spaceEvent.defaultPrevented).toBe(true);
			expect(onValueChange).not.toHaveBeenCalled();
			expect(listbox).toBeVisible();

			fireEvent.keyDown(document.activeElement!, { key: "m" });
			await Promise.resolve();

			expect(document.activeElement).toBe(items[2]);
			expect(onValueChange).not.toHaveBeenCalled();
			expect(listbox).toBeVisible();
		});

		it("treats Space mid-search on a closed trigger as part of the search without opening (#862)", async () => {
			const rangeOptions: DataSourceItem[] = [
				{ key: "today", label: "Today", textValue: "Today", disabled: false },
				{
					key: "week",
					label: "This week",
					textValue: "This week",
					disabled: false,
				},
				{
					key: "month",
					label: "This month",
					textValue: "This month",
					disabled: false,
				},
			];

			const { getByRole } = render(() => (
				<Select.Root
					options={rangeOptions}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			fireEvent.focus(trigger);
			await Promise.resolve();

			for (const key of ["t", "h", "i", "s", " ", "m"]) {
				fireEvent.keyDown(trigger, { key });
				await Promise.resolve();
			}

			expect(within(document.body).queryByRole("listbox")).toBeNull();
			expect(trigger).toHaveTextContent("This month");
		});

		it("cycles repeated letters on a closed trigger and replaces selection without deselecting", async () => {
			const rangeOptions: DataSourceItem[] = [
				{ key: "today", label: "Today", textValue: "Today", disabled: false },
				{
					key: "week",
					label: "This week",
					textValue: "This week",
					disabled: false,
				},
				{
					key: "month",
					label: "This month",
					textValue: "This month",
					disabled: false,
				},
			];

			const { getByRole } = render(() => (
				<Select.Root
					options={rangeOptions}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");
			fireEvent.focus(trigger);
			await Promise.resolve();

			fireEvent.keyDown(trigger, { key: "t" });
			await Promise.resolve();
			expect(trigger).toHaveTextContent("Today");

			// Re-typing "t" cycles to the next match instead of restarting from the top or deselecting.
			fireEvent.keyDown(trigger, { key: "t" });
			await Promise.resolve();
			expect(trigger).toHaveTextContent("This week");

			fireEvent.keyDown(trigger, { key: "t" });
			await Promise.resolve();
			expect(trigger).toHaveTextContent("This month");

			// Re-matching the already-selected option after timeout keeps it selected.
			vi.runAllTimers();
			fireEvent.keyDown(trigger, { key: "t" });
			await Promise.resolve();
			expect(trigger).toHaveTextContent("Today");

			vi.runAllTimers();
			fireEvent.keyDown(trigger, { key: "t" });
			await Promise.resolve();
			fireEvent.keyDown(trigger, { key: "o" });
			await Promise.resolve();
			expect(trigger).toHaveTextContent("Today");
		});

		it("respects disallowTypeAhead and disables closed-trigger typeahead in multiple mode", async () => {
			const onChangeSingle = vi.fn();
			const onChangeMultiple = vi.fn();

			const { getAllByRole } = render(() => (
				<>
					<Select.Root
						options={DATA_SOURCE}
						optionValue="key"
						optionTextValue="textValue"
						optionDisabled="disabled"
						placeholder="Disabled"
						disallowTypeAhead
						onChange={onChangeSingle}
						itemComponent={(props) => (
							<Select.Item item={props.item}>
								{props.item.rawValue.label}
							</Select.Item>
						)}
					>
						<Select.Trigger>
							<Select.Value<DataSourceItem>>
								{(state) => state.selectedOption().label}
							</Select.Value>
						</Select.Trigger>
						<Select.Portal>
							<Select.Content>
								<Select.Listbox />
							</Select.Content>
						</Select.Portal>
					</Select.Root>

					<Select.Root
						multiple
						options={DATA_SOURCE}
						optionValue="key"
						optionTextValue="textValue"
						optionDisabled="disabled"
						placeholder="Multiple"
						onChange={onChangeMultiple}
						itemComponent={(props) => (
							<Select.Item item={props.item}>
								{props.item.rawValue.label}
							</Select.Item>
						)}
					>
						<Select.Trigger>
							<Select.Value<DataSourceItem>>
								{(state) =>
									state
										.selectedOptions()
										.map((option) => option.label)
										.join(", ")
								}
							</Select.Value>
						</Select.Trigger>
						<Select.Portal>
							<Select.Content>
								<Select.Listbox />
							</Select.Content>
						</Select.Portal>
					</Select.Root>
				</>
			));

			const [disabledTrigger, multipleTrigger] = getAllByRole("button");

			fireEvent.focus(disabledTrigger);
			fireEvent.keyDown(disabledTrigger, { key: "t" });
			await Promise.resolve();
			expect(onChangeSingle).not.toHaveBeenCalled();

			fireEvent.focus(multipleTrigger);
			fireEvent.keyDown(multipleTrigger, { key: "t" });
			await Promise.resolve();
			expect(onChangeMultiple).not.toHaveBeenCalled();
		});
	});

	describe("autofill", () => {
		it("should have a hidden select element for form autocomplete", async () => {
			const dataSource: DataSourceItem[] = [
				{ key: "DE", label: "Germany", textValue: "Germany", disabled: false },
				{ key: "FR", label: "France", textValue: "France", disabled: false },
				{ key: "IT", label: "Italy", textValue: "Italy", disabled: false },
			];

			const { getByRole, getAllByRole } = render(() => (
				<Select.Root
					options={dataSource}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.HiddenSelect autocomplete="address-level1" />
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const trigger = getByRole("button");

			expect(trigger).toHaveTextContent("Placeholder");

			const hiddenSelectBase = getAllByRole("listbox", {
				hidden: true,
			})[0];

			expect(hiddenSelectBase).toHaveAttribute("tabIndex", "-1");
			expect(hiddenSelectBase).toHaveAttribute(
				"autocomplete",
				"address-level1",
			);

			const options = within(hiddenSelectBase).getAllByRole("option", {
				hidden: true,
			});

			expect(options.length).toBe(4);

			options.forEach((option, index) => {
				if (index > 0) {
					expect(option).toHaveTextContent(dataSource[index - 1].label);
				}
			});

			fireEvent.change(hiddenSelectBase, { target: { value: "FR" } });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toBe(dataSource[1]);
			expect(trigger).toHaveTextContent("France");
		});

		it("should have a hidden input to marshall focus to the button", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.HiddenSelect />
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const hiddenInput = getByRole("textbox", { hidden: true }); // get the hidden ones

			expect(hiddenInput).toHaveAttribute("tabIndex", "0");
			expect(hiddenInput).toHaveAttribute("style", "font-size:16px");
			expect(hiddenInput.parentElement).toHaveAttribute("aria-hidden", "true");

			hiddenInput.focus();
			await Promise.resolve();

			const button = getByRole("button");

			expect(document.activeElement).toBe(button);
			expect(hiddenInput).toHaveAttribute("tabIndex", "-1");

			fireEvent.blur(button);
			await Promise.resolve();

			expect(hiddenInput).toHaveAttribute("tabIndex", "0");
		});
	});

	describe("disabled", () => {
		it("disables the hidden select when disabled is true", async () => {
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					disabled
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.HiddenSelect />
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			const select = getByRole("textbox", { hidden: true });

			expect(select).toBeDisabled();
		});

		it("does not open on mouse down when disabled is true", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					disabled
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");

			fireEvent(
				trigger,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			expect(onOpenChange).toBeCalledTimes(0);

			expect(trigger).toHaveAttribute("aria-expanded", "false");
		});

		it("does not open on Space key press when disabled is true", async () => {
			const onOpenChange = vi.fn();
			const { getByRole } = render(() => (
				<Select.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					disabled
					onChange={onValueChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Label>Label</Select.Label>
					<Select.Trigger>
						<Select.Value<DataSourceItem>>
							{(state) => state.selectedOption().label}
						</Select.Value>
					</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");

			fireEvent.keyDown(trigger, { key: " " });
			await Promise.resolve();

			fireEvent.keyUp(trigger, { key: " " });
			await Promise.resolve();

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			expect(onOpenChange).toBeCalledTimes(0);

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(document.activeElement).not.toBe(trigger);
		});
	});

	describe("form", () => {
		it("Should submit empty option by default", async () => {
			let value: {};

			const onSubmit = vi.fn((e) => {
				e.preventDefault();
				const formData = new FormData(e.currentTarget);
				value = Object.fromEntries(formData).test; // same name as the select "name" prop
			});

			const { getByTestId } = render(() => (
				<form data-testid="form" onSubmit={onSubmit}>
					<Select.Root
						options={DATA_SOURCE}
						optionValue="key"
						optionTextValue="textValue"
						optionDisabled="disabled"
						placeholder="Placeholder"
						name="test"
						itemComponent={(props) => (
							<Select.Item item={props.item}>
								{props.item.rawValue.label}
							</Select.Item>
						)}
					>
						<Select.HiddenSelect />
						<Select.Label>Label</Select.Label>
						<Select.Trigger autofocus>
							<Select.Value<DataSourceItem>>
								{(state) => state.selectedOption().label}
							</Select.Value>
						</Select.Trigger>
						<Select.Portal>
							<Select.Content>
								<Select.Listbox />
							</Select.Content>
						</Select.Portal>
					</Select.Root>
					<button type="submit" data-testid="submit">
						submit
					</button>
				</form>
			));

			fireEvent.submit(getByTestId("form"));
			await Promise.resolve();

			expect(onSubmit).toHaveBeenCalledTimes(1);
			// @ts-expect-error
			expect(value).toBe("");
		});

		it("Should submit default option", async () => {
			let value: {};

			const onSubmit = vi.fn((e) => {
				e.preventDefault();
				const formData = new FormData(e.currentTarget);
				value = Object.fromEntries(formData).test; // same name as the select "name" prop
			});

			const { getByTestId } = render(() => (
				<form data-testid="form" onSubmit={onSubmit}>
					<Select.Root
						options={DATA_SOURCE}
						optionValue="key"
						optionTextValue="textValue"
						optionDisabled="disabled"
						placeholder="Placeholder"
						name="test"
						defaultValue={DATA_SOURCE[0]}
						itemComponent={(props) => (
							<Select.Item item={props.item}>
								{props.item.rawValue.label}
							</Select.Item>
						)}
					>
						<Select.HiddenSelect />
						<Select.Label>Label</Select.Label>
						<Select.Trigger autofocus>
							<Select.Value<DataSourceItem>>
								{(state) => state.selectedOption().label}
							</Select.Value>
						</Select.Trigger>
						<Select.Portal>
							<Select.Content>
								<Select.Listbox />
							</Select.Content>
						</Select.Portal>
					</Select.Root>
				</form>
			));

			fireEvent.submit(getByTestId("form"));
			await Promise.resolve();

			expect(onSubmit).toHaveBeenCalledTimes(1);
			// @ts-expect-error
			expect(value).toEqual("1");
		});
	});
});

describe("Select reactive reads", () => {
	const warnings: string[] = [];
	// Returns the STRICT_READ_UNTRACKED warnings logged since the last call.
	const strictReadWarnings = () =>
		warnings
			.splice(0)
			.filter((message) => message.includes("STRICT_READ_UNTRACKED"));

	beforeEach(() => {
		// userEvent awaits real timers; earlier suites in this file install fake ones.
		vi.useRealTimers();
		warnings.length = 0;
		vi.spyOn(console, "warn").mockImplementation((...args) => {
			warnings.push(args.join(" "));
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("does not read options or the trigger ref untracked", async () => {
		const [items, setItems] = createSignal(["Alpha", "Beta"]);
		const options = createMemo(() => [...items()]);
		const [value, setValue] = createSignal<string | null>(null);

		render(() => (
			<Select.Root<string>
				options={options()}
				value={value()}
				onChange={setValue}
				itemComponent={(props) => (
					<Select.Item item={props.item}>
						<Select.ItemLabel>{props.item.rawValue}</Select.ItemLabel>
					</Select.Item>
				)}
			>
				<Select.Trigger aria-label="Pick">
					<Select.Value<string>>
						{(state) => state.selectedOption()}
					</Select.Value>
				</Select.Trigger>
				<Select.Content>
					<Select.Listbox />
				</Select.Content>
			</Select.Root>
		));

		const trigger = screen.getByLabelText("Pick");

		// Closing a non-modal Select after a selection restores focus to the trigger.
		await userEvent.click(trigger);
		await userEvent.click(await screen.findByRole("option", { name: "Beta" }));
		flush();

		expect(document.activeElement).toBe(trigger);
		expect(strictReadWarnings()).toEqual([]);

		// Changing options keeps selected keys that still exist.
		setItems(["Beta", "Gamma"]);
		flush();

		expect(trigger).toHaveTextContent("Beta");
		expect(strictReadWarnings()).toEqual([]);

		// Closing with Escape also restores focus to the trigger.
		await userEvent.click(trigger);
		await screen.findByRole("option", { name: "Gamma" });
		await userEvent.keyboard("{Escape}");
		flush();

		expect(document.activeElement).toBe(trigger);
		expect(strictReadWarnings()).toEqual([]);
	});
});

describe("Select exit animation", () => {
	const animations = installAnimationsMock();

	const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

	interface RenderOptions {
		portal?: boolean;
		shadowRoot?: ShadowRoot;
	}

	const renderSelect = ({ portal, shadowRoot }: RenderOptions = {}) => {
		const [open, setOpen] = createSignal(true);
		const [modal, setModal] = createSignal(false);
		const onCloseAutoFocus = vi.fn<(event: Event) => void>();
		const extra = () => ({ onCloseAutoFocus });
		const Content = () => (
			<Select.Content data-testid="content" {...extra}>
				<Select.Listbox />
			</Select.Content>
		);
		const ui = () => (
			<>
				<Select.Root
					open={open()}
					onOpenChange={setOpen}
					modal={modal()}
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					itemComponent={(props) => (
						<Select.Item item={props.item}>
							{props.item.rawValue.label}
						</Select.Item>
					)}
				>
					<Select.Trigger>trigger</Select.Trigger>
					{portal ? (
						<Select.Portal>
							<Content />
						</Select.Portal>
					) : (
						<Content />
					)}
				</Select.Root>
				<input aria-label="outside" />
			</>
		);
		const { container } = render(ui, {
			container: shadowRoot?.appendChild(document.createElement("div")),
		});

		return { ...within(container), setOpen, setModal, onCloseAutoFocus };
	};

	const renderAnimatedSelect = async (options: RenderOptions = {}) => {
		const view = renderSelect(options);
		const { getByRole, setOpen, onCloseAutoFocus } = view;
		const content = (options.portal ? screen : view).getByTestId("content");
		if (options.portal) {
			expect(view.queryByTestId("content")).toBeNull();
		}
		const trigger = getByRole("button");
		const outside = getByRole("textbox");
		const option = within(content).getByRole("option", { name: "One" });
		const listbox = within(content).getByRole("listbox");
		const root = options.shadowRoot ?? document;
		await waitFor(() => expect(root.activeElement).toBe(listbox));

		const finish = animations.animate(content);
		const finishExit = async () => {
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(content).toBeInTheDocument();
			expect(onCloseAutoFocus).not.toHaveBeenCalled();

			finish();
			await waitFor(() => expect(content).not.toBeInTheDocument());
			expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
		};

		return {
			content,
			trigger,
			outside,
			option,
			setOpen,
			onCloseAutoFocus,
			finishExit,
		};
	};

	it("should keep the content mounted until its exit animation finishes", async () => {
		const { getByTestId, queryByTestId, setOpen } = renderSelect();

		const finish = animations.animate(getByTestId("content"));

		setOpen(false);
		await wait();

		expect(queryByTestId("content")).toBeInTheDocument();

		finish();
		await wait();

		expect(queryByTestId("content")).not.toBeInTheDocument();
	});

	it("should unmount the content when no exit animation runs", async () => {
		const { queryByTestId, setOpen } = renderSelect();

		expect(queryByTestId("content")).toBeInTheDocument();

		setOpen(false);
		await wait();

		expect(queryByTestId("content")).not.toBeInTheDocument();
	});

	it.each(["click", "click followed by pointermove"])(
		"keeps focus on an outside input during and after exit on %s",
		async (interaction) => {
			const { outside, option, trigger, finishExit } =
				await renderAnimatedSelect();

			await userEvent.click(outside);
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(outside).toHaveFocus();

			if (interaction !== "click") {
				await fireEvent(
					option,
					createPointerEvent("pointermove", { pointerType: "mouse" }),
				);
				expect(outside).toHaveFocus();
			}

			await finishExit();
			expect(outside).toHaveFocus();
		},
	);

	it("keeps outside focus during and after a portalled exit", async () => {
		const { outside, finishExit } = await renderAnimatedSelect({
			portal: true,
		});

		await userEvent.click(outside);
		expect(outside).toHaveFocus();
		await finishExit();
		expect(outside).toHaveFocus();
	});

	it("restores trigger focus after Escape in a portal", async () => {
		const { content, trigger, finishExit } = await renderAnimatedSelect({
			portal: true,
		});

		await userEvent.keyboard("{Escape}");
		expect(content.contains(document.activeElement)).toBe(true);
		await finishExit();
		expect(trigger).toHaveFocus();
	});

	it("leaves focus on a focusable shadow host after exit", async () => {
		const host = document.body.appendChild(document.createElement("div"));
		try {
			host.tabIndex = 0;
			const shadowRoot = host.attachShadow({ mode: "open" });
			const { setOpen, finishExit } = await renderAnimatedSelect({
				shadowRoot,
			});

			host.focus();
			setOpen(false);
			flush();
			expect(document.activeElement).toBe(host);
			expect(shadowRoot.activeElement).toBeNull();
			await finishExit();
			expect(document.activeElement).toBe(host);
			expect(shadowRoot.activeElement).toBeNull();
		} finally {
			host.remove();
		}
	});

	it("restores trigger focus after Escape in a nested shadow root", async () => {
		const outerHost = document.body.appendChild(document.createElement("div"));
		try {
			const outerShadow = outerHost.attachShadow({ mode: "open" });
			const innerHost = outerShadow.appendChild(document.createElement("div"));
			const innerShadow = innerHost.attachShadow({ mode: "open" });
			const { content, trigger, finishExit } = await renderAnimatedSelect({
				shadowRoot: innerShadow,
			});

			await userEvent.keyboard("{Escape}");
			expect(document.activeElement).toBe(outerHost);
			expect(content.contains(innerShadow.activeElement)).toBe(true);
			await finishExit();
			expect(innerShadow.activeElement).toBe(trigger);
		} finally {
			outerHost.remove();
		}
	});

	it("keeps focus on an input focused during exit after Escape", async () => {
		const { outside, trigger, finishExit } = await renderAnimatedSelect();

		await userEvent.keyboard("{Escape}");
		expect(trigger).toHaveAttribute("aria-expanded", "false");
		outside.focus();
		expect(outside).toHaveFocus();

		await finishExit();
		expect(outside).toHaveFocus();
	});

	it.each(["Escape", "option selection"])(
		"restores focus to the trigger after exit on %s",
		async (action) => {
			const { content, trigger, option, finishExit } =
				await renderAnimatedSelect();

			if (action === "Escape") {
				await userEvent.keyboard("{Escape}");
			} else {
				await userEvent.click(option);
				expect(option).toHaveAttribute("aria-selected", "true");
			}

			expect(content.contains(document.activeElement)).toBe(true);
			await finishExit();
			expect(trigger).toHaveFocus();
		},
	);

	it("allows a function-spread onCloseAutoFocus to prevent restoration without untracked reads", async () => {
		const { trigger, onCloseAutoFocus, finishExit } =
			await renderAnimatedSelect();
		onCloseAutoFocus.mockImplementation((event) => event.preventDefault());

		await userEvent.keyboard("{Escape}");
		const diagnostics = captureReactivityDiagnostics();
		try {
			await finishExit();
			expect(trigger).not.toHaveFocus();
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it("does not restore focus when switching to modal while open", async () => {
		const { getByRole, getByTestId, setModal, onCloseAutoFocus } =
			renderSelect();
		const trigger = getByRole("button");
		const content = getByTestId("content");
		await waitFor(() => expect(getByRole("listbox")).toHaveFocus());

		setModal(true);
		flush();

		expect(trigger).toHaveAttribute("aria-expanded", "true");
		expect(content).toBeInTheDocument();
		expect(onCloseAutoFocus).not.toHaveBeenCalled();
		expect(trigger).not.toHaveFocus();
	});
});

describe("Select label reactivity diagnostics", () => {
	it("renders the label as a span without correcting its tag name after mount", () => {
		const diagnostics = captureReactivityDiagnostics();

		try {
			const { getByText } = render(() => (
				<Select.Root
					options={["Apple", "Banana"]}
					itemComponent={(props) => (
						<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
					)}
				>
					<Select.Label>Fruit</Select.Label>
					<Select.Trigger>
						<Select.Value<string>>
							{(state) => state.selectedOption()}
						</Select.Value>
					</Select.Trigger>
				</Select.Root>
			));
			flush();

			const label = getByText("Fruit");
			expect(label.tagName).toBe("SPAN");
			expect(label).not.toHaveAttribute("for");
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});
});

describe("Select trigger with nested interactive content", () => {
	it("lets keys pressed on a button nested in the trigger keep their native behaviour", () => {
		const { getByTestId, getByLabelText } = render(() => (
			<Select.Root<string>
				multiple
				options={["Apple", "Banana"]}
				defaultValue={["Apple", "Banana"]}
				itemComponent={(props) => (
					<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
				)}
			>
				<Select.Trigger aria-label="Fruits" as="div" data-testid="trigger">
					<Select.Value<string>>
						{(state) => (
							<button
								type="button"
								aria-label="remove Apple"
								onPointerDown={(e) => e.stopPropagation()}
								onClick={() => state.remove("Apple")}
							>
								x
							</button>
						)}
					</Select.Value>
				</Select.Trigger>
			</Select.Root>
		));
		flush();

		const trigger = getByTestId("trigger");
		expect(trigger).toHaveAttribute("role", "button");
		const remove = getByLabelText("remove Apple");

		for (const key of ["Enter", " ", "ArrowDown", "ArrowUp", "a"]) {
			// fireEvent returns false when the trigger called preventDefault.
			expect(fireEvent.keyDown(remove, { key })).toBe(true);
			flush();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
		}

		// Keys on the trigger itself still open the listbox.
		fireEvent.keyDown(trigger, { key: "Enter" });
		flush();
		expect(trigger).toHaveAttribute("aria-expanded", "true");
	});

	it("still opens the listbox for keys from non-interactive content nested in the trigger", () => {
		const { getByTestId } = render(() => (
			<Select.Root<string>
				options={["Apple", "Banana"]}
				itemComponent={(props) => (
					<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
				)}
			>
				<Select.Trigger aria-label="Fruits" data-testid="trigger">
					<span data-testid="icon" tabindex={-1}>
						v
					</span>
				</Select.Trigger>
			</Select.Root>
		));
		flush();

		const trigger = getByTestId("trigger");
		const icon = getByTestId("icon");

		expect(fireEvent.keyDown(icon, { key: "ArrowDown" })).toBe(false);
		flush();
		expect(trigger).toHaveAttribute("aria-expanded", "true");
	});
});

describe("Select listbox aria-labelledby reactivity", () => {
	it("follows a trigger aria-label change without relaying it through an effect", () => {
		const [label, setLabel] = createSignal<string | undefined>("Fruit");

		const { getByRole } = render(() => (
			<Select.Root
				options={["Apple", "Banana"]}
				itemComponent={(props) => (
					<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
				)}
			>
				<Select.Trigger aria-label={label()}>
					<Select.Value<string>>
						{(state) => state.selectedOption()}
					</Select.Value>
				</Select.Trigger>
			</Select.Root>
		));
		flush();

		const trigger = getByRole("button");
		const triggerId = trigger.id;
		expect(trigger.getAttribute("aria-labelledby")?.split(" ")).toContain(
			triggerId,
		);

		const diagnostics = captureReactivityDiagnostics();

		try {
			setLabel(undefined);
			flush();

			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}

		expect(
			trigger.getAttribute("aria-labelledby")?.split(" ") ?? [],
		).not.toContain(triggerId);
	});
});

describe("Select options change", () => {
	const renderSelect = (props: {
		options: () => string[];
		value: () => string | null;
		onChange: (value: string | null) => void;
	}) =>
		render(() => (
			<Select.Root<string>
				options={props.options()}
				value={props.value()}
				onChange={props.onChange}
				itemComponent={(itemProps) => (
					<Select.Item item={itemProps.item}>
						<Select.ItemLabel>{itemProps.item.rawValue}</Select.ItemLabel>
					</Select.Item>
				)}
			>
				<Select.Trigger aria-label="Pick">
					<Select.Value<string>>
						{(state) => state.selectedOption()}
					</Select.Value>
				</Select.Trigger>
			</Select.Root>
		));

	it("does not call onChange when the options change but the selected option stays (#639)", () => {
		const [options, setOptions] = createSignal(["Alpha", "Beta"]);
		const [value, setValue] = createSignal<string | null>("Beta");
		const onChange = vi.fn(setValue);

		renderSelect({ options, value, onChange });
		flush();

		// New array, same options.
		setOptions(["Alpha", "Beta"]);
		flush();

		// An option is added.
		setOptions(["Alpha", "Beta", "Gamma"]);
		flush();

		// An option that is not selected is removed.
		setOptions(["Beta", "Gamma"]);
		flush();

		expect(onChange).not.toHaveBeenCalled();
		expect(screen.getByLabelText("Pick")).toHaveTextContent("Beta");
	});

	it("does not call onChange when the options change and nothing is selected", () => {
		const [options, setOptions] = createSignal(["Alpha", "Beta"]);
		const [value, setValue] = createSignal<string | null>(null);
		const onChange = vi.fn(setValue);

		renderSelect({ options, value, onChange });
		flush();

		setOptions(["Alpha", "Beta", "Gamma"]);
		flush();

		expect(onChange).not.toHaveBeenCalled();
	});

	it("calls onChange once when the selected option is removed", () => {
		const [options, setOptions] = createSignal(["Alpha", "Beta"]);
		const [value, setValue] = createSignal<string | null>("Beta");
		const onChange = vi.fn(setValue);

		renderSelect({ options, value, onChange });
		flush();

		setOptions(["Alpha", "Gamma"]);
		flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith(null);
	});
});
