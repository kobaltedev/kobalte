import { cleanup, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import * as Combobox from ".";

interface DataSourceItem {
	key: string;
	label: string;
	textValue: string;
	disabled: boolean;
}

const DATA_SOURCE: DataSourceItem[] = [
	{ key: "apple", label: "Apple", textValue: "Apple", disabled: false },
	{ key: "banana", label: "Banana", textValue: "Banana", disabled: false },
	{ key: "cherry", label: "Cherry", textValue: "Cherry", disabled: false },
];

describe("Combobox.HiddenInputs", () => {
	afterEach(() => {
		cleanup();
	});

	it("renders one hidden input per selected value for native form submission", () => {
		const { container } = render(() => (
			<Combobox.Root<DataSourceItem>
				name="fruits"
				multiple
				value={[DATA_SOURCE[0], DATA_SOURCE[1]]}
				options={DATA_SOURCE}
				optionValue="key"
				optionTextValue="textValue"
				optionLabel="label"
				itemComponent={(props) => (
					<Combobox.Item item={props.item}>
						{props.item.rawValue.label}
					</Combobox.Item>
				)}
			>
				<Combobox.HiddenInputs />
			</Combobox.Root>
		));

		const hiddenInputs = container.querySelectorAll(
			'input[type="hidden"][name="fruits"]',
		);

		expect(hiddenInputs).toHaveLength(2);
		expect((hiddenInputs[0] as HTMLInputElement).value).toBe("apple");
		expect((hiddenInputs[1] as HTMLInputElement).value).toBe("banana");
	});

	it("renders no hidden inputs when nothing is selected", () => {
		const { container } = render(() => (
			<Combobox.Root<DataSourceItem>
				name="fruits"
				multiple
				value={[] as DataSourceItem[]}
				options={DATA_SOURCE}
				optionValue="key"
				optionTextValue="textValue"
				optionLabel="label"
				itemComponent={(props) => (
					<Combobox.Item item={props.item}>
						{props.item.rawValue.label}
					</Combobox.Item>
				)}
			>
				<Combobox.HiddenInputs />
			</Combobox.Root>
		));

		expect(
			container.querySelectorAll('input[type="hidden"][name="fruits"]'),
		).toHaveLength(0);
	});
	it("a required multiple combobox blocks submission only while nothing is selected", () => {
		const [value, setValue] = createSignal<DataSourceItem[]>([]);

		const { getByTestId } = render(() => (
			<form data-testid="form">
				<Combobox.Root<DataSourceItem>
					name="fruits"
					multiple
					required
					value={value()}
					onChange={setValue}
					options={DATA_SOURCE}
					optionValue="key"
					optionTextValue="textValue"
					optionLabel="label"
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue.label}
						</Combobox.Item>
					)}
				>
					<Combobox.Control>
						<Combobox.Input data-testid="input" />
					</Combobox.Control>
					<Combobox.HiddenInputs />
				</Combobox.Root>
			</form>
		));

		const form = getByTestId("form") as HTMLFormElement;

		expect(form.checkValidity()).toBe(false);
		expect(new FormData(form).getAll("fruits")).toEqual([]);

		setValue([DATA_SOURCE[0]]);
		flush();

		expect(form.checkValidity()).toBe(true);
		expect(new FormData(form).getAll("fruits")).toEqual(["apple"]);
	});
});
