import { cleanup, render } from "@solidjs/testing-library";
import { flush } from "solid-js";

import * as Combobox from "./index.tsx";

const OPTIONS = ["One", "Two", "Three"];

function renderForm(props: { multiple?: boolean; defaultValue?: unknown }) {
	const result = render(() => (
		<form data-testid="form">
			<Combobox.Root<string>
				options={OPTIONS}
				multiple={props.multiple as false}
				defaultValue={props.defaultValue as string}
				name="choice"
				required
				itemComponent={(itemProps) => (
					<Combobox.Item item={itemProps.item}>
						<Combobox.ItemLabel>{itemProps.item.rawValue}</Combobox.ItemLabel>
					</Combobox.Item>
				)}
			>
				<Combobox.HiddenSelect />
				<Combobox.Control>
					<Combobox.Input />
				</Combobox.Control>
				<Combobox.Portal>
					<Combobox.Content>
						<Combobox.Listbox />
					</Combobox.Content>
				</Combobox.Portal>
			</Combobox.Root>
		</form>
	));

	flush();
	return (result.getByTestId("form") as HTMLFormElement).checkValidity();
}

describe("Combobox required", () => {
	afterEach(() => {
		cleanup();
	});

	it("fails native validation while nothing is selected", () => {
		expect(renderForm({})).toBe(false);
		cleanup();
		expect(renderForm({ multiple: true })).toBe(false);
	});

	it("passes native validation once an option is selected", () => {
		expect(renderForm({ defaultValue: "Two" })).toBe(true);
	});

	it("passes native validation in multiple mode once options are selected", () => {
		// The input is cleared after each selection in multiple mode.
		expect(renderForm({ multiple: true, defaultValue: ["One", "Two"] })).toBe(
			true,
		);
	});
});
