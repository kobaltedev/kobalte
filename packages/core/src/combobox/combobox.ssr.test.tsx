import { renderToString } from "@solidjs/web";
import { For } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as Combobox from ".";

interface Fruit {
	key: string;
	label: string;
}

const FRUITS: Fruit[] = [
	{ key: "apple", label: "Apple" },
	{ key: "banana", label: "Banana" },
	{ key: "cherry", label: "Cherry" },
];

function renderCombobox() {
	return renderToString(() => (
		<Combobox.Root<Fruit>
			name="fruits"
			multiple
			value={[FRUITS[0], FRUITS[1]]}
			options={FRUITS}
			optionValue="key"
			optionTextValue="label"
			optionLabel="label"
			itemComponent={(props) => (
				<Combobox.Item item={props.item}>
					{props.item.rawValue.label}
				</Combobox.Item>
			)}
		>
			<Combobox.Label>Fruits</Combobox.Label>
			<Combobox.Control<Fruit>>
				{(state) => (
					<>
						<For each={state.selectedOptions()} keyed={false}>
							{(getOption, index) => (
								<Combobox.ControlItem
									data-chip={getOption().key}
									option={getOption()}
									index={index}
									textValue={getOption().label}
								>
									{getOption().label}
								</Combobox.ControlItem>
							)}
						</For>
						<Combobox.Input />
					</>
				)}
			</Combobox.Control>
			<Combobox.HiddenInputs />
		</Combobox.Root>
	));
}

describe("Combobox (SSR)", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("renders ControlItem and HiddenInputs on the server without writing signals", () => {
		const warn = vi.spyOn(console, "warn");
		const error = vi.spyOn(console, "error");

		const html = renderCombobox();

		const messages = [...warn.mock.calls, ...error.mock.calls].map((args) =>
			args.map(String).join(" "),
		);
		expect(messages.filter((m) => m.includes("SERVER_WRITE"))).toEqual([]);
		expect(warn).not.toHaveBeenCalled();
		expect(error).not.toHaveBeenCalled();

		expect(html).toContain('data-chip="apple"');
		expect(html).toContain('data-chip="banana"');
		expect(html).toContain('type="hidden"');
		expect(html).toContain('name="fruits"');
		expect(html).toContain('value="apple"');
		expect(html).toContain('value="banana"');
	});
});
