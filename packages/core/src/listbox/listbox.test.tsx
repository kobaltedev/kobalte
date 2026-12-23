/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/22cb32d329e66c60f55d4fc4025d1d44bb015d71/packages/@react-spectrum/listbox/test/Listbox.test.js
 */

import {
	captureReactivityDiagnostics,
	captureReruns,
	createPointerEvent,
} from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, For, flush } from "solid-js";
import { vi } from "vitest";

import * as Listbox from ".";

const DATA_SOURCE = [
	{ key: "1", label: "One", textValue: "One", disabled: false },
	{ key: "2", label: "Two", textValue: "Two", disabled: false },
	{ key: "3", label: "Three", textValue: "Three", disabled: false },
];

describe("Listbox", () => {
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
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	it("renders properly", () => {
		const { getByRole, getAllByRole } = render(() => (
			<Listbox.Root
				options={DATA_SOURCE}
				selectionMode="single"
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const listbox = getByRole("listbox");
		const options = getAllByRole("option");

		expect(listbox).toBeInTheDocument();

		expect(options.length).toBe(3);

		for (const option of options) {
			expect(option).toBeInTheDocument();
			expect(option).toHaveAttribute("tabindex");
			expect(option).toHaveAttribute("aria-selected", "false");
			expect(option).toHaveAttribute("aria-disabled", "false");
		}
	});

	it("allows user to change option focus via up/down arrow keys", async () => {
		const { getByRole, getAllByRole } = render(() => (
			<Listbox.Root
				options={DATA_SOURCE}
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const listbox = getByRole("listbox");
		const options = getAllByRole("option");

		fireEvent.focusIn(listbox);
		await Promise.resolve();

		expect(document.activeElement).toBe(options[0]);

		fireEvent.keyDown(listbox, { key: "ArrowDown" });
		await Promise.resolve();

		expect(document.activeElement).toBe(options[1]);

		fireEvent.keyDown(listbox, { key: "ArrowUp" });
		await Promise.resolve();

		expect(document.activeElement).toBe(options[0]);
	});

	it("only recomputes the dataset of options whose highlight changes", async () => {
		// Between losing and regaining the highlight, an option sees one focus
		// move per other option but one, and the diagnostic needs 4 equivalent
		// outputs in a row, so the list needs at least 6 options.
		const dataSource = ["One", "Two", "Three", "Four", "Five", "Six"].map(
			(label) => ({ key: label, label, textValue: label, disabled: false }),
		);

		const { getByRole, getAllByRole } = render(() => (
			<Listbox.Root
				options={dataSource}
				shouldFocusWrap
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const listbox = getByRole("listbox");
		const options = getAllByRole("option");

		fireEvent.focusIn(listbox);
		await Promise.resolve();

		expect(document.activeElement).toBe(options[0]);

		const diagnostics = captureReactivityDiagnostics({
			codes: ["UNSTABLE_MEMO_OUTPUT"],
		});

		try {
			// Wrap around the whole list twice.
			for (let step = 1; step <= options.length * 2; step++) {
				fireEvent.keyDown(listbox, { key: "ArrowDown" });
				await Promise.resolve();

				const highlighted = options[step % options.length];

				expect(document.activeElement).toBe(highlighted);

				for (const option of options) {
					expect(option.getAttribute("data-highlighted")).toBe(
						option === highlighted ? "" : null,
					);
				}
			}

			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it("wraps focus from first to last/last to first option if up/down arrow is pressed if shouldFocusWrap is true", async () => {
		const { getByRole, getAllByRole } = render(() => (
			<Listbox.Root
				options={DATA_SOURCE}
				shouldFocusWrap
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const listbox = getByRole("listbox");
		const options = getAllByRole("option");

		fireEvent.focusIn(listbox);
		await Promise.resolve();

		expect(document.activeElement).toBe(options[0]);

		fireEvent.keyDown(listbox, { key: "ArrowUp" });
		await Promise.resolve();

		expect(document.activeElement).toBe(options[2]);

		fireEvent.keyDown(listbox, { key: "ArrowDown" });
		await Promise.resolve();

		expect(document.activeElement).toBe(options[0]);
	});

	it("keeps focus on an option that is focused directly while the listbox is not focused", async () => {
		const { getAllByRole } = render(() => (
			<Listbox.Root
				options={DATA_SOURCE}
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const options = getAllByRole("option");

		options[2].focus();
		await Promise.resolve();

		expect(document.activeElement).toBe(options[2]);
		expect(options[2]).toHaveAttribute("tabindex", "0");
	});

	describe("option mapping", () => {
		const CUSTOM_DATA_SOURCE = [
			{
				name: "Section 1",
				items: [
					{ id: "1", name: "One", valueText: "One", disabled: false },
					{ id: "2", name: "Two", valueText: "Two", disabled: true },
					{ id: "3", name: "Three", valueText: "Three", disabled: false },
				],
			},
		];

		it("supports string based option mapping for object options", async () => {
			const { getAllByRole } = render(() => (
				<Listbox.Root<any, any>
					options={CUSTOM_DATA_SOURCE}
					optionValue="id"
					optionTextValue="valueText"
					optionDisabled="disabled"
					optionGroupChildren="items"
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.name}</Listbox.Item>
					)}
					renderSection={(section) => (
						<Listbox.Section>{section.rawValue.name}</Listbox.Section>
					)}
				/>
			));

			const items = getAllByRole("option");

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
		});

		it("supports function based option mapping for object options", async () => {
			const { getAllByRole } = render(() => (
				<Listbox.Root<any, any>
					options={CUSTOM_DATA_SOURCE}
					optionValue={(option) => option.id}
					optionTextValue={(option) => option.valueText}
					optionDisabled={(option) => option.disabled}
					optionGroupChildren={(optGroup) => optGroup.items}
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.name}</Listbox.Item>
					)}
					renderSection={(section) => (
						<Listbox.Section>{section.rawValue.name}</Listbox.Section>
					)}
				/>
			));

			const items = getAllByRole("option");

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
		});

		it("supports function based option mapping for string options", async () => {
			const { getAllByRole } = render(() => (
				<Listbox.Root
					options={["One", "Two", "Three"]}
					optionValue={(option) => option}
					optionTextValue={(option) => option}
					optionDisabled={(option) => option === "Two"}
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue}</Listbox.Item>
					)}
				/>
			));

			const items = getAllByRole("option");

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
		});
	});

	describe("supports single selection", () => {
		it("supports defaultValue (uncontrolled)", async () => {
			const defaultValue = new Set(["2"]);

			const { getByRole, getAllByRole } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					selectionMode="single"
					defaultValue={defaultValue}
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
					)}
				/>
			));

			const listbox = getByRole("listbox");
			const options = getAllByRole("option");
			const selectedItem = options[1];

			fireEvent.focusIn(listbox);
			await Promise.resolve();

			expect(document.activeElement).toBe(selectedItem);
			expect(selectedItem).toHaveAttribute("aria-selected", "true");
			expect(selectedItem).toHaveAttribute("tabindex", "0");
		});

		it("supports value (controlled)", async () => {
			const value = new Set(["2"]);
			const onValueChangeSpy = vi.fn();

			const { getByRole, getAllByRole } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					selectionMode="single"
					value={value}
					onChange={onValueChangeSpy}
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
					)}
				/>
			));

			const listbox = getByRole("listbox");
			const options = getAllByRole("option");
			const selectedItem = options[1];

			fireEvent.focusIn(listbox);
			await Promise.resolve();

			expect(document.activeElement).toBe(selectedItem);
			expect(selectedItem).toHaveAttribute("aria-selected", "true");
			expect(selectedItem).toHaveAttribute("tabindex", "0");

			const nextSelectedItem = options[2];

			// Try select a different option via enter
			fireEvent.keyDown(nextSelectedItem, { key: "Enter" });
			await Promise.resolve();

			// Since Listbox is controlled, selection doesn't change
			expect(nextSelectedItem).toHaveAttribute("aria-selected", "false");
			expect(selectedItem).toHaveAttribute("aria-selected", "true");

			expect(onValueChangeSpy).toBeCalledTimes(1);
			expect(onValueChangeSpy.mock.calls[0][0].has("3")).toBeTruthy();
		});

		it("supports using space key to change option selection", async () => {
			const onValueChangeSpy = vi.fn();

			const { getByRole, getAllByRole } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					selectionMode="single"
					onChange={onValueChangeSpy}
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
					)}
				/>
			));

			const listbox = getByRole("listbox");
			const options = getAllByRole("option");

			fireEvent.focusIn(listbox);
			await Promise.resolve();

			const nextSelectedItem = options[2];

			// Select an option via space bar
			fireEvent.keyDown(nextSelectedItem, { key: " " });
			await Promise.resolve();

			expect(nextSelectedItem).toHaveAttribute("aria-selected", "true");

			expect(onValueChangeSpy).toBeCalledTimes(1);
			expect(onValueChangeSpy.mock.calls[0][0].has("3")).toBeTruthy();
		});

		it("does not scroll the page when selecting an option with the space key", async () => {
			const { getByRole, getAllByRole } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					selectionMode="single"
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
					)}
				/>
			));

			const listbox = getByRole("listbox");
			const options = getAllByRole("option");

			fireEvent.focusIn(listbox);
			await Promise.resolve();

			const spaceAllowedDefault = fireEvent.keyDown(options[2], { key: " " });
			await Promise.resolve();

			expect(spaceAllowedDefault).toBe(false);
			expect(options[2]).toHaveAttribute("aria-selected", "true");
		});

		it("supports using pointer up to change option selection", async () => {
			const onValueChangeSpy = vi.fn();

			const { getByRole, getAllByRole } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					selectionMode="single"
					onChange={onValueChangeSpy}
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
					)}
				/>
			));

			const listbox = getByRole("listbox");
			const options = getAllByRole("option");

			fireEvent.focusIn(listbox);
			await Promise.resolve();

			const nextSelectedItem = options[2];

			fireEvent(
				nextSelectedItem,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				nextSelectedItem,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(nextSelectedItem).toHaveAttribute("aria-selected", "true");

			expect(onValueChangeSpy).toBeCalledTimes(1);
			expect(onValueChangeSpy.mock.calls[0][0].has("3")).toBeTruthy();
		});

		it("supports disabled options", async () => {
			const onValueChangeSpy = vi.fn();

			const dataSource = [
				{ key: "1", label: "One", textValue: "One", disabled: false },
				{ key: "2", label: "Two", textValue: "Two", disabled: true },
				{ key: "3", label: "Three", textValue: "Three", disabled: false },
			];

			const { getByRole, getAllByRole } = render(() => (
				<Listbox.Root
					options={dataSource}
					selectionMode="single"
					onChange={onValueChangeSpy}
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
					)}
				/>
			));

			const listbox = getByRole("listbox");
			const options = getAllByRole("option");

			const disabledItem = options[1];

			expect(disabledItem).toHaveAttribute("aria-disabled", "true");

			// Try select the disabled option
			fireEvent(
				disabledItem,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				disabledItem,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			// Verify onValueChange is not called
			expect(onValueChangeSpy).not.toHaveBeenCalled();

			fireEvent.focusIn(listbox);
			await Promise.resolve();

			expect(document.activeElement).toBe(options[0]);

			fireEvent.keyDown(listbox, { key: "ArrowDown" });
			await Promise.resolve();

			// Verify that keyboard navigation skips the disabled option
			expect(document.activeElement).toBe(options[2]);
		});
	});

	describe("supports multi selection", () => {
		it("supports selecting multiple options", async () => {
			const onValueChangeSpy = vi.fn();

			const { getByRole, getAllByRole } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					selectionMode="multiple"
					onChange={onValueChangeSpy}
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
					)}
				/>
			));

			const listbox = getByRole("listbox");
			const options = getAllByRole("option");

			expect(listbox).toHaveAttribute("aria-multiselectable", "true");

			fireEvent(
				options[0],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				options[0],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			fireEvent(
				options[2],
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				options[2],
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(options[0]).toHaveAttribute("aria-selected", "true");
			expect(options[2]).toHaveAttribute("aria-selected", "true");

			expect(onValueChangeSpy).toBeCalledTimes(2);
			expect(onValueChangeSpy.mock.calls[0][0].has("1")).toBeTruthy();
			expect(onValueChangeSpy.mock.calls[1][0].has("3")).toBeTruthy();
		});

		it("supports multiple defaultValue (uncontrolled)", async () => {
			const onValueChangeSpy = vi.fn();

			const defaultValue = new Set(["1", "2"]);

			const { getAllByRole } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					selectionMode="multiple"
					defaultValue={defaultValue}
					onChange={onValueChangeSpy}
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
					)}
				/>
			));

			const options = getAllByRole("option");

			const firstItem = options[0];
			const secondItem = options[1];
			const thirdItem = options[2];

			expect(firstItem).toHaveAttribute("aria-selected", "true");
			expect(secondItem).toHaveAttribute("aria-selected", "true");

			// Select a different option
			fireEvent(
				thirdItem,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				thirdItem,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(thirdItem).toHaveAttribute("aria-selected", "true");

			expect(onValueChangeSpy).toBeCalledTimes(1);
			expect(onValueChangeSpy.mock.calls[0][0].has("1")).toBeTruthy();
			expect(onValueChangeSpy.mock.calls[0][0].has("2")).toBeTruthy();
			expect(onValueChangeSpy.mock.calls[0][0].has("3")).toBeTruthy();
		});

		it("supports multiple value (controlled)", async () => {
			const onValueChangeSpy = vi.fn();

			const value = new Set(["1", "2"]);

			const { getAllByRole } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					selectionMode="multiple"
					value={value}
					onChange={onValueChangeSpy}
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
					)}
				/>
			));

			const options = getAllByRole("option");

			const firstItem = options[0];
			const secondItem = options[1];
			const thirdItem = options[2];

			expect(firstItem).toHaveAttribute("aria-selected", "true");
			expect(secondItem).toHaveAttribute("aria-selected", "true");

			// Select a different option
			fireEvent(
				thirdItem,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				thirdItem,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(thirdItem).toHaveAttribute("aria-selected", "false");

			expect(onValueChangeSpy).toBeCalledTimes(1);
			expect(onValueChangeSpy.mock.calls[0][0].has("3")).toBeTruthy();
		});

		it("supports deselection", async () => {
			const onValueChangeSpy = vi.fn();

			const defaultValue = new Set(["1", "2"]);

			const { getAllByRole } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					selectionMode="multiple"
					defaultValue={defaultValue}
					onChange={onValueChangeSpy}
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
					)}
				/>
			));

			const options = getAllByRole("option");

			const firstItem = options[0];
			const secondItem = options[1];

			expect(firstItem).toHaveAttribute("aria-selected", "true");
			expect(secondItem).toHaveAttribute("aria-selected", "true");

			// Deselect first option
			fireEvent(
				firstItem,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				firstItem,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(firstItem).toHaveAttribute("aria-selected", "false");

			expect(onValueChangeSpy).toBeCalledTimes(1);
			expect(onValueChangeSpy.mock.calls[0][0].has("2")).toBeTruthy();
		});

		it("supports disabled options", async () => {
			const onValueChangeSpy = vi.fn();

			const defaultValue = new Set(["1", "2"]);

			const dataSource = [
				{ key: "1", label: "One", textValue: "One", disabled: false },
				{ key: "2", label: "Two", textValue: "Two", disabled: false },
				{ key: "3", label: "Three", textValue: "Three", disabled: true },
			];

			const { getAllByRole } = render(() => (
				<Listbox.Root
					options={dataSource}
					selectionMode="multiple"
					defaultValue={defaultValue}
					onChange={onValueChangeSpy}
					renderItem={(item) => (
						<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
					)}
				/>
			));

			const options = getAllByRole("option");

			const firstItem = options[0];
			const secondItem = options[1];
			const disabledItem = options[2];

			expect(disabledItem).toHaveAttribute("aria-disabled", "true");

			fireEvent(
				disabledItem,
				createPointerEvent("pointerdown", {
					pointerId: 1,
					pointerType: "mouse",
				}),
			);
			await Promise.resolve();

			fireEvent(
				disabledItem,
				createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
			);
			await Promise.resolve();

			expect(onValueChangeSpy).not.toHaveBeenCalled();

			expect(firstItem).toHaveAttribute("aria-selected", "true");
			expect(secondItem).toHaveAttribute("aria-selected", "true");
		});
	});

	it("supports empty selection when disallowEmptySelection is false", async () => {
		const onValueChangeSpy = vi.fn();

		const defaultValue = new Set(["2"]);

		const { getAllByRole } = render(() => (
			<Listbox.Root
				options={DATA_SOURCE}
				selectionMode="single"
				defaultValue={defaultValue}
				onChange={onValueChangeSpy}
				disallowEmptySelection={false}
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const options = getAllByRole("option");

		const secondItem = options[1];

		expect(secondItem).toHaveAttribute("aria-selected", "true");

		// Deselect second option
		fireEvent(
			secondItem,
			createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		fireEvent(
			secondItem,
			createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		expect(secondItem).toHaveAttribute("aria-selected", "false");

		expect(onValueChangeSpy).toBeCalledTimes(1);
		expect(onValueChangeSpy.mock.calls[0][0].size === 0).toBeTruthy();
	});

	it("supports type to select", async () => {
		const { getByRole, getAllByRole } = render(() => (
			<Listbox.Root
				options={DATA_SOURCE}
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const listbox = getByRole("listbox");
		const options = getAllByRole("option");

		fireEvent.focusIn(listbox);
		await Promise.resolve();

		expect(document.activeElement).toBe(options[0]);

		fireEvent.keyDown(listbox, { key: "T" });
		vi.runAllTimers();
		await Promise.resolve();

		expect(document.activeElement).toBe(options[1]);

		fireEvent.keyDown(listbox, { key: "O" });
		vi.runAllTimers();
		await Promise.resolve();

		expect(document.activeElement).toBe(options[0]);
	});

	it("resets the search text after a timeout", async () => {
		const { getByRole, getAllByRole } = render(() => (
			<Listbox.Root
				options={DATA_SOURCE}
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const listbox = getByRole("listbox");
		const options = getAllByRole("option");

		fireEvent.focusIn(listbox);
		await Promise.resolve();

		fireEvent.keyDown(listbox, { key: "O" });
		vi.runAllTimers();
		await Promise.resolve();

		expect(document.activeElement).toBe(options[0]);

		fireEvent.keyDown(listbox, { key: "O" });
		vi.runAllTimers();
		await Promise.resolve();

		expect(document.activeElement).toBe(options[0]);
	});

	it("supports aria-label on options", () => {
		const dataSource = [
			{ key: "1", label: "One", textValue: "One", disabled: false },
		];

		const { getByRole } = render(() => (
			<Listbox.Root
				options={dataSource}
				renderItem={(item) => (
					<Listbox.Item item={item} aria-label="Item">
						{item.rawValue.label}
					</Listbox.Item>
				)}
			/>
		));

		vi.runAllTimers();

		const option = getByRole("option");

		expect(option).toHaveAttribute("aria-label", "Item");
		expect(option).not.toHaveAttribute("aria-labelledby");
		expect(option).not.toHaveAttribute("aria-describedby");
	});

	it("supports complex options with aria-labelledby and aria-describedby", async () => {
		const dataSource = [
			{
				key: "1",
				label: "Label",
				description: "Description",
				textValue: "One",
				disabled: false,
			},
		];

		const { getByRole, getByText } = render(() => (
			<Listbox.Root
				options={dataSource}
				renderItem={(item) => (
					<Listbox.Item item={item}>
						<Listbox.ItemLabel>{item.rawValue.label}</Listbox.ItemLabel>
						<Listbox.ItemDescription>
							{item.rawValue.description}
						</Listbox.ItemDescription>
					</Listbox.Item>
				)}
			/>
		));

		vi.runAllTimers();

		const option = getByRole("option");
		const label = getByText("Label");
		const description = getByText("Description");

		expect(option).toHaveAttribute("aria-labelledby", label.id);
		expect(option).toHaveAttribute("aria-describedby", description.id);
	});

	it("supports aria-label", () => {
		const { getByRole } = render(() => (
			<Listbox.Root
				options={DATA_SOURCE}
				aria-label="Test"
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const listbox = getByRole("listbox");

		expect(listbox).toHaveAttribute("aria-label", "Test");
	});

	describe("item indicator", () => {
		it("should not display item indicator by default", async () => {
			const { queryByTestId } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					renderItem={(item) => (
						<Listbox.Item item={item}>
							<Listbox.ItemLabel>{item.rawValue.label}</Listbox.ItemLabel>
							<Listbox.ItemIndicator data-testid="indicator" />
						</Listbox.Item>
					)}
				/>
			));

			expect(queryByTestId("indicator")).toBeNull();
		});

		it("should display item indicator when 'selected'", async () => {
			const { getByTestId } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					value={["2"]}
					renderItem={(item) => (
						<Listbox.Item item={item}>
							<Listbox.ItemLabel>{item.rawValue.label}</Listbox.ItemLabel>
							<Listbox.ItemIndicator data-testid="indicator" />
						</Listbox.Item>
					)}
				/>
			));

			expect(getByTestId("indicator")).toBeInTheDocument();
		});

		it("should display item indicator when 'forceMount'", async () => {
			const { getAllByTestId } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					renderItem={(item) => (
						<Listbox.Item item={item}>
							<Listbox.ItemLabel>{item.rawValue.label}</Listbox.ItemLabel>
							<Listbox.ItemIndicator data-testid="indicator" forceMount />
						</Listbox.Item>
					)}
				/>
			));

			for (const indicator of getAllByTestId("indicator")) {
				expect(indicator).toBeInTheDocument();
			}
		});
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<Listbox.Root
					{...extra}
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionDisabled="disabled"
					defaultValue={["1"]}
					selectionMode="single"
					renderItem={(item) => (
						<Listbox.Item {...extra} item={item}>
							<Listbox.ItemLabel {...extra}>
								{item.rawValue.label}
							</Listbox.ItemLabel>
							<Listbox.ItemDescription {...extra}>
								Description
							</Listbox.ItemDescription>
							<Listbox.ItemIndicator {...extra} forceMount />
						</Listbox.Item>
					)}
				/>
			));

			flush();

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
			expect(container.querySelectorAll("[data-extra]").length).toBe(13);
		} finally {
			warn.mockRestore();
		}
	});
});

