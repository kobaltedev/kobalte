import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { createSignal, For, flush } from "solid-js";
import * as Combobox from ".";

interface DataSourceItem {
	key: string;
	label: string;
}

const DATA_SOURCE: DataSourceItem[] = [
	{ key: "apple", label: "Apple" },
	{ key: "banana", label: "Banana" },
	{ key: "cherry", label: "Cherry" },
];

function ComboboxExample(props: { readOnly?: boolean }) {
	const [value, setValue] = createSignal<DataSourceItem[]>([...DATA_SOURCE]);

	return (
		<Combobox.Root<DataSourceItem>
			multiple
			readOnly={props.readOnly}
			value={value()}
			onChange={(v) => setValue(v)}
			options={DATA_SOURCE}
			optionValue="key"
			optionTextValue="label"
			optionLabel="label"
			itemComponent={(props) => (
				<Combobox.Item item={props.item}>
					{props.item.rawValue.label}
				</Combobox.Item>
			)}
		>
			<Combobox.Control<DataSourceItem> data-testid="control">
				{(state) => (
					<>
						<For each={state.selectedOptions()} keyed={false}>
							{(getOption, index) => (
								<Combobox.ControlItem
									data-testid="chip"
									option={getOption()}
									index={index}
									textValue={getOption().label}
								>
									{getOption().label}
								</Combobox.ControlItem>
							)}
						</For>
						<Combobox.Input data-testid="input" />
					</>
				)}
			</Combobox.Control>
		</Combobox.Root>
	);
}

describe("Combobox.ControlItem", () => {
	afterEach(() => {
		cleanup();
	});

	it("ArrowLeft/ArrowRight navigate between chips and ArrowRight exits back to the input", () => {
		const { getByTestId, getAllByTestId } = render(() => <ComboboxExample />);

		const chips = getAllByTestId("chip");

		chips[1].focus();
		flush();

		fireEvent.keyDown(chips[1], { key: "ArrowLeft" });
		flush();
		expect(document.activeElement).toBe(chips[0]);

		fireEvent.keyDown(chips[0], { key: "ArrowRight" });
		flush();
		expect(document.activeElement).toBe(chips[1]);

		fireEvent.keyDown(chips[1], { key: "ArrowRight" });
		flush();
		expect(document.activeElement).toBe(chips[2]);

		fireEvent.keyDown(chips[2], { key: "ArrowRight" });
		flush();
		expect(document.activeElement).toBe(getByTestId("input"));
	});

	it("Backspace on a focused chip removes it and refocuses a neighbor", () => {
		const { getAllByTestId } = render(() => <ComboboxExample />);

		let chips = getAllByTestId("chip");
		chips[1].focus();
		flush();

		fireEvent.keyDown(chips[1], { key: "Backspace" });
		flush();

		chips = getAllByTestId("chip");
		expect(chips.map((chip) => chip.textContent)).toEqual(["Apple", "Cherry"]);
		expect(document.activeElement).toBe(chips[1]);
	});

	it("Backspace on the last remaining chip focuses the input", () => {
		const { getByTestId, getAllByTestId, queryAllByTestId } = render(() => (
			<ComboboxExample />
		));

		fireEvent.keyDown(getAllByTestId("chip")[0], { key: "Backspace" });
		flush();
		fireEvent.keyDown(getAllByTestId("chip")[0], { key: "Backspace" });
		flush();

		const lastChip = getAllByTestId("chip")[0];
		lastChip.focus();
		flush();

		fireEvent.keyDown(lastChip, { key: "Backspace" });
		flush();

		expect(queryAllByTestId("chip")).toHaveLength(0);
		expect(document.activeElement).toBe(getByTestId("input"));
	});
	it("Backspace on the last chip moves focus to the previous chip", () => {
		const { getAllByTestId } = render(() => <ComboboxExample />);

		let chips = getAllByTestId("chip");
		chips[2].focus();
		flush();

		fireEvent.keyDown(chips[2], { key: "Backspace" });
		flush();

		chips = getAllByTestId("chip");
		expect(chips.map((chip) => chip.textContent)).toEqual(["Apple", "Banana"]);
		expect(document.activeElement).toBe(chips[1]);
	});

	it("ArrowLeft at the start of the input focuses the last chip, every time", () => {
		const { getByTestId, getAllByTestId } = render(() => <ComboboxExample />);

		const input = getByTestId("input") as HTMLInputElement;
		const chips = getAllByTestId("chip");

		input.focus();
		input.setSelectionRange(0, 0);
		flush();

		fireEvent.keyDown(input, { key: "ArrowLeft" });
		flush();
		expect(document.activeElement).toBe(chips[2]);

		fireEvent.keyDown(chips[2], { key: "ArrowRight" });
		flush();
		expect(document.activeElement).toBe(input);

		input.setSelectionRange(0, 0);
		fireEvent.keyDown(input, { key: "ArrowLeft" });
		flush();
		expect(document.activeElement).toBe(chips[2]);
	});

	it("ArrowLeft with the caret past the start stays in the input", () => {
		const { getByTestId } = render(() => <ComboboxExample />);

		const input = getByTestId("input") as HTMLInputElement;
		input.focus();
		fireEvent.input(input, { target: { value: "ap" } });
		flush();
		input.setSelectionRange(2, 2);

		fireEvent.keyDown(input, { key: "ArrowLeft" });
		flush();
		expect(document.activeElement).toBe(input);
	});

	it("Backspace on a chip doesn't remove it when the combobox is read-only", () => {
		const { getAllByTestId } = render(() => <ComboboxExample readOnly />);

		const chips = getAllByTestId("chip");
		chips[1].focus();
		flush();

		fireEvent.keyDown(chips[1], { key: "Backspace" });
		flush();
		fireEvent.keyDown(getAllByTestId("chip")[1], { key: "Delete" });
		flush();

		expect(getAllByTestId("chip")).toHaveLength(3);
	});
});
