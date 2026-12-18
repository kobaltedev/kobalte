import { installPointerEvent } from "@kobalte/tests";
import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { createSignal, For, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { I18nProvider } from "../i18n/index.tsx";
import { destroyAnnouncer } from "../live-announcer/index.ts";
import type { TagsInputRootProps } from ".";
import * as TagsInput from ".";
import { useTagsInputContext } from "./tags-input-context.tsx";

function TagsExampleItems() {
	const context = useTagsInputContext();

	return (
		<For each={context.value()} keyed={false}>
			{(getValue, index) => (
				<TagsInput.Item data-testid="item" value={getValue()} index={index}>
					<TagsInput.ItemPreview data-testid="item-preview">
						<TagsInput.ItemText data-testid="item-text" />
						<TagsInput.ItemDeleteTrigger data-testid="item-delete">
							x
						</TagsInput.ItemDeleteTrigger>
					</TagsInput.ItemPreview>
					<TagsInput.ItemInput data-testid="item-input" />
				</TagsInput.Item>
			)}
		</For>
	);
}

function TagsExample(props: TagsInputRootProps) {
	return (
		<TagsInput.Root {...props}>
			<TagsInput.Label>Tags</TagsInput.Label>
			<TagsInput.Control data-testid="control">
				<TagsExampleItems />
				<TagsInput.Input data-testid="input" />
			</TagsInput.Control>
			<TagsInput.ClearTrigger data-testid="clear">Clear</TagsInput.ClearTrigger>
			<TagsInput.Description data-testid="description">
				Press enter to add a tag
			</TagsInput.Description>
			<TagsInput.ErrorMessage data-testid="error">
				Invalid tag
			</TagsInput.ErrorMessage>
			<TagsInput.HiddenInput />
		</TagsInput.Root>
	);
}

describe("TagsInput", () => {
	afterEach(() => {
		document.documentElement.removeAttribute("dir");
		cleanup();
		destroyAnnouncer();
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	installPointerEvent();

	it("renders the provided default tags", () => {
		const { getAllByTestId } = render(() => (
			<TagsExample defaultValue={["red", "green"]} />
		));

		const items = getAllByTestId("item-text");

		expect(items).toHaveLength(2);
		expect(items[0]).toHaveTextContent("red");
		expect(items[1]).toHaveTextContent("green");
	});

	it("root has role='group' and reflects the empty state", () => {
		const { getByRole } = render(() => <TagsExample />);

		const root = getByRole("group");

		expect(root).toHaveAttribute("data-empty", "");
	});

	it("typing then pressing Enter adds a tag and clears the input", () => {
		const { getByTestId, queryAllByTestId } = render(() => <TagsExample />);

		const input = getByTestId("input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "blue" } });
		flush();

		fireEvent.keyDown(input, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(1);
		expect(queryAllByTestId("item-text")[0]).toHaveTextContent("blue");
		expect(input.value).toBe("");
	});

	it("typing the delimiter immediately commits the tag", () => {
		const { getByTestId, queryAllByTestId } = render(() => <TagsExample />);

		const input = getByTestId("input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "red," } });
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(1);
		expect(queryAllByTestId("item-text")[0]).toHaveTextContent("red");
		expect(input.value).toBe("");
	});

	it("Backspace on an empty input removes the last tag", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a", "b"]} />
		));

		const input = getByTestId("input") as HTMLInputElement;

		fireEvent.keyDown(input, { key: "Backspace" });
		flush();

		const items = queryAllByTestId("item-text");
		expect(items).toHaveLength(1);
		expect(items[0]).toHaveTextContent("a");
	});

	it("rejects duplicate tags by default", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["red"]} />
		));

		const input = getByTestId("input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "red" } });
		flush();
		fireEvent.keyDown(input, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(1);
	});

	it("allows duplicate tags when allowDuplicates is true", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["red"]} allowDuplicates />
		));

		const input = getByTestId("input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "red" } });
		flush();
		fireEvent.keyDown(input, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(2);
	});

	it("respects the max tag count", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a", "b"]} max={2} />
		));

		const input = getByTestId("input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "c" } });
		flush();
		fireEvent.keyDown(input, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(2);
	});

	it("rejects tags that fail the validate function", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample validate={({ value }) => value !== "bad"} />
		));

		const input = getByTestId("input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "bad" } });
		flush();
		fireEvent.keyDown(input, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(0);

		fireEvent.input(input, { target: { value: "good" } });
		flush();
		fireEvent.keyDown(input, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(1);
		expect(queryAllByTestId("item-text")[0]).toHaveTextContent("good");
	});

	it("clicking an item's delete trigger removes that tag", () => {
		const { getAllByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a", "b", "c"]} />
		));

		const deleteTriggers = getAllByTestId("item-delete");

		fireEvent.click(deleteTriggers[1]);
		flush();

		const items = queryAllByTestId("item-text");
		expect(items).toHaveLength(2);
		expect(items[0]).toHaveTextContent("a");
		expect(items[1]).toHaveTextContent("c");
	});

	it("clear trigger removes every tag and disables itself when empty", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a", "b"]} />
		));

		const clearTrigger = getByTestId("clear") as HTMLButtonElement;

		expect(clearTrigger).not.toBeDisabled();

		fireEvent.click(clearTrigger);
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(0);
		expect(clearTrigger).toBeDisabled();
	});

	it("ArrowLeft from an empty input focuses the last tag", () => {
		const { getByTestId, getAllByTestId } = render(() => (
			<TagsExample defaultValue={["a", "b"]} />
		));

		const input = getByTestId("input") as HTMLInputElement;
		input.focus();
		flush();

		fireEvent.keyDown(input, { key: "ArrowLeft" });
		flush();

		const items = getAllByTestId("item");
		expect(document.activeElement).toBe(items[1]);
	});

	it("ArrowLeft/ArrowRight navigate between tags and ArrowRight exits back to the input", () => {
		const { getByTestId, getAllByTestId } = render(() => (
			<TagsExample defaultValue={["a", "b", "c"]} />
		));

		const items = getAllByTestId("item");

		items[1].focus();
		flush();

		fireEvent.keyDown(items[1], { key: "ArrowLeft" });
		flush();
		expect(document.activeElement).toBe(items[0]);

		fireEvent.keyDown(items[0], { key: "ArrowRight" });
		flush();
		expect(document.activeElement).toBe(items[1]);

		fireEvent.keyDown(items[1], { key: "ArrowRight" });
		flush();
		expect(document.activeElement).toBe(items[2]);

		fireEvent.keyDown(items[2], { key: "ArrowRight" });
		flush();
		expect(document.activeElement).toBe(getByTestId("input"));
	});

	it("Enter on a focused tag enters edit mode and commits the new value", () => {
		const { getAllByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a"]} />
		));

		const item = getAllByTestId("item")[0];
		item.focus();
		flush();

		fireEvent.keyDown(item, { key: "Enter" });
		flush();

		const itemInput = queryAllByTestId("item-input")[0] as HTMLInputElement;
		expect(itemInput).toBeInTheDocument();

		fireEvent.input(itemInput, { target: { value: "renamed" } });
		flush();
		fireEvent.keyDown(itemInput, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-input")).toHaveLength(0);
		expect(queryAllByTestId("item-text")[0]).toHaveTextContent("renamed");
	});

	it("Escape cancels an in-progress edit", () => {
		const { getAllByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a"]} />
		));

		const item = getAllByTestId("item")[0];
		item.focus();
		flush();

		fireEvent.keyDown(item, { key: "Enter" });
		flush();

		const itemInput = queryAllByTestId("item-input")[0] as HTMLInputElement;
		fireEvent.input(itemInput, { target: { value: "changed" } });
		flush();
		fireEvent.keyDown(itemInput, { key: "Escape" });
		flush();

		expect(queryAllByTestId("item-input")).toHaveLength(0);
		expect(queryAllByTestId("item-text")[0]).toHaveTextContent("a");
	});

	it("supports controlled value/onChange", () => {
		const onChange = vi.fn();

		function Controlled() {
			const [value, setValue] = createSignal<string[]>(["a"]);

			return (
				<TagsExample
					value={value()}
					onChange={(v) => {
						setValue(v);
						onChange(v);
					}}
				/>
			);
		}

		const { getByTestId, queryAllByTestId } = render(() => <Controlled />);

		const input = getByTestId("input") as HTMLInputElement;
		fireEvent.input(input, { target: { value: "b" } });
		flush();
		fireEvent.keyDown(input, { key: "Enter" });
		flush();

		expect(onChange).toHaveBeenCalledWith(["a", "b"]);
		expect(queryAllByTestId("item-text")).toHaveLength(2);
	});

	it("disabled tags input blocks adding and removing tags", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a"]} disabled />
		));

		const input = getByTestId("input") as HTMLInputElement;
		expect(input).toBeDisabled();

		fireEvent.input(input, { target: { value: "b" } });
		flush();
		fireEvent.keyDown(input, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(1);
		expect(queryAllByTestId("item-delete")[0]).toBeDisabled();
	});

	it("readOnly blocks removal but the input stays focusable", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a"]} readOnly />
		));

		const input = getByTestId("input") as HTMLInputElement;
		expect(input).toHaveAttribute("readonly");

		fireEvent.keyDown(input, { key: "Backspace" });
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(1);
	});

	it("renders one hidden input per tag for native form submission", () => {
		const { container } = render(() => (
			<TagsExample name="fruits" defaultValue={["apple", "banana"]} />
		));

		const hiddenInputs = container.querySelectorAll(
			'input[type="hidden"][name="fruits"]',
		);

		expect(hiddenInputs).toHaveLength(2);
		expect((hiddenInputs[0] as HTMLInputElement).value).toBe("apple");
		expect((hiddenInputs[1] as HTMLInputElement).value).toBe("banana");
	});

	it("reflects validationState as data-invalid on the root", () => {
		const { getByRole } = render(() => (
			<TagsExample validationState="invalid" />
		));

		expect(getByRole("group")).toHaveAttribute("data-invalid", "");
	});

	it("typing several delimiters commits every complete segment at once", () => {
		const onChange = vi.fn();
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample onChange={onChange} />
		));

		const input = getByTestId("input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "a,b,c" } });
		flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith(["a", "b"]);
		expect(queryAllByTestId("item-text").map((el) => el.textContent)).toEqual([
			"a",
			"b",
		]);
		expect(input.value).toBe("c");
	});

	it("keeps a rejected tag in the input when the delimiter is typed", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a"]} />
		));

		const input = getByTestId("input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "a," } });
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(1);
		expect(input.value).toBe("a");
	});

	it("supports a RegExp delimiter", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample delimiter={/[\s,]+/} />
		));

		const input = getByTestId("input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "a b,c" } });
		flush();

		expect(queryAllByTestId("item-text").map((el) => el.textContent)).toEqual([
			"a",
			"b",
		]);
		expect(input.value).toBe("c");
	});

	it("addOnPaste splits pasted text into tags, keeping rejected ones in the input", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample addOnPaste defaultValue={["b"]} />
		));

		const input = getByTestId("input") as HTMLInputElement;

		fireEvent.paste(input, {
			clipboardData: { getData: () => "a, b ,c" },
		});
		flush();

		expect(queryAllByTestId("item-text").map((el) => el.textContent)).toEqual([
			"b",
			"a",
			"c",
		]);
		expect(input.value).toBe(" b ");
	});

	it("pasting without addOnPaste keeps the text in the input", () => {
		const { getByTestId, queryAllByTestId } = render(() => <TagsExample />);

		const input = getByTestId("input") as HTMLInputElement;

		fireEvent.paste(input, {
			clipboardData: { getData: () => "a,b" },
		});
		fireEvent.input(input, {
			target: { value: "a,b" },
			inputType: "insertFromPaste",
		});
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(0);
		expect(input.value).toBe("a,b");
	});

	it("calls onValueInvalid with the reason a tag was rejected", () => {
		const onValueInvalid = vi.fn();
		const { getByTestId } = render(() => (
			<TagsExample
				defaultValue={["a"]}
				max={2}
				validate={({ value }) => value !== "bad"}
				onValueInvalid={onValueInvalid}
			/>
		));

		const input = getByTestId("input") as HTMLInputElement;

		const submit = (value: string) => {
			fireEvent.input(input, { target: { value } });
			flush();
			fireEvent.keyDown(input, { key: "Enter" });
			flush();
		};

		submit("a");
		expect(onValueInvalid).toHaveBeenLastCalledWith({
			value: "a",
			reason: "duplicate",
		});

		submit("bad");
		expect(onValueInvalid).toHaveBeenLastCalledWith({
			value: "bad",
			reason: "invalidTag",
		});

		submit("b");
		submit("c");
		expect(onValueInvalid).toHaveBeenLastCalledWith({
			value: "c",
			reason: "rangeOverflow",
		});
		expect(onValueInvalid).toHaveBeenCalledTimes(3);
	});

	it("allowOverflow accepts tags past max and marks the field invalid", () => {
		const { getByTestId, getByRole, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a"]} max={1} allowOverflow />
		));

		expect(getByRole("group")).not.toHaveAttribute("data-invalid");

		const input = getByTestId("input") as HTMLInputElement;
		fireEvent.input(input, { target: { value: "b" } });
		flush();
		fireEvent.keyDown(input, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(2);
		expect(getByRole("group")).toHaveAttribute("data-invalid", "");
		expect(input).toHaveAttribute("aria-invalid", "true");
	});

	it("sanitizes and truncates new tags", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample
				maxLength={3}
				sanitizeValue={(value) => value.trim().toLowerCase()}
			/>
		));

		const input = getByTestId("input") as HTMLInputElement;
		fireEvent.input(input, { target: { value: "  HELLO  " } });
		flush();
		fireEvent.keyDown(input, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-text")[0]).toHaveTextContent("hel");
	});

	it('blurBehavior="add" commits the leftover text on blur', () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample blurBehavior="add" />
		));

		const input = getByTestId("input") as HTMLInputElement;
		fireEvent.input(input, { target: { value: "x" } });
		flush();
		fireEvent.blur(input);
		flush();

		expect(queryAllByTestId("item-text")[0]).toHaveTextContent("x");
		expect(input.value).toBe("");
	});

	it('blurBehavior="clear" discards the leftover text on blur', () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsExample blurBehavior="clear" />
		));

		const input = getByTestId("input") as HTMLInputElement;
		fireEvent.input(input, { target: { value: "x" } });
		flush();
		fireEvent.blur(input);
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(0);
		expect(input.value).toBe("");
	});

	it("keeps the leftover text on blur by default", () => {
		const { getByTestId, queryAllByTestId } = render(() => <TagsExample />);

		const input = getByTestId("input") as HTMLInputElement;
		fireEvent.input(input, { target: { value: "x" } });
		flush();
		fireEvent.blur(input);
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(0);
		expect(input.value).toBe("x");
	});

	it("double click on a tag enters edit mode", () => {
		const { getAllByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a"]} />
		));

		fireEvent.dblClick(getAllByTestId("item")[0]);
		flush();

		expect(queryAllByTestId("item-input")).toHaveLength(1);
		expect(queryAllByTestId("item-preview")).toHaveLength(0);
	});

	it("editable={false} prevents editing but still allows removal", () => {
		const { getAllByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a", "b"]} editable={false} />
		));

		const item = getAllByTestId("item")[0];
		fireEvent.dblClick(item);
		flush();
		fireEvent.keyDown(item, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-input")).toHaveLength(0);

		fireEvent.keyDown(item, { key: "Delete" });
		flush();

		expect(queryAllByTestId("item-text").map((el) => el.textContent)).toEqual([
			"b",
		]);
	});

	it("rejects an edit that would duplicate another tag", () => {
		const onValueInvalid = vi.fn();
		const { getAllByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a", "b"]} onValueInvalid={onValueInvalid} />
		));

		fireEvent.dblClick(getAllByTestId("item")[1]);
		flush();

		const itemInput = queryAllByTestId("item-input")[0] as HTMLInputElement;
		fireEvent.input(itemInput, { target: { value: "a" } });
		flush();
		fireEvent.keyDown(itemInput, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-text").map((el) => el.textContent)).toEqual([
			"a",
			"b",
		]);
		expect(onValueInvalid).toHaveBeenCalledWith({
			value: "a",
			reason: "duplicate",
		});
	});

	it("a disabled item can't be removed or edited", () => {
		const { getAllByTestId, queryAllByTestId } = render(() => (
			<TagsInput.Root defaultValue={["a"]}>
				<TagsInput.Item data-testid="item" value="a" index={0} disabled>
					<TagsInput.ItemPreview>
						<TagsInput.ItemText data-testid="item-text" />
						<TagsInput.ItemDeleteTrigger data-testid="item-delete" />
					</TagsInput.ItemPreview>
					<TagsInput.ItemInput data-testid="item-input" />
				</TagsInput.Item>
			</TagsInput.Root>
		));

		const item = getAllByTestId("item")[0];
		expect(item).toHaveAttribute("data-disabled", "");
		expect(item).toHaveAttribute("aria-disabled", "true");
		expect(getAllByTestId("item-delete")[0]).toBeDisabled();

		fireEvent.keyDown(item, { key: "Backspace" });
		fireEvent.keyDown(item, { key: "Delete" });
		fireEvent.keyDown(item, { key: "Enter" });
		fireEvent.dblClick(item);
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(1);
		expect(queryAllByTestId("item-input")).toHaveLength(0);
	});

	it("skips disabled tags during arrow navigation and Backspace from the input", () => {
		const { getByTestId, getAllByTestId, queryAllByTestId } = render(() => (
			<TagsInput.Root defaultValue={["a", "b", "c", "d"]}>
				{(state) => (
					<>
						<TagsInput.Control>
							<For each={state.value()} keyed={false}>
								{(value, index) => (
									<TagsInput.Item
										data-testid="item"
										value={value()}
										index={index}
										disabled={value() === "b" || value() === "d"}
									>
										<TagsInput.ItemText data-testid="item-text" />
									</TagsInput.Item>
								)}
							</For>
							<TagsInput.Input data-testid="input" />
						</TagsInput.Control>
					</>
				)}
			</TagsInput.Root>
		));

		const input = getByTestId("input") as HTMLInputElement;
		const items = getAllByTestId("item");

		expect(items[0]).not.toHaveAttribute("aria-disabled");
		expect(items[1]).toHaveAttribute("aria-disabled", "true");
		expect(items[2]).not.toHaveAttribute("aria-disabled");
		expect(items[3]).toHaveAttribute("aria-disabled", "true");

		// Backspace from empty input must not remove trailing disabled tag "d".
		input.focus();
		flush();
		fireEvent.keyDown(input, { key: "Backspace" });
		flush();
		expect(queryAllByTestId("item-text").map((el) => el.textContent)).toEqual([
			"a",
			"b",
			"c",
			"d",
		]);

		// ArrowLeft from input skips disabled "d" and lands on "c".
		fireEvent.keyDown(input, { key: "ArrowLeft" });
		flush();
		expect(document.activeElement).toBe(items[2]);

		// ArrowLeft from "c" skips disabled "b" and lands on "a".
		fireEvent.keyDown(items[2], { key: "ArrowLeft" });
		flush();
		expect(document.activeElement).toBe(items[0]);

		// ArrowRight from "a" skips disabled "b" and lands on "c".
		fireEvent.keyDown(items[0], { key: "ArrowRight" });
		flush();
		expect(document.activeElement).toBe(items[2]);

		// ArrowRight from "c" skips trailing disabled "d" and exits to input.
		fireEvent.keyDown(items[2], { key: "ArrowRight" });
		flush();
		expect(document.activeElement).toBe(input);

		// Deleting "c" skips disabled "b" and focuses "a".
		items[2].focus();
		flush();
		fireEvent.keyDown(items[2], { key: "Backspace" });
		flush();
		expect(queryAllByTestId("item-text").map((el) => el.textContent)).toEqual([
			"a",
			"b",
			"d",
		]);
		expect(document.activeElement).toBe(getAllByTestId("item")[0]);

		// Deleting "a" leaves only disabled tags, so focus moves to the input.
		fireEvent.keyDown(getAllByTestId("item")[0], { key: "Delete" });
		flush();
		expect(queryAllByTestId("item-text").map((el) => el.textContent)).toEqual([
			"b",
			"d",
		]);
		expect(document.activeElement).toBe(input);
	});

	it("a focused disabled tag allows arrow keys to move focus off it without editing or deleting", () => {
		const [disableMiddle, setDisableMiddle] = createSignal(false);

		const { getByTestId, getAllByTestId, queryAllByTestId } = render(() => (
			<TagsInput.Root defaultValue={["a", "b", "c"]}>
				{(state) => (
					<TagsInput.Control>
						<For each={state.value()} keyed={false}>
							{(value, index) => (
								<TagsInput.Item
									data-testid="item"
									value={value()}
									index={index}
									disabled={value() === "b" && disableMiddle()}
								>
									<TagsInput.ItemPreview>
										<TagsInput.ItemText data-testid="item-text" />
									</TagsInput.ItemPreview>
									<TagsInput.ItemInput data-testid="item-input" />
								</TagsInput.Item>
							)}
						</For>
						<TagsInput.Input data-testid="input" />
					</TagsInput.Control>
				)}
			</TagsInput.Root>
		));

		const items = getAllByTestId("item");

		// Focus tag "b" while enabled, then disable it while focused.
		items[1].focus();
		flush();
		setDisableMiddle(true);
		flush();

		expect(items[1]).toHaveAttribute("aria-disabled", "true");
		expect(document.activeElement).toBe(items[1]);

		// Backspace, Delete, and Enter do not delete or edit the disabled tag.
		fireEvent.keyDown(items[1], { key: "Backspace" });
		fireEvent.keyDown(items[1], { key: "Delete" });
		fireEvent.keyDown(items[1], { key: "Enter" });
		flush();
		expect(queryAllByTestId("item-text")).toHaveLength(3);
		expect(queryAllByTestId("item-input")).toHaveLength(0);

		// ArrowLeft moves focus off the disabled tag to "a".
		fireEvent.keyDown(items[1], { key: "ArrowLeft" });
		flush();
		expect(document.activeElement).toBe(items[0]);

		// Re-focus "b" (by enabling briefly, focusing, disabling) and test ArrowRight.
		setDisableMiddle(false);
		flush();
		items[1].focus();
		flush();
		setDisableMiddle(true);
		flush();

		fireEvent.keyDown(items[1], { key: "ArrowRight" });
		flush();
		expect(document.activeElement).toBe(items[2]);

		// ArrowRight from "c" moves to input.
		fireEvent.keyDown(items[2], { key: "ArrowRight" });
		flush();
		expect(document.activeElement).toBe(getByTestId("input"));
	});

	it("labels the delete and clear triggers, and lets translations override them", () => {
		const { getAllByTestId, getByTestId, unmount } = render(() => (
			<TagsExample defaultValue={["a"]} />
		));

		expect(getAllByTestId("item-delete")[0]).toHaveAttribute(
			"aria-label",
			"Delete tag a",
		);
		expect(getAllByTestId("item-delete")[0]).toHaveAttribute("tabindex", "-1");
		expect(getByTestId("clear")).toHaveAttribute(
			"aria-label",
			"Clear all tags",
		);

		unmount();

		const translated = render(() => (
			<TagsExample
				defaultValue={["a"]}
				translations={{
					...TagsInput.TAGS_INPUT_INTL_TRANSLATIONS,
					deleteTagTriggerLabel: (value) => `Supprimer ${value}`,
				}}
			/>
		));

		expect(translated.getAllByTestId("item-delete")[0]).toHaveAttribute(
			"aria-label",
			"Supprimer a",
		);
	});

	it("announces added and removed tags to screen readers", () => {
		const { getByTestId } = render(() => <TagsExample defaultValue={["a"]} />);

		const input = getByTestId("input") as HTMLInputElement;
		fireEvent.input(input, { target: { value: "b" } });
		flush();
		fireEvent.keyDown(input, { key: "Enter" });
		flush();

		const politeLog = document.querySelector('[aria-live="polite"]');
		expect(politeLog).toHaveTextContent("Added tag b");

		fireEvent.keyDown(input, { key: "Backspace" });
		flush();

		expect(politeLog).toHaveTextContent("Removed tag b");

		fireEvent.input(input, { target: { value: "c,d," } });
		flush();

		expect(politeLog).toHaveTextContent("Added 2 tags");
	});

	it("clear trigger moves focus to the input", () => {
		const { getByTestId } = render(() => <TagsExample defaultValue={["a"]} />);

		fireEvent.click(getByTestId("clear"));
		flush();

		expect(document.activeElement).toBe(getByTestId("input"));
	});

	it("exposes its state through a render prop", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<TagsInput.Root defaultValue={["a"]} max={2}>
				{(state) => (
					<>
						<For each={state.value()} keyed={false}>
							{(value, index) => (
								<TagsInput.Item value={value()} index={index}>
									<TagsInput.ItemText data-testid="item-text" />
								</TagsInput.Item>
							)}
						</For>
						<TagsInput.Input data-testid="input" />
						<span data-testid="at-max">{String(state.isAtMax())}</span>
					</>
				)}
			</TagsInput.Root>
		));

		expect(getByTestId("at-max")).toHaveTextContent("false");

		const input = getByTestId("input") as HTMLInputElement;
		fireEvent.input(input, { target: { value: "b" } });
		flush();
		fireEvent.keyDown(input, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(2);
		expect(getByTestId("at-max")).toHaveTextContent("true");
	});

	it("resets to the default value when the owning form is reset", () => {
		const { getByTestId, queryAllByTestId } = render(() => (
			<form data-testid="form">
				<TagsExample defaultValue={["a"]} />
			</form>
		));

		const input = getByTestId("input") as HTMLInputElement;
		fireEvent.input(input, { target: { value: "b" } });
		flush();
		fireEvent.keyDown(input, { key: "Enter" });
		flush();
		expect(queryAllByTestId("item-text")).toHaveLength(2);

		fireEvent.reset(getByTestId("form"));
		flush();

		expect(queryAllByTestId("item-text")).toHaveLength(1);
	});

	it("drops the highlight from tags once focus moves back to the input", () => {
		const { getAllByTestId, getByTestId } = render(() => (
			<TagsExample defaultValue={["a", "b"]} />
		));

		const items = getAllByTestId("item");
		items[1].focus();
		flush();
		expect(items[1]).toHaveAttribute("data-highlighted", "");

		fireEvent.keyDown(items[1], { key: "ArrowRight" });
		flush();

		expect(document.activeElement).toBe(getByTestId("input"));
		expect(items[1]).not.toHaveAttribute("data-highlighted");
	});
	it("ArrowLeft re-enters the last tag after returning to the input", () => {
		const { getByTestId, getAllByTestId } = render(() => (
			<TagsExample defaultValue={["a", "b"]} />
		));

		const input = getByTestId("input") as HTMLInputElement;
		const items = getAllByTestId("item");

		input.focus();
		flush();

		fireEvent.keyDown(input, { key: "ArrowLeft" });
		flush();
		expect(document.activeElement).toBe(items[1]);

		fireEvent.keyDown(items[1], { key: "ArrowRight" });
		flush();
		expect(document.activeElement).toBe(input);

		fireEvent.keyDown(input, { key: "ArrowLeft" });
		flush();
		expect(document.activeElement).toBe(items[1]);

		fireEvent.keyDown(items[1], { key: "ArrowRight" });
		flush();
		fireEvent.keyDown(input, { key: "ArrowLeft" });
		flush();
		expect(document.activeElement).toBe(items[1]);
	});

	it("focusItemAt from the context moves focus back to an already-roving tag", () => {
		let focusItemAt: ((index: number) => void) | undefined;

		function Capture() {
			focusItemAt = useTagsInputContext().focusItemAt;
			return null;
		}

		const { getByTestId, getAllByTestId } = render(() => (
			<TagsInput.Root defaultValue={["a", "b"]}>
				<Capture />
				<TagsExampleItems />
				<TagsInput.Input data-testid="input" />
			</TagsInput.Root>
		));

		const items = getAllByTestId("item");

		focusItemAt?.(0);
		flush();
		expect(document.activeElement).toBe(items[0]);

		getByTestId("input").focus();
		flush();

		focusItemAt?.(0);
		flush();
		expect(document.activeElement).toBe(items[0]);
	});

	it("Backspace on the last focused tag moves focus to the previous tag", () => {
		const { getAllByTestId } = render(() => (
			<TagsExample defaultValue={["a", "b", "c"]} />
		));

		let items = getAllByTestId("item");
		items[2].focus();
		flush();

		fireEvent.keyDown(items[2], { key: "Backspace" });
		flush();

		items = getAllByTestId("item");
		expect(items).toHaveLength(2);
		expect(document.activeElement).toBe(items[1]);
	});

	it("required only blocks form submission while there are no tags", () => {
		const { getByTestId } = render(() => (
			<form data-testid="form">
				<TagsExample name="t" required defaultValue={["a"]} />
			</form>
		));

		const form = getByTestId("form") as HTMLFormElement;
		const input = getByTestId("input") as HTMLInputElement;

		expect(input).toHaveAttribute("aria-required", "true");
		expect(form.checkValidity()).toBe(true);

		fireEvent.keyDown(input, { key: "Backspace" });
		flush();

		expect(
			getByTestId("control").querySelectorAll("[data-testid=item]"),
		).toHaveLength(0);
		expect(form.checkValidity()).toBe(false);
	});

	it("labels the edit field of a tag, and lets props override it", () => {
		const { getAllByTestId, queryAllByTestId } = render(() => (
			<TagsExample defaultValue={["a"]} />
		));

		const item = getAllByTestId("item")[0];
		item.focus();
		flush();
		fireEvent.keyDown(item, { key: "Enter" });
		flush();

		expect(queryAllByTestId("item-input")[0]).toHaveAttribute(
			"aria-label",
			"Edit tag a",
		);
		cleanup();

		const custom = render(() => (
			<TagsInput.Root defaultValue={["a"]}>
				<For each={["a"]}>
					{(value, index) => (
						<TagsInput.Item data-testid="item" value={value} index={index()}>
							<TagsInput.ItemInput
								data-testid="item-input"
								aria-label="Rename"
							/>
						</TagsInput.Item>
					)}
				</For>
			</TagsInput.Root>
		));

		fireEvent.dblClick(custom.getAllByTestId("item")[0]);
		flush();

		expect(custom.getAllByTestId("item-input")[0]).toHaveAttribute(
			"aria-label",
			"Rename",
		);
	});

	it("names the root group after the label", () => {
		const { getByRole, getByText } = render(() => <TagsExample />);

		const label = getByText("Tags");
		const group = getByRole("group");

		expect(label.id).toBeTruthy();
		expect(group).toHaveAttribute("aria-labelledby", label.id);
	});

	it("keeps a user aria-labelledby on the root group", () => {
		const { getByRole, getByText } = render(() => (
			<TagsExample aria-labelledby="external" />
		));

		expect(getByRole("group")).toHaveAttribute(
			"aria-labelledby",
			`external ${getByText("Tags").id}`,
		);
	});

	describe("arrow key direction (RTL / dir)", () => {
		it("follows dir=rtl on the document when the locale is LTR", () => {
			document.documentElement.setAttribute("dir", "rtl");

			const { getByTestId, getAllByTestId } = render(() => (
				<TagsExample defaultValue={["a", "b", "c"]} />
			));

			const input = getByTestId("input") as HTMLInputElement;
			const items = getAllByTestId("item");

			input.focus();
			flush();

			// ArrowLeft does not enter tags in RTL.
			fireEvent.keyDown(input, { key: "ArrowLeft" });
			flush();
			expect(document.activeElement).toBe(input);

			// ArrowRight enters the last tag ("c").
			fireEvent.keyDown(input, { key: "ArrowRight" });
			flush();
			expect(document.activeElement).toBe(items[2]);

			// ArrowRight moves to previous tags ("b", then "a").
			fireEvent.keyDown(items[2], { key: "ArrowRight" });
			flush();
			expect(document.activeElement).toBe(items[1]);

			fireEvent.keyDown(items[1], { key: "ArrowRight" });
			flush();
			expect(document.activeElement).toBe(items[0]);

			// ArrowLeft moves to next tags ("b", "c"), then back to input.
			fireEvent.keyDown(items[0], { key: "ArrowLeft" });
			flush();
			expect(document.activeElement).toBe(items[1]);

			fireEvent.keyDown(items[1], { key: "ArrowLeft" });
			flush();
			expect(document.activeElement).toBe(items[2]);

			fireEvent.keyDown(items[2], { key: "ArrowLeft" });
			flush();
			expect(document.activeElement).toBe(input);
		});

		it("follows dir=rtl on an ancestor element", () => {
			const { getByTestId, getAllByTestId } = render(() => (
				<div dir="rtl">
					<TagsExample defaultValue={["a", "b"]} />
				</div>
			));

			const input = getByTestId("input") as HTMLInputElement;
			const items = getAllByTestId("item");

			input.focus();
			flush();

			fireEvent.keyDown(input, { key: "ArrowRight" });
			flush();
			expect(document.activeElement).toBe(items[1]);

			fireEvent.keyDown(items[1], { key: "ArrowRight" });
			flush();
			expect(document.activeElement).toBe(items[0]);

			fireEvent.keyDown(items[0], { key: "ArrowLeft" });
			flush();
			expect(document.activeElement).toBe(items[1]);

			fireEvent.keyDown(items[1], { key: "ArrowLeft" });
			flush();
			expect(document.activeElement).toBe(input);
		});

		it("falls back to the locale direction without a dir attribute", () => {
			const { getByTestId, getAllByTestId } = render(() => (
				<I18nProvider locale="ar">
					<TagsExample defaultValue={["a", "b"]} />
				</I18nProvider>
			));

			const input = getByTestId("input") as HTMLInputElement;
			const items = getAllByTestId("item");

			input.focus();
			flush();

			fireEvent.keyDown(input, { key: "ArrowRight" });
			flush();
			expect(document.activeElement).toBe(items[1]);

			fireEvent.keyDown(items[1], { key: "ArrowLeft" });
			flush();
			expect(document.activeElement).toBe(input);
		});

		it("lets dir=ltr win over an RTL locale", () => {
			const { getByTestId, getAllByTestId } = render(() => (
				<I18nProvider locale="ar">
					<div dir="ltr">
						<TagsExample defaultValue={["a", "b"]} />
					</div>
				</I18nProvider>
			));

			const input = getByTestId("input") as HTMLInputElement;
			const items = getAllByTestId("item");

			input.focus();
			flush();

			fireEvent.keyDown(input, { key: "ArrowLeft" });
			flush();
			expect(document.activeElement).toBe(items[1]);

			fireEvent.keyDown(items[1], { key: "ArrowRight" });
			flush();
			expect(document.activeElement).toBe(input);
		});

		it("falls back to the locale direction for dir=auto", () => {
			const { getByTestId, getAllByTestId } = render(() => (
				<div dir="auto">
					<TagsExample defaultValue={["a", "b"]} />
				</div>
			));

			const input = getByTestId("input") as HTMLInputElement;
			const items = getAllByTestId("item");

			input.focus();
			flush();

			fireEvent.keyDown(input, { key: "ArrowLeft" });
			flush();
			expect(document.activeElement).toBe(items[1]);
		});
	});
});
