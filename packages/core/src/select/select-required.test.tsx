import { cleanup, render } from "@solidjs/testing-library";
import { vi } from "vitest";

import * as Select from "./index.tsx";

const OPTIONS = ["One", "Two", "Three"];

function renderForm(defaultValue?: string) {
	return render(() => (
		<form data-testid="form">
			<Select.Root<string>
				options={OPTIONS}
				defaultValue={defaultValue}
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
}

describe("Select required", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		cleanup();
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	it("fails native validation while nothing is selected", async () => {
		const { getByTestId } = renderForm();
		await Promise.resolve();

		expect((getByTestId("form") as HTMLFormElement).checkValidity()).toBe(
			false,
		);
	});

	it("passes native validation once an option is selected", async () => {
		const { getByTestId } = renderForm("Two");
		await Promise.resolve();

		expect((getByTestId("form") as HTMLFormElement).checkValidity()).toBe(true);
	});
});
