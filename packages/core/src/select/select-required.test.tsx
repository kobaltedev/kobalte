import { cleanup, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";

import * as Select from "./index.tsx";

const OPTIONS = ["One", "Two", "Three"];

function renderForm(value: () => string | undefined) {
	const result = render(() => (
		<form data-testid="form">
			<Select.Root<string>
				options={OPTIONS}
				value={value()}
				name="choice"
				required
				itemComponent={(itemProps) => (
					<Select.Item item={itemProps.item}>
						<Select.ItemLabel>{itemProps.item.rawValue}</Select.ItemLabel>
					</Select.Item>
				)}
			>
				<Select.HiddenSelect />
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
		</form>
	));

	return () => {
		flush();
		return (result.getByTestId("form") as HTMLFormElement).checkValidity();
	};
}

describe("Select required", () => {
	afterEach(() => {
		cleanup();
	});

	it("fails native validation while nothing is selected", () => {
		const isValid = renderForm(() => undefined);

		expect(isValid()).toBe(false);
	});

	it("passes native validation once an option is selected", () => {
		const isValid = renderForm(() => "Two");

		expect(isValid()).toBe(true);
	});

	it("follows the selection after render", () => {
		const [value, setValue] = createSignal<string | undefined>(undefined);
		const isValid = renderForm(value);

		expect(isValid()).toBe(false);

		setValue("Two");
		expect(isValid()).toBe(true);

		setValue(undefined);
		expect(isValid()).toBe(false);
	});

	it("fails native validation when the selected value matches no option", () => {
		// e.g. a controlled value set before its options load
		const isValid = renderForm(() => "Missing");

		expect(isValid()).toBe(false);
	});
});