describe("Listbox virtualized", () => {
	it("calls a signal-driven scrollToItem without reactivity diagnostics", async () => {
		const diagnostics = captureReactivityDiagnostics();

		try {
			const first = vi.fn();
			const second = vi.fn();
			// A function passed to `createSignal` is a compute: wrap the handler.
			const [scrollToItem, setScrollToItem] = createSignal<
				(key: string) => void
			>(() => first);

			const { getByRole } = render(() => (
				<Listbox.Root
					options={DATA_SOURCE}
					virtualized
					scrollToItem={scrollToItem()}
				>
					{(items) => (
						<For each={[...items()]}>
							{(item) => (
								<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
							)}
						</For>
					)}
				</Listbox.Root>
			));
			flush();

			const listbox = getByRole("listbox");

			fireEvent.focusIn(listbox);
			await Promise.resolve();
			flush();
			fireEvent.keyDown(listbox, { key: "ArrowDown" });
			await Promise.resolve();
			flush();

			const firstCalls = first.mock.calls.length;
			expect(firstCalls).toBeGreaterThan(0);
			expect(first).toHaveBeenLastCalledWith("2");

			setScrollToItem(() => second);
			flush();
			fireEvent.keyDown(listbox, { key: "ArrowDown" });
			await Promise.resolve();
			flush();

			expect(first).toHaveBeenCalledTimes(firstCalls);
			expect(second).toHaveBeenLastCalledWith("3");
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});
});

describe("Listbox selectionBehavior reactivity", () => {
	it("follows a selectionBehavior prop change without relaying it through an effect", () => {
		const [behavior, setBehavior] = createSignal<"toggle" | "replace">(
			"toggle",
		);

		const { getAllByRole } = render(() => (
			<Listbox.Root
				options={DATA_SOURCE}
				optionValue="key"
				optionTextValue="textValue"
				optionDisabled="disabled"
				selectionMode="multiple"
				selectionBehavior={behavior()}
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));
		flush();

		const diagnostics = captureReactivityDiagnostics();

		try {
			setBehavior("replace");
			flush();

			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}

		// "replace": selecting an item replaces the previous selection.
		const [one, two] = getAllByRole("option");
		fireEvent(
			one!,
			createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
		);
		fireEvent(
			one!,
			createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
		);
		flush();
		fireEvent(
			two!,
			createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
		);
		fireEvent(
			two!,
			createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
		);
		flush();

		expect(one).toHaveAttribute("aria-selected", "false");
		expect(two).toHaveAttribute("aria-selected", "true");
	});
});

describe("Listbox typeahead", () => {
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
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	it("stays on the first matching option across multi-letter searches and handles Space mid-search (#862)", async () => {
		const options = [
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

		const onChange = vi.fn();

		const { getByRole, getAllByRole } = render(() => (
			<Listbox.Root
				options={options}
				optionValue="key"
				optionTextValue="textValue"
				optionDisabled="disabled"
				selectionMode="single"
				onChange={onChange}
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const listbox = getByRole("listbox");
		const items = getAllByRole("option");

		fireEvent.focusIn(listbox);
		await Promise.resolve();
		expect(document.activeElement).toBe(items[0]);

		for (const key of ["t", "h", "i", "s"]) {
			fireEvent.keyDown(document.activeElement!, { key });
			await Promise.resolve();
		}

		expect(document.activeElement).toBe(items[1]);
		expect(onChange).not.toHaveBeenCalled();

		// Space mid-search extends the search and must not select the focused option.
		fireEvent.keyDown(document.activeElement!, { key: " " });
		await Promise.resolve();
		expect(onChange).not.toHaveBeenCalled();

		fireEvent.keyDown(document.activeElement!, { key: "m" });
		await Promise.resolve();
		expect(document.activeElement).toBe(items[2]);
		expect(onChange).not.toHaveBeenCalled();

		// After the timeout expires, Space selects the focused option normally.
		vi.advanceTimersByTime(500);
		fireEvent.keyDown(document.activeElement!, { key: " " });
		await Promise.resolve();
		expect(onChange).toHaveBeenCalledTimes(1);
		expect(items[2]).toHaveAttribute("aria-selected", "true");
	});

	it("does not double-append Space when dispatched directly on the listbox element", async () => {
		const options = [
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

		const { getByRole, getAllByRole } = render(() => (
			<Listbox.Root
				options={options}
				optionValue="key"
				optionTextValue="textValue"
				optionDisabled="disabled"
				selectionMode="single"
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const listbox = getByRole("listbox");
		const items = getAllByRole("option");

		fireEvent.focusIn(listbox);
		await Promise.resolve();

		for (const key of ["t", "h", "i", "s", " ", "m"]) {
			fireEvent.keyDown(listbox, { key });
			await Promise.resolve();
		}

		expect(document.activeElement).toBe(items[2]);
	});

	it("does not poison the next letter when Space is pressed with no active search", async () => {
		const options = [
			{ key: "apple", label: "Apple", textValue: "Apple", disabled: false },
			{ key: "banana", label: "Banana", textValue: "Banana", disabled: false },
		];

		const { getByRole, getAllByRole } = render(() => (
			<Listbox.Root
				options={options}
				optionValue="key"
				optionTextValue="textValue"
				optionDisabled="disabled"
				selectionMode="single"
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const listbox = getByRole("listbox");
		const items = getAllByRole("option");

		fireEvent.focusIn(listbox);
		await Promise.resolve();
		expect(document.activeElement).toBe(items[0]);

		// Press Space with no active search (selects Apple), then immediately type "b".
		fireEvent.keyDown(document.activeElement!, { key: " " });
		await Promise.resolve();
		expect(items[0]).toHaveAttribute("aria-selected", "true");

		fireEvent.keyDown(document.activeElement!, { key: "b" });
		await Promise.resolve();
		expect(document.activeElement).toBe(items[1]);
	});

	it("cycles through matches when repeating the same letter, even past a doubled-letter option", async () => {
		const options = [
			{ key: "apple", label: "Apple", textValue: "Apple", disabled: false },
			{ key: "bbq", label: "Bbq", textValue: "Bbq", disabled: false },
			{ key: "berry", label: "Berry", textValue: "Berry", disabled: false },
		];

		const { getByRole, getAllByRole } = render(() => (
			<Listbox.Root
				options={options}
				optionValue="key"
				optionTextValue="textValue"
				optionDisabled="disabled"
				selectionMode="single"
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const listbox = getByRole("listbox");
		const items = getAllByRole("option");

		fireEvent.focusIn(listbox);
		await Promise.resolve();
		expect(document.activeElement).toBe(items[0]);

		fireEvent.keyDown(document.activeElement!, { key: "b" });
		await Promise.resolve();
		expect(document.activeElement).toBe(items[1]);

		fireEvent.keyDown(document.activeElement!, { key: "b" });
		await Promise.resolve();
		expect(document.activeElement).toBe(items[2]);

		fireEvent.keyDown(document.activeElement!, { key: "b" });
		await Promise.resolve();
		expect(document.activeElement).toBe(items[1]);
	});

	it("lets a consumer onKeyDown preventDefault stop typeahead", async () => {
		const options = [
			{ key: "apple", label: "Apple", textValue: "Apple", disabled: false },
			{ key: "banana", label: "Banana", textValue: "Banana", disabled: false },
		];

		const { getByRole, getAllByRole } = render(() => (
			<Listbox.Root
				options={options}
				optionValue="key"
				optionTextValue="textValue"
				optionDisabled="disabled"
				selectionMode="single"
				onKeyDown={(e) => {
					if (e.key === "b") {
						e.preventDefault();
					}
				}}
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue.label}</Listbox.Item>
				)}
			/>
		));

		const listbox = getByRole("listbox");
		const items = getAllByRole("option");

		fireEvent.focusIn(listbox);
		await Promise.resolve();
		expect(document.activeElement).toBe(items[0]);

		fireEvent.keyDown(document.activeElement!, { key: "b" });
		await Promise.resolve();
		expect(document.activeElement).toBe(items[0]);
	});
});

describe("Listbox focus move reruns", () => {
	/** Counts the nodes that rerun when focus moves from the first to the second option. */
	function countFocusMoveReruns(size: number, shouldUseVirtualFocus: boolean) {
		const options = Array.from({ length: size }, (_, i) => `Option ${i}`);

		const { getByRole, getAllByRole, unmount } = render(() => (
			<Listbox.Root
				options={options}
				selectionMode="single"
				shouldUseVirtualFocus={shouldUseVirtualFocus}
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue}</Listbox.Item>
				)}
			/>
		));
		fireEvent.focusIn(getByRole("listbox"));
		flush();

		const [first, second] = getAllByRole("option");
		expect(first).toHaveAttribute("data-highlighted");

		const reruns = captureReruns();

		try {
			fireEvent.keyDown(getByRole("listbox"), { key: "ArrowDown" });
			flush();

			expect(first).not.toHaveAttribute("data-highlighted");
			expect(second).toHaveAttribute("data-highlighted");

			return reruns.nodes().length;
		} finally {
			reruns.stop();
			unmount();
		}
	}

	it.each([
		{ focus: "DOM", shouldUseVirtualFocus: false },
		{ focus: "virtual", shouldUseVirtualFocus: true },
	])(
		"does not rerun every option with $focus focus (#943)",
		({ shouldUseVirtualFocus }) => {
			const short = countFocusMoveReruns(5, shouldUseVirtualFocus);
			const long = countFocusMoveReruns(50, shouldUseVirtualFocus);

			expect(short).toBeGreaterThan(0);
			expect(long).toBe(short);
		},
	);

	it("highlights an option whose key is the name of an object member", () => {
		const { getByRole, getAllByRole } = render(() => (
			<Listbox.Root
				options={["constructor", "__proto__", "toString"]}
				selectionMode="single"
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue}</Listbox.Item>
				)}
			/>
		));
		fireEvent.focusIn(getByRole("listbox"));
		flush();

		const highlighted = () =>
			getAllByRole("option")
				.filter((option) => option.hasAttribute("data-highlighted"))
				.map((option) => option.textContent);

		expect(highlighted()).toEqual(["constructor"]);

		fireEvent.keyDown(getByRole("listbox"), { key: "ArrowDown" });
		flush();
		expect(highlighted()).toEqual(["__proto__"]);

		fireEvent.keyDown(getByRole("listbox"), { key: "ArrowDown" });
		flush();
		expect(highlighted()).toEqual(["toString"]);
	});
});
