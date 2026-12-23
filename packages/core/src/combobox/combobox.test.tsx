/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/5c1920e50d4b2b80c826ca91aff55c97350bf9f9/packages/@react-spectrum/picker/test/Picker.test.js
 */

import {
	createPointerEvent,
	installAnimationsMock,
	installPointerEvent,
} from "@kobalte/tests";
import { fireEvent, render, screen, within } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createMemo, createSignal, flush, OBSERVE } from "solid-js";
import { attribution } from "solid-js/attribution";
import { vi } from "vitest";
import * as Combobox from ".";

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

describe("Combobox", () => {
	installPointerEvent();

	// structuredClone polyfill, kind of ^^'
	global.structuredClone = (val: any) => JSON.parse(JSON.stringify(val));

	const onValueChange = vi.fn();

	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.clearAllMocks();
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	it("renders correctly", () => {
		const { getByRole, getByText } = render(() => (
			<Combobox.Root
				options={DATA_SOURCE}
				optionValue="key"
				optionTextValue="textValue"
				optionLabel="label"
				optionDisabled="disabled"
				placeholder="Placeholder"
				itemComponent={(props) => (
					<Combobox.Item item={props.item}>
						{props.item.rawValue.label}
					</Combobox.Item>
				)}
			>
				<Combobox.HiddenSelect />
				<Combobox.Label>Label</Combobox.Label>
				<Combobox.Control>
					<Combobox.Input />
					<Combobox.Trigger />
				</Combobox.Control>
				<Combobox.Portal>
					<Combobox.Content>
						<Combobox.Listbox />
					</Combobox.Content>
				</Combobox.Portal>
			</Combobox.Root>
		));

		const root = getByRole("group");

		expect(root).toBeInTheDocument();
		expect(root).toBeInstanceOf(HTMLDivElement);

		const input = getByRole("combobox");

		expect(input).toHaveAttribute("aria-autocomplete", "list");
		expect(input).not.toHaveAttribute("aria-controls");
		expect(input).not.toHaveAttribute("aria-activedescendant");
		expect(input).not.toBeDisabled();

		const trigger = getByRole("button");

		expect(trigger).toHaveAttribute("tabindex", "-1");
		expect(trigger).toHaveAttribute("aria-haspopup", "listbox");

		const label = getByText("Label");

		expect(label).toBeVisible();
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			render(() => (
				<Combobox.Root
					{...extra}
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					optionLabel="label"
					defaultValue={DATA_SOURCE[0]}
					defaultOpen
					validationState="invalid"
					itemComponent={(props) => (
						<Combobox.Item {...extra} item={props.item}>
							<Combobox.ItemLabel {...extra}>
								{props.item.rawValue.label}
							</Combobox.ItemLabel>
							<Combobox.ItemDescription {...extra}>
								Description
							</Combobox.ItemDescription>
							<Combobox.ItemIndicator {...extra} forceMount />
						</Combobox.Item>
					)}
				>
					<Combobox.HiddenSelect {...extra} />
					<Combobox.Label {...extra}>Label</Combobox.Label>
					<Combobox.Control {...extra}>
						<Combobox.Input {...extra} />
						<Combobox.Trigger {...extra}>
							<Combobox.Icon {...extra} />
						</Combobox.Trigger>
					</Combobox.Control>
					<Combobox.Description {...extra}>Description</Combobox.Description>
					<Combobox.ErrorMessage {...extra}>Error</Combobox.ErrorMessage>
					<Combobox.Portal {...extra}>
						<Combobox.Content {...extra}>
							<Combobox.Arrow {...extra} />
							<Combobox.Listbox {...extra} />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			vi.runAllTimers();
			flush();

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
			// Content is portalled, so count across the whole document. Portal
			// renders no element of its own; the input value "One" filters the
			// list to one item.
			expect(document.body.querySelectorAll("[data-extra]").length).toBe(16);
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
				<Combobox.Root<any, any>
					options={CUSTOM_DATA_SOURCE_WITH_STRING_KEY}
					optionValue="id"
					optionTextValue="valueText"
					optionLabel="name"
					optionDisabled="disabled"
					optionGroupChildren="items"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.name}
						</Combobox.Item>
					)}
					sectionComponent={(props) => (
						<Combobox.Section>{props.section.rawValue.name}</Combobox.Section>
					)}
				>
					<Combobox.HiddenSelect />
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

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
			expect(onValueChange.mock.calls[0][0]).toStrictEqual(
				CUSTOM_DATA_SOURCE_WITH_STRING_KEY[0].items[2],
			);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();

			expect(input).toHaveValue("Three");
			expect(document.activeElement).toBe(input);
		});

		it("supports function based option mapping for object options with string keys", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root<any, any>
					options={CUSTOM_DATA_SOURCE_WITH_STRING_KEY}
					optionValue={(option) => option.id}
					optionTextValue={(option) => option.valueText}
					optionLabel={(option) => option.name}
					optionDisabled={(option) => option.disabled}
					optionGroupChildren="items"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.name}
						</Combobox.Item>
					)}
					sectionComponent={(props) => (
						<Combobox.Section>{props.section.rawValue.name}</Combobox.Section>
					)}
				>
					<Combobox.HiddenSelect />
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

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
			expect(onValueChange.mock.calls[0][0]).toStrictEqual(
				CUSTOM_DATA_SOURCE_WITH_STRING_KEY[0].items[2],
			);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();

			expect(input).toHaveValue("Three");
			expect(document.activeElement).toBe(input);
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
				<Combobox.Root<any, any>
					options={CUSTOM_DATA_SOURCE_WITH_NUMBER_KEY}
					optionValue="id"
					optionTextValue="valueText"
					optionLabel="name"
					optionDisabled="disabled"
					optionGroupChildren="items"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.name}
						</Combobox.Item>
					)}
					sectionComponent={(props) => (
						<Combobox.Section>{props.section.rawValue.name}</Combobox.Section>
					)}
				>
					<Combobox.HiddenSelect />
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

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
			expect(onValueChange.mock.calls[0][0]).toStrictEqual(
				CUSTOM_DATA_SOURCE_WITH_NUMBER_KEY[0].items[2],
			);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();

			expect(input).toHaveValue("Three");
			expect(document.activeElement).toBe(input);
		});

		it("supports function based option mapping for object options with number keys", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root<any, any>
					options={CUSTOM_DATA_SOURCE_WITH_NUMBER_KEY}
					optionValue={(option) => option.id}
					optionTextValue={(option) => option.valueText}
					optionLabel={(option) => option.name}
					optionDisabled={(option) => option.disabled}
					optionGroupChildren="items"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.name}
						</Combobox.Item>
					)}
					sectionComponent={(props) => (
						<Combobox.Section>{props.section.rawValue.name}</Combobox.Section>
					)}
				>
					<Combobox.HiddenSelect />
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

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
			expect(onValueChange.mock.calls[0][0]).toStrictEqual(
				CUSTOM_DATA_SOURCE_WITH_NUMBER_KEY[0].items[2],
			);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();

			expect(input).toHaveValue("Three");
			expect(document.activeElement).toBe(input);
		});

		it("supports string options without mapping", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={["One", "Two", "Three"]}
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue}
						</Combobox.Item>
					)}
				>
					<Combobox.HiddenSelect />
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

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

			expect(input).toHaveValue("Three");
			expect(document.activeElement).toBe(input);
		});

		it("supports function based option mapping for string options", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={["One", "Two", "Three"]}
					optionValue={(option) => option}
					optionTextValue={(option) => option}
					optionLabel={(option) => option}
					optionDisabled={(option) => option === "Two"}
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue}
						</Combobox.Item>
					)}
				>
					<Combobox.HiddenSelect />
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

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

			expect(input).toHaveValue("Three");
			expect(document.activeElement).toBe(input);
		});

		it("supports number options without mapping", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={[1, 2, 3]}
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue}
						</Combobox.Item>
					)}
				>
					<Combobox.HiddenSelect />
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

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

			expect(input).toHaveValue("3");
			expect(document.activeElement).toBe(input);
		});

		it("supports function based option mapping for number options", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={[1, 2, 3]}
					optionValue={(option) => option}
					optionTextValue={(option) => option}
					optionLabel={(option) => option}
					optionDisabled={(option) => option === 2}
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue}
						</Combobox.Item>
					)}
				>
					<Combobox.HiddenSelect />
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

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

			expect(input).toHaveValue("3");
			expect(document.activeElement).toBe(input);
		});
	});

	describe("opening", () => {
		it("can be opened on mouse down", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");
			const input = getByRole("combobox");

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

			fireEvent.click(trigger);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true, "manual");
			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(input);
		});

		it("can be opened on touch up", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");
			const input = getByRole("combobox");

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
			expect(onOpenChange).toHaveBeenCalledWith(true, "manual");
			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(input);
		});

		it("can be opened on ArrowDown key down and virtual focuses the first item", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const input = getByRole("combobox");

			fireEvent.keyDown(input, { key: "ArrowDown" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "ArrowDown" });
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true, "manual");
			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(input).toHaveAttribute("aria-activedescendant", items[0].id);
		});

		it("can be opened on ArrowUp key down and virtual focuses the last item", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const input = getByRole("combobox");

			fireEvent.keyDown(input, { key: "ArrowUp" });
			fireEvent.keyUp(input, { key: "ArrowUp" });
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true, "manual");
			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(input).toHaveAttribute("aria-activedescendant", items[2].id);
		});

		it("can change item focus with arrow keys", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const input = getByRole("combobox");

			fireEvent.keyDown(input, { key: "ArrowDown" });
			fireEvent.keyUp(input, { key: "ArrowDown" });
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true, "manual");
			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(input).toHaveAttribute("aria-activedescendant", items[0].id);

			fireEvent.keyDown(input, { key: "ArrowDown" });
			fireEvent.keyUp(input, { key: "ArrowDown" });
			await Promise.resolve();

			expect(input).toHaveAttribute("aria-activedescendant", items[1].id);

			fireEvent.keyDown(input, { key: "ArrowDown" });
			fireEvent.keyUp(input, { key: "ArrowDown" });
			await Promise.resolve();

			expect(input).toHaveAttribute("aria-activedescendant", items[2].id);

			fireEvent.keyDown(input, { key: "ArrowUp" });
			fireEvent.keyUp(input, { key: "ArrowUp" });
			await Promise.resolve();

			expect(input).toHaveAttribute("aria-activedescendant", items[1].id);
		});

		it("supports option values with quotes and backslashes", async () => {
			const options = [
				{ key: 'Blue"berry"', label: "Blueberry", textValue: "Blueberry" },
				{ key: "C:\\path", label: "Path", textValue: "Path" },
				{ key: "it's", label: "Apostrophe", textValue: "Apostrophe" },
			];

			const { getByRole } = render(() => (
				<Combobox.Root
					options={options}
					optionValue="key"
					optionTextValue="textValue"
					optionLabel="label"
					placeholder="Placeholder"
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const input = getByRole("combobox");

			fireEvent.keyDown(input, { key: "ArrowDown" });
			fireEvent.keyUp(input, { key: "ArrowDown" });
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(input).toHaveAttribute("aria-activedescendant", items[0].id);

			fireEvent.keyDown(input, { key: "ArrowDown" });
			fireEvent.keyUp(input, { key: "ArrowDown" });
			await Promise.resolve();

			expect(input).toHaveAttribute("aria-activedescendant", items[1].id);

			fireEvent.keyDown(input, { key: "ArrowDown" });
			fireEvent.keyUp(input, { key: "ArrowDown" });
			await Promise.resolve();

			expect(input).toHaveAttribute("aria-activedescendant", items[2].id);
		});

		it("supports controlled open state", () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					open
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).not.toBeCalled();

			const input = getByRole("combobox");

			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");
		});

		it("supports default open state", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					defaultOpen
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).not.toBeCalled();

			const input = getByRole("combobox");

			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);

			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");
		});
	});

	describe("closing", () => {
		it("can be closed by clicking on the button", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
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
			expect(onOpenChange).toHaveBeenCalledWith(true, "manual");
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

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).not.toHaveAttribute("aria-controls");
			expect(onOpenChange).toBeCalledTimes(2);
			expect(onOpenChange).toHaveBeenCalledWith(false, "manual");
		});

		it("can be closed by clicking outside", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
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

			fireEvent.click(trigger);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true, "manual");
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
			expect(onOpenChange).toHaveBeenCalledWith(false, "manual");
		});

		it("can be closed by pressing the Escape key", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			const trigger = getByRole("button");
			const input = getByRole("combobox");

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

			fireEvent.click(trigger);
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(true, "manual");
			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);

			fireEvent.keyDown(input, { key: "Escape" });
			await Promise.resolve();

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();
			expect(input).toHaveAttribute("aria-expanded", "false");
			expect(input).not.toHaveAttribute("aria-controls");
			expect(onOpenChange).toBeCalledTimes(2);
			expect(onOpenChange).toHaveBeenCalledWith(false, "manual");

			vi.runAllTimers();

			expect(document.activeElement).toBe(input);
		});

		it("does not close in controlled open state", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					open
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).not.toBeCalled();

			const input = getByRole("combobox");

			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);

			fireEvent.keyDown(input, { key: "Escape" });
			fireEvent.keyUp(input, { key: "Escape" });
			await Promise.resolve();

			expect(listbox).toBeVisible();
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(false, "focus");
		});

		it("closes in default open state", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					defaultOpen
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();
			expect(onOpenChange).not.toBeCalled();

			const input = getByRole("combobox");

			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);

			fireEvent.keyDown(input, { key: "Escape" });
			fireEvent.keyUp(input, { key: "Escape" });
			await Promise.resolve();

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();
			expect(input).toHaveAttribute("aria-expanded", "false");
			expect(input).not.toHaveAttribute("aria-controls");
			expect(onOpenChange).toBeCalledTimes(1);
			expect(onOpenChange).toHaveBeenCalledWith(false, "focus");
		});
	});

	describe("labeling", () => {
		it("supports labeling with a visible label", async () => {
			const { getByRole, getAllByText } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");

			const input = getByRole("combobox");
			expect(input).toHaveAttribute("aria-haspopup", "listbox");

			const label = getAllByText("Label")[0];

			expect(label).toHaveAttribute("id");
			expect(input).toHaveAttribute("aria-labelledby", `${label.id}`);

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
			expect(listbox).toHaveAttribute(
				"aria-labelledby",
				`${label.id} ${listbox.id}`,
			);
		});

		it("supports labeling via aria-labelledby", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Control>
						<Combobox.Input aria-labelledby="foo" />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

			expect(input).toHaveAttribute("aria-labelledby", "foo");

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
		});

		it("supports labeling via aria-label and aria-labelledby", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Control>
						<Combobox.Input aria-label="bar" aria-labelledby="foo" />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

			expect(input).toHaveAttribute("aria-label", "bar");
			expect(input).toHaveAttribute("aria-labelledby", `foo ${input.id}`);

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
		});
	});

	describe("help text", () => {
		it("supports description", () => {
			const { getByRole, getByText } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Description>Description</Combobox.Description>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const input = getByRole("combobox");
			const description = getByText("Description");

			expect(description).toHaveAttribute("id");
			expect(input).toHaveAttribute("aria-describedby", description.id);
		});

		it("supports error message", () => {
			const { getByRole, getByText } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					validationState="invalid"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.ErrorMessage>ErrorMessage</Combobox.ErrorMessage>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const input = getByRole("combobox");
			const errorMessage = getByText("ErrorMessage");

			expect(errorMessage).toHaveAttribute("id");
			expect(input).toHaveAttribute("aria-describedby", errorMessage.id);
		});
	});

	describe("selection", () => {
		it("can select items on press", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

			expect(getByRole("combobox")).toHaveAttribute(
				"placeholder",
				"Placeholder",
			);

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

			fireEvent.click(trigger);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(document.activeElement).toBe(input);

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
			expect(onValueChange.mock.calls[0][0]).toStrictEqual(DATA_SOURCE[2]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();

			expect(input).toHaveValue("Three");
			expect(document.activeElement).toBe(input);
		});

		it("can select items with the Enter key", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const input = getByRole("combobox");

			expect(input).toHaveAttribute("placeholder", "Placeholder");

			fireEvent.focus(input);
			await Promise.resolve();

			fireEvent.keyDown(input, { key: "ArrowUp" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "ArrowUp" });
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

			expect(input).toHaveAttribute("aria-activedescendant", items[2].id);

			fireEvent.keyDown(input, { key: "ArrowUp" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "ArrowUp" });
			await Promise.resolve();

			expect(input).toHaveAttribute("aria-activedescendant", items[1].id);

			fireEvent.keyDown(input, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toStrictEqual(DATA_SOURCE[1]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();
			expect(input).toHaveValue("Two");
		});

		it("focuses items on hover", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

			expect(input).toHaveAttribute("placeholder", "Placeholder");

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

			expect(input).toHaveAttribute("aria-activedescendant", items[1].id);

			fireEvent.keyDown(input, { key: "ArrowDown" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "ArrowDown" });
			await Promise.resolve();

			expect(input).toHaveAttribute("aria-activedescendant", items[2].id);

			fireEvent.keyDown(input, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toStrictEqual(DATA_SOURCE[2]);
			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();

			expect(document.activeElement).toBe(input);
			expect(input).toHaveValue("Three");
		});

		it("does not clear selection on escape closing the listbox", async () => {
			const onOpenChangeSpy = vi.fn();
			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onChange={onValueChange}
					onOpenChange={onOpenChangeSpy}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

			expect(getByRole("combobox")).toHaveAttribute(
				"placeholder",
				"Placeholder",
			);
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

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();

			const item1 = within(listbox).getByText("One");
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

			// run presence exit timer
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

			fireEvent.keyDown(input, { key: "Escape" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1); // still expecting it to have only been called once

			expect(onOpenChangeSpy).toHaveBeenCalledTimes(4);

			// run presence exit timer
			vi.runAllTimers();
			await Promise.resolve();

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			// run restore focus rAF
			vi.runAllTimers();

			expect(document.activeElement).toBe(input);
			expect(getByRole("combobox")).toHaveValue("Three");
		});

		it("clear selection on escape when listbox is not visible", async () => {
			const onOpenChangeSpy = vi.fn();
			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onChange={onValueChange}
					onOpenChange={onOpenChangeSpy}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

			expect(getByRole("combobox")).toHaveAttribute(
				"placeholder",
				"Placeholder",
			);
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

			const listbox = within(document.body).getByRole("listbox");

			expect(listbox).toBeVisible();

			const item1 = within(listbox).getByText("One");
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

			// run presence exit timer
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

			fireEvent.keyDown(input, { key: "Escape" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1); // still expecting it to have only been called once

			expect(onOpenChangeSpy).toHaveBeenCalledTimes(4);

			// run presence exit timer
			vi.runAllTimers();
			await Promise.resolve();

			expect(within(document.body).queryByRole("listbox")).toBeNull();

			// run restore focus rAF
			vi.runAllTimers();

			expect(document.activeElement).toBe(input);
			expect(getByRole("combobox")).toHaveValue("Three");

			fireEvent.keyDown(input, { key: "Escape" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(2);

			expect(document.activeElement).toBe(input);
			expect(getByRole("combobox")).toHaveValue("");
		});

		it("supports controlled selection", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					value={DATA_SOURCE[1]}
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

			expect(input).toHaveValue("Two");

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

			expect(input).toHaveAttribute("aria-activedescendant", items[1].id);

			expect(items[1]).toHaveAttribute("aria-selected", "true");

			fireEvent.keyDown(input, { key: "ArrowUp" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "ArrowUp" });
			await Promise.resolve();

			expect(input).toHaveAttribute("aria-activedescendant", items[0].id);

			fireEvent.keyDown(input, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toStrictEqual(DATA_SOURCE[0]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();

			expect(document.activeElement).toBe(input);
			expect(input).toHaveValue("Two");
		});

		it("supports default selection", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					defaultValue={DATA_SOURCE[1]}
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

			expect(input).toHaveValue("Two");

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

			expect(input).toHaveAttribute("aria-activedescendant", items[1].id);
			expect(items[1]).toHaveAttribute("aria-selected", "true");

			fireEvent.keyDown(input, { key: "ArrowUp" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "ArrowUp" });
			await Promise.resolve();

			expect(input).toHaveAttribute("aria-activedescendant", items[0].id);

			fireEvent.keyDown(input, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toStrictEqual(DATA_SOURCE[0]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();

			expect(document.activeElement).toBe(input);
			expect(input).toHaveValue("One");
		});

		it("skips disabled items", async () => {
			const dataSource = [
				{ key: "1", label: "One", textValue: "One", disabled: false },
				{ key: "2", label: "Two", textValue: "Two", disabled: true },
				{ key: "3", label: "Three", textValue: "Three", disabled: false },
			];

			const { getByRole } = render(() => (
				<Combobox.Root
					options={dataSource}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

			expect(input).toHaveAttribute("placeholder", "Placeholder");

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

			expect(items[1]).toHaveAttribute("aria-disabled", "true");

			fireEvent.keyDown(input, { key: "ArrowDown" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "ArrowDown" });
			await Promise.resolve();

			fireEvent.keyDown(input, { key: "ArrowDown" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "ArrowDown" });
			await Promise.resolve();

			expect(input).toHaveAttribute("aria-activedescendant", items[2].id);

			fireEvent.keyDown(input, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toStrictEqual(dataSource[2]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();

			expect(document.activeElement).toBe(input);
			expect(input).toHaveValue("Three");
		});

		it("does not deselect when pressing an already selected item when 'disallowEmptySelection' is true", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					defaultValue={DATA_SOURCE[1]}
					onChange={onValueChange}
					disallowEmptySelection
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			const input = getByRole("combobox");

			expect(input).toHaveValue("Two");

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

			expect(input).toHaveAttribute("aria-activedescendant", items[1].id);

			fireEvent.keyDown(input, { key: "Enter" });
			await Promise.resolve();

			fireEvent.keyUp(input, { key: "Enter" });
			await Promise.resolve();

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0][0]).toStrictEqual(DATA_SOURCE[1]);

			// flush the exit transition timer and Solid's microtask scheduler
			vi.runAllTimers();
			await Promise.resolve();

			expect(listbox).not.toBeVisible();

			// run restore focus rAF
			vi.runAllTimers();

			expect(document.activeElement).toBe(input);
			expect(input).toHaveValue("Two");
		});
	});

	describe("multi-select", () => {
		it("supports selecting multiple options", async () => {
			const { getByRole, getByTestId } = render(() => (
				<Combobox.Root
					multiple
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control<DataSourceItem>>
						{(state) => (
							<>
								<span data-testid="value">
									{state
										.selectedOptions()
										.map((option) => option.label)
										.join(", ")}
								</span>
								<Combobox.Input />
								<Combobox.Trigger />
							</>
						)}
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const trigger = getByRole("button");
			expect(getByRole("combobox")).toHaveAttribute(
				"placeholder",
				"Placeholder",
			);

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

			fireEvent.click(trigger);
			await Promise.resolve();

			vi.runAllTimers();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			expect(listbox).toHaveAttribute("aria-multiselectable", "true");

			expect(items.length).toBe(3);
			expect(items[0]).toHaveTextContent("One");
			expect(items[1]).toHaveTextContent("Two");
			expect(items[2]).toHaveTextContent("Three");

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
				onValueChange.mock.calls[0][0]
					.map((option: DataSourceItem) => option.key)
					.includes(DATA_SOURCE[0].key),
			).toBeTruthy();
			expect(
				onValueChange.mock.calls[1][0]
					.map((option: DataSourceItem) => option.key)
					.includes(DATA_SOURCE[2].key),
			).toBeTruthy();

			// Does not close on multi-select
			expect(listbox).toBeVisible();

			expect(getByTestId("value")).toHaveTextContent("One, Three");
		});

		it("supports multiple defaultValue (uncontrolled)", async () => {
			const defaultValue = [DATA_SOURCE[0], DATA_SOURCE[1]];

			const { getByRole } = render(() => (
				<Combobox.Root<DataSourceItem>
					multiple
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					defaultValue={defaultValue}
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control<DataSourceItem>>
						{(state) => (
							<>
								<span data-testid="value">
									{state
										.selectedOptions()
										.map((option) => option.label)
										.join(", ")}
								</span>
								<Combobox.Input />
								<Combobox.Trigger />
							</>
						)}
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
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
				onValueChange.mock.calls[0][0]
					.map((option: DataSourceItem) => option.key)
					.includes(DATA_SOURCE[0].key),
			).toBeTruthy();
			expect(
				onValueChange.mock.calls[0][0]
					.map((option: DataSourceItem) => option.key)
					.includes(DATA_SOURCE[1].key),
			).toBeTruthy();
			expect(
				onValueChange.mock.calls[0][0]
					.map((option: DataSourceItem) => option.key)
					.includes(DATA_SOURCE[2].key),
			).toBeTruthy();
		});

		it("leaves ctrl+a to the input instead of selecting every option", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root<DataSourceItem>
					multiple
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionLabel="label"
					optionDisabled="disabled"
					placeholder="Placeholder"
					defaultValue={[DATA_SOURCE[0]]}
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const input = getByRole("combobox");

			fireEvent.keyDown(input, { key: "ArrowDown" });
			fireEvent.keyUp(input, { key: "ArrowDown" });
			await Promise.resolve();

			const listbox = within(document.body).getByRole("listbox");
			const items = within(listbox).getAllByRole("option");

			const notPrevented = fireEvent.keyDown(input, {
				key: "a",
				ctrlKey: true,
			});
			fireEvent.keyUp(input, { key: "a", ctrlKey: true });
			await Promise.resolve();

			// The browser's default action (selecting the input text) must run.
			expect(notPrevented).toBe(true);
			expect(onValueChange).not.toHaveBeenCalled();
			expect(items[0]).toHaveAttribute("aria-selected", "true");
			expect(items[1]).toHaveAttribute("aria-selected", "false");
			expect(items[2]).toHaveAttribute("aria-selected", "false");
		});

		it("supports multiple value (controlled)", async () => {
			const value = [DATA_SOURCE[0], DATA_SOURCE[1]];

			const { getByRole } = render(() => (
				<Combobox.Root<DataSourceItem>
					multiple
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					value={value}
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control<DataSourceItem>>
						{(state) => (
							<>
								<span data-testid="value">
									{state
										.selectedOptions()
										.map((option) => option.label)
										.join(", ")}
								</span>
								<Combobox.Input />
								<Combobox.Trigger />
							</>
						)}
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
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
				onValueChange.mock.calls[0][0]
					.map((option: DataSourceItem) => option.key)
					.includes(DATA_SOURCE[2].key),
			).toBeTruthy();
		});

		it("supports deselection", async () => {
			const defaultValue = [DATA_SOURCE[0], DATA_SOURCE[1]];

			const { getByRole } = render(() => (
				<Combobox.Root<DataSourceItem>
					multiple
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					defaultValue={defaultValue}
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control<DataSourceItem>>
						{(state) => (
							<>
								<span data-testid="value">
									{state
										.selectedOptions()
										.map((option) => option.label)
										.join(", ")}
								</span>
								<Combobox.Input />
								<Combobox.Trigger />
							</>
						)}
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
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
				onValueChange.mock.calls[0][0]
					.map((option: DataSourceItem) => option.key)
					.includes(DATA_SOURCE[0].key),
			).toBeFalsy();
			expect(
				onValueChange.mock.calls[0][0]
					.map((option: DataSourceItem) => option.key)
					.includes(DATA_SOURCE[1].key),
			).toBeTruthy();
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
				<Combobox.Root
					options={dataSource}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.HiddenSelect autocomplete="address-level1" />
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const input = getByRole("combobox");

			expect(input).toHaveAttribute("placeholder", "Placeholder");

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
			expect(onValueChange.mock.calls[0][0]).toStrictEqual(dataSource[1]);
			expect(input).toHaveValue("France");
		});

		it("should have a hidden input to marshall focus to the combobox input", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.HiddenSelect />
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const hiddenInput = getByRole("textbox", { hidden: true }); // get the hidden ones

			expect(hiddenInput).toHaveAttribute("tabIndex", "0");
			expect(hiddenInput).toHaveAttribute("style", "font-size:16px");
			expect(hiddenInput.parentElement).toHaveAttribute("aria-hidden", "true");

			hiddenInput.focus();
			await Promise.resolve();

			const input = getByRole("combobox");

			expect(document.activeElement).toBe(input);
			expect(hiddenInput).toHaveAttribute("tabIndex", "-1");

			fireEvent.blur(input);
			await Promise.resolve();

			expect(hiddenInput).toHaveAttribute("tabIndex", "0");
		});
	});

	describe("disabled", () => {
		it("disables the hidden select when disabled is true", async () => {
			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					disabled
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.HiddenSelect />
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			const select = getByRole("textbox", { hidden: true });

			expect(select).toBeDisabled();
		});

		it("does not open on mouse down when disabled is true", async () => {
			const onOpenChange = vi.fn();

			const { getByRole } = render(() => (
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					disabled
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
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
				<Combobox.Root
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					placeholder="Placeholder"
					optionLabel="label"
					disabled
					onChange={onValueChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Label>Label</Combobox.Label>
					<Combobox.Control>
						<Combobox.Input />
						<Combobox.Trigger />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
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
					<Combobox.Root
						options={DATA_SOURCE}
						optionValue="key"
						optionTextValue="textValue"
						optionDisabled="disabled"
						placeholder="Placeholder"
						optionLabel="label"
						name="test"
						itemComponent={(props) => (
							<Combobox.Item item={props.item}>
								{props.item.rawValue.label}
							</Combobox.Item>
						)}
					>
						<Combobox.HiddenSelect />
						<Combobox.Label>Label</Combobox.Label>
						<Combobox.Control>
							<Combobox.Input autofocus />
							<Combobox.Trigger />
						</Combobox.Control>
						<Combobox.Portal>
							<Combobox.Content>
								<Combobox.Listbox />
							</Combobox.Content>
						</Combobox.Portal>
					</Combobox.Root>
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
					<Combobox.Root
						options={DATA_SOURCE}
						optionValue="key"
						optionTextValue="textValue"
						optionDisabled="disabled"
						placeholder="Placeholder"
						optionLabel="label"
						name="test"
						defaultValue={DATA_SOURCE[0]}
						itemComponent={(props) => (
							<Combobox.Item item={props.item}>
								{props.item.rawValue.label}
							</Combobox.Item>
						)}
					>
						<Combobox.HiddenSelect />
						<Combobox.Label>Label</Combobox.Label>
						<Combobox.Control>
							<Combobox.Input autofocus />
							<Combobox.Trigger />
						</Combobox.Control>
						<Combobox.Portal>
							<Combobox.Content>
								<Combobox.Listbox />
							</Combobox.Content>
						</Combobox.Portal>
					</Combobox.Root>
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

describe("Combobox reactive reads", () => {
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

	it("does not read options untracked when they are reactive", async () => {
		const [items, setItems] = createSignal(["Apple", "Banana"]);
		const options = createMemo(() => [...items()]);

		render(() => (
			<Combobox.Root<string>
				options={options()}
				itemComponent={(props) => (
					<Combobox.Item item={props.item}>
						<Combobox.ItemLabel>{props.item.rawValue}</Combobox.ItemLabel>
					</Combobox.Item>
				)}
			>
				<Combobox.Control>
					<Combobox.Input />
					<Combobox.Trigger aria-label="Show all" />
				</Combobox.Control>
				<Combobox.Portal>
					<Combobox.Content>
						<Combobox.Listbox />
					</Combobox.Content>
				</Combobox.Portal>
			</Combobox.Root>
		));
		flush();

		expect(strictReadWarnings()).toEqual([]);

		await userEvent.click(screen.getByLabelText("Show all"));
		setItems(["Apple", "Date"]);
		flush();

		expect(await screen.findByRole("option", { name: "Date" })).toBeVisible();
		expect(strictReadWarnings()).toEqual([]);
	});
});

describe("Combobox exit animation", () => {
	const animations = installAnimationsMock();

	const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

	it("should keep the content mounted until its exit animation finishes", async () => {
		const [open, setOpen] = createSignal(true);

		const { getByTestId, queryByTestId } = render(() => (
			<Combobox.Root
				open={open()}
				options={DATA_SOURCE}
				optionValue="key"
				optionTextValue="textValue"
				optionLabel="label"
				optionDisabled="disabled"
				itemComponent={(props) => (
					<Combobox.Item item={props.item}>
						{props.item.rawValue.label}
					</Combobox.Item>
				)}
			>
				<Combobox.Control>
					<Combobox.Input />
				</Combobox.Control>
				<Combobox.Content data-testid="content">
					<Combobox.Listbox />
				</Combobox.Content>
			</Combobox.Root>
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

describe("Combobox derived state", () => {
	// Relay and memo diagnostics come from Solid's attribution engine.
	let release: (() => void) | undefined;
	let capture: ReturnType<
		NonNullable<typeof OBSERVE>["diagnostics"]["capture"]
	>;

	const relayDiagnostics = () =>
		capture
			.stop()
			.filter((event) =>
				[
					"EFFECT_RELAY_TEAR",
					"EFFECT_WRITES_OWN_SOURCE",
					"UNSTABLE_MEMO_OUTPUT",
				].includes(event.code),
			)
			.map((event) => event.message);

	beforeEach(() => {
		// userEvent awaits real timers; earlier suites in this file install fake ones.
		vi.useRealTimers();
		release = attribution.enable({ log: false });
		capture = OBSERVE!.diagnostics.capture();
	});

	afterEach(() => {
		capture.stop();
		release?.();
		release = undefined;
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	const renderCombobox = (
		props: { forceMount?: boolean; options?: () => string[] } = {},
	) =>
		render(() => (
			<Combobox.Root<string>
				options={props.options?.() ?? ["Apple", "Banana", "Cherry"]}
				forceMount={props.forceMount}
				itemComponent={(props) => (
					<Combobox.Item item={props.item}>
						<Combobox.ItemLabel>{props.item.rawValue}</Combobox.ItemLabel>
					</Combobox.Item>
				)}
			>
				<Combobox.Control>
					<Combobox.Input />
					<Combobox.Trigger aria-label="Show all" />
				</Combobox.Control>
				<Combobox.Portal>
					<Combobox.Content>
						<Combobox.Listbox />
					</Combobox.Content>
				</Combobox.Portal>
			</Combobox.Root>
		));

	it("derives the displayed options without relaying them through effects", async () => {
		renderCombobox();
		flush();

		await userEvent.click(screen.getByLabelText("Show all"));
		flush();
		expect(screen.getAllByRole("option")).toHaveLength(3);

		await userEvent.type(screen.getByRole("combobox"), "b");
		flush();
		expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
			"Banana",
		]);

		await userEvent.click(screen.getByRole("option", { name: "Banana" }));
		flush();

		await userEvent.type(
			screen.getByRole("combobox"),
			"{Backspace}{Backspace}",
		);
		flush();
		await userEvent.keyboard("{Escape}");
		flush();

		expect(relayDiagnostics()).toEqual([]);
	});

	it("freezes the displayed options while the content exits", async () => {
		let finishExitAnimation!: () => void;
		let exitAnimationRunning = false;
		const exitFinished = new Promise<void>((resolve) => {
			finishExitAnimation = () => {
				exitAnimationRunning = false;
				resolve();
			};
		});

		const originalGetAnimations = Object.getOwnPropertyDescriptor(
			HTMLElement.prototype,
			"getAnimations",
		);
		// jsdom has no Web Animations API; simulate a running exit animation on the
		// content element so `@solid-primitives/presence` stays in its exiting phase
		// until `finishExitAnimation()` resolves.
		HTMLElement.prototype.getAnimations = function () {
			if (!exitAnimationRunning || !this.hasAttribute("data-closed")) {
				return [];
			}
			return [
				{
					effect: { getComputedTiming: () => ({ endTime: 200 }) },
					playState: "running",
					playbackRate: 1,
					finished: exitFinished,
				} as unknown as Animation,
			];
		};

		try {
			renderCombobox();
			flush();

			fireEvent(
				screen.getByLabelText("Show all"),
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();
			flush();
			expect(screen.getAllByRole("option")).toHaveLength(3);

			// Selecting closes the combobox and resets the input to "Banana", which
			// filters the options down to one. The exiting list keeps all three.
			exitAnimationRunning = true;
			const banana = screen.getByRole("option", { name: "Banana" });
			fireEvent(
				banana,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();
			fireEvent(
				banana,
				createPointerEvent("pointerup", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();
			flush();

			expect(screen.getByRole("combobox")).toHaveValue("Banana");
			expect(screen.getByRole("combobox")).toHaveAttribute(
				"aria-expanded",
				"false",
			);
			expect(
				screen
					.getAllByRole("option", { hidden: true })
					.map((o) => o.textContent),
			).toEqual(["Apple", "Banana", "Cherry"]);

			// Finish the exit animation so presence unmounts the content.
			finishExitAnimation();
			await vi.waitFor(() => {
				flush();
				expect(screen.queryByRole("listbox")).toBeNull();
			});
		} finally {
			if (originalGetAnimations) {
				Object.defineProperty(
					HTMLElement.prototype,
					"getAnimations",
					originalGetAnimations,
				);
			} else {
				Reflect.deleteProperty(HTMLElement.prototype, "getAnimations");
			}
		}
	});

	it("opens a force mounted combobox when typing after the options load while closed", async () => {
		const [options, setOptions] = createSignal<string[]>([]);
		renderCombobox({ forceMount: true, options });
		flush();

		setOptions(["Apple", "Banana", "Cherry"]);
		flush();

		await userEvent.type(screen.getByRole("combobox"), "a");
		flush();

		expect(screen.getByRole("combobox")).toHaveAttribute(
			"aria-expanded",
			"true",
		);
		expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
			"Apple",
			"Banana",
		]);
	});

	it("reopens a force mounted combobox when typing after a search without matches", async () => {
		renderCombobox({ forceMount: true });
		flush();

		const input = screen.getByRole("combobox");

		await userEvent.type(input, "zzz");
		flush();
		expect(input).toHaveAttribute("aria-expanded", "false");

		await userEvent.type(input, "{Backspace}{Backspace}{Backspace}a");
		flush();

		expect(input).toHaveAttribute("aria-expanded", "true");
		expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
			"Apple",
			"Banana",
		]);
	});

	it("passes recreated option groups with equal fields to sectionComponent", async () => {
		type Group = { label: string; items: string[] };
		const items = ["Banana", "Mango"];
		const [options, setOptions] = createSignal<Group[]>([
			{ label: "Fruits", items },
		]);
		const rendered: Group[] = [];
		const renderSection = (group: Group) => {
			rendered.push(group);
			return group.label;
		};

		render(() => (
			<Combobox.Root<string, Group>
				options={options()}
				optionGroupChildren="items"
				itemComponent={(props) => (
					<Combobox.Item item={props.item}>
						<Combobox.ItemLabel>{props.item.rawValue}</Combobox.ItemLabel>
					</Combobox.Item>
				)}
				sectionComponent={(props) => (
					<Combobox.Section>
						{renderSection(props.section.rawValue)}
					</Combobox.Section>
				)}
			>
				<Combobox.Control>
					<Combobox.Input />
					<Combobox.Trigger aria-label="Show all" />
				</Combobox.Control>
				<Combobox.Portal>
					<Combobox.Content>
						<Combobox.Listbox />
					</Combobox.Content>
				</Combobox.Portal>
			</Combobox.Root>
		));
		flush();

		// Show all options, which passes the app's groups through uncopied.
		await userEvent.click(screen.getByLabelText("Show all"));
		flush();
		expect(screen.getByText("Fruits")).toBeInTheDocument();

		// Same fields and the same children, but a different group object.
		const recreated = { label: "Fruits", items };
		setOptions([recreated]);
		flush();

		expect(rendered.at(-1)).toBe(recreated);

		// Filtering the recreated groups keeps the diagnostics quiet.
		await userEvent.type(screen.getByRole("combobox"), "an");
		flush();
		expect(screen.getAllByRole("option")).toHaveLength(2);
		expect(rendered.at(-1)).toEqual(recreated);
		expect(relayDiagnostics()).toEqual([]);
	});
});
