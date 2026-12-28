import { installPointerEvent } from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, For, flush } from "solid-js";
import { vi } from "vitest";

import * as Checkbox from "../checkbox/index.tsx";
import * as CheckboxGroup from "./index.tsx";

const FRUITS = ["apple", "banana", "cherry"];

function Item(props: { value: string; disabled?: boolean }) {
	return (
		<Checkbox.Root
			value={props.value}
			disabled={props.disabled}
			data-testid={`root-${props.value}`}
		>
			<Checkbox.Input data-testid={props.value} />
			<Checkbox.Label>{props.value}</Checkbox.Label>
		</Checkbox.Root>
	);
}

function Parent() {
	return (
		<Checkbox.Root parent data-testid="root-all">
			<Checkbox.Input data-testid="all" />
			<Checkbox.Label>All</Checkbox.Label>
		</Checkbox.Root>
	);
}

const input = (getByTestId: (id: string) => HTMLElement, id: string) =>
	getByTestId(id) as HTMLInputElement;

describe("CheckboxGroup", () => {
	installPointerEvent();

	it("renders a labelled group", () => {
		const { getByRole, getByText } = render(() => (
			<CheckboxGroup.Root>
				<CheckboxGroup.Label>Fruits</CheckboxGroup.Label>
				<CheckboxGroup.Description>Pick some</CheckboxGroup.Description>
				<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
			</CheckboxGroup.Root>
		));
		flush();

		const group = getByRole("group", { name: "Fruits" });
		expect(group).toHaveAttribute(
			"aria-describedby",
			getByText("Pick some").id,
		);
	});

	it("supports uncontrolled value", async () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<CheckboxGroup.Root defaultValue={["banana"]} onChange={onChange}>
				<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
			</CheckboxGroup.Root>
		));

		expect(input(getByTestId, "apple").checked).toBe(false);
		expect(input(getByTestId, "banana").checked).toBe(true);

		fireEvent.click(getByTestId("apple"));
		await Promise.resolve();
		flush();

		expect(onChange).toHaveBeenLastCalledWith(["banana", "apple"]);
		expect(input(getByTestId, "apple").checked).toBe(true);
		expect(getByTestId("root-apple")).toHaveAttribute("data-checked");

		fireEvent.click(getByTestId("banana"));
		await Promise.resolve();
		flush();

		expect(onChange).toHaveBeenLastCalledWith(["apple"]);
		expect(input(getByTestId, "banana").checked).toBe(false);
	});

	it("supports controlled value", async () => {
		const onChange = vi.fn();
		const [value, setValue] = createSignal<string[]>(["cherry"]);

		const { getByTestId } = render(() => (
			<CheckboxGroup.Root value={value()} onChange={onChange}>
				<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
			</CheckboxGroup.Root>
		));

		expect(input(getByTestId, "cherry").checked).toBe(true);

		fireEvent.click(getByTestId("apple"));
		await Promise.resolve();
		flush();

		// Not updated until the owner writes the value back.
		expect(onChange).toHaveBeenLastCalledWith(["cherry", "apple"]);
		expect(input(getByTestId, "apple").checked).toBe(false);

		setValue(["apple"]);
		flush();

		expect(input(getByTestId, "apple").checked).toBe(true);
		expect(input(getByTestId, "cherry").checked).toBe(false);
	});

	it("submits every checked value under the group name", async () => {
		let form!: HTMLFormElement;
		const { getByTestId } = render(() => (
			<form ref={form}>
				<CheckboxGroup.Root name="fruits" defaultValue={["apple"]}>
					<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
				</CheckboxGroup.Root>
			</form>
		));

		fireEvent.click(getByTestId("cherry"));
		await Promise.resolve();
		flush();

		expect(input(getByTestId, "banana").name).toBe("fruits");
		expect(new FormData(form).getAll("fruits")).toEqual(["apple", "cherry"]);
	});

	it("resets to the default value with its form", async () => {
		let form!: HTMLFormElement;
		const { getByTestId } = render(() => (
			<form ref={form}>
				<CheckboxGroup.Root name="fruits" defaultValue={["apple"]}>
					<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
				</CheckboxGroup.Root>
			</form>
		));

		fireEvent.click(getByTestId("apple"));
		fireEvent.click(getByTestId("banana"));
		await Promise.resolve();
		flush();

		expect(new FormData(form).getAll("fruits")).toEqual(["banana"]);

		form.reset();
		await Promise.resolve();
		flush();

		expect(input(getByTestId, "apple").checked).toBe(true);
		expect(input(getByTestId, "banana").checked).toBe(false);
	});

	it("keeps a default checkbox checked after a reset when its state did not change", async () => {
		let form!: HTMLFormElement;
		const { getByTestId } = render(() => (
			<form ref={form}>
				<CheckboxGroup.Root name="fruits" defaultValue={["apple"]}>
					<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
				</CheckboxGroup.Root>
			</form>
		));

		fireEvent.click(getByTestId("banana"));
		await Promise.resolve();
		flush();

		expect(new FormData(form).getAll("fruits")).toEqual(["apple", "banana"]);

		form.reset();
		await Promise.resolve();
		await Promise.resolve();
		flush();

		expect(input(getByTestId, "apple").checked).toBe(true);
		expect(input(getByTestId, "banana").checked).toBe(false);
		expect(getByTestId("root-apple")).toHaveAttribute("data-checked");
		expect(new FormData(form).getAll("fruits")).toEqual(["apple"]);
	});

	it.each([
		["a reset button is clicked", true],
		["its form is reset from a script", false],
	])("submits its default value when %s", (_, isClick) => {
		let form!: HTMLFormElement;
		const { getByTestId } = render(() => (
			<form ref={form}>
				<CheckboxGroup.Root name="fruits" defaultValue={["apple"]}>
					<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
				</CheckboxGroup.Root>
			</form>
		));

		// On a real click the browser runs microtasks, so also Solid's updates,
		// between the reset event and the reset of the inputs.
		if (isClick) form.addEventListener("reset", () => flush());

		form.reset();
		expect(new FormData(form).getAll("fruits")).toEqual(["apple"]);

		fireEvent.click(getByTestId("apple"));
		fireEvent.click(getByTestId("banana"));
		flush();
		expect(new FormData(form).getAll("fruits")).toEqual(["banana"]);

		form.reset();
		expect(new FormData(form).getAll("fruits")).toEqual(["apple"]);
	});

	it("does not warn when a checkbox value comes from a reactive expression", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const [val] = createSignal("apple");

		render(() => (
			<CheckboxGroup.Root>
				<Checkbox.Root value={val()}>
					<Checkbox.Input />
				</Checkbox.Root>
				<Checkbox.Root parent={val() === "apple"}>
					<Checkbox.Input />
				</Checkbox.Root>
			</CheckboxGroup.Root>
		));
		flush();

		expect(warn).not.toHaveBeenCalled();
		warn.mockRestore();
	});

	it("propagates disabled to every checkbox", async () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<CheckboxGroup.Root disabled onChange={onChange} data-testid="group">
				<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
			</CheckboxGroup.Root>
		));

		const group = getByTestId("group");
		expect(group).toHaveAttribute("role", "group");
		expect(group).toHaveAttribute("aria-disabled", "true");
		expect(group).toHaveAttribute("data-disabled");

		for (const fruit of FRUITS) {
			expect(input(getByTestId, fruit)).toBeDisabled();
			expect(getByTestId(`root-${fruit}`)).toHaveAttribute("data-disabled");
		}

		fireEvent.click(getByTestId("apple"));
		await Promise.resolve();
		flush();

		expect(onChange).not.toHaveBeenCalled();
	});

	it("keeps a checkbox's own disabled state", () => {
		const { getByTestId } = render(() => (
			<CheckboxGroup.Root>
				<Item value="apple" disabled />
				<Item value="banana" />
			</CheckboxGroup.Root>
		));

		expect(input(getByTestId, "apple")).toBeDisabled();
		expect(input(getByTestId, "banana")).not.toBeDisabled();
	});

	it("propagates readOnly to every checkbox", async () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<CheckboxGroup.Root readOnly defaultValue={["apple"]} onChange={onChange}>
				<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
			</CheckboxGroup.Root>
		));

		expect(input(getByTestId, "banana")).toHaveAttribute(
			"aria-readonly",
			"true",
		);

		fireEvent.click(getByTestId("banana"));
		await Promise.resolve();
		flush();

		expect(onChange).not.toHaveBeenCalled();
		expect(input(getByTestId, "banana").checked).toBe(false);
		expect(input(getByTestId, "apple").checked).toBe(true);
	});

	it("propagates validationState to every checkbox", () => {
		const { getByTestId } = render(() => (
			<CheckboxGroup.Root validationState="invalid">
				<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
			</CheckboxGroup.Root>
		));

		expect(input(getByTestId, "apple")).toHaveAttribute("aria-invalid", "true");
		expect(getByTestId("root-apple")).toHaveAttribute("data-invalid");
	});

	it("calls the checkbox's own onChange", async () => {
		const onItemChange = vi.fn();
		const { getByTestId } = render(() => (
			<CheckboxGroup.Root>
				<Checkbox.Root value="apple" onChange={onItemChange}>
					<Checkbox.Input data-testid="apple" />
				</Checkbox.Root>
			</CheckboxGroup.Root>
		));

		fireEvent.click(getByTestId("apple"));
		await Promise.resolve();

		expect(onItemChange).toHaveBeenCalledWith(true);
	});

	it("warns in dev when a checkbox has no value", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

		render(() => (
			<CheckboxGroup.Root>
				<Checkbox.Root>
					<Checkbox.Input />
				</Checkbox.Root>
			</CheckboxGroup.Root>
		));

		expect(warn).toHaveBeenCalledWith(
			expect.stringContaining("should have a `value`"),
		);
		warn.mockRestore();
	});

	describe("parent checkbox", () => {
		it("is indeterminate when some values are checked", () => {
			const { getByTestId } = render(() => (
				<CheckboxGroup.Root allValues={FRUITS} defaultValue={["apple"]}>
					<Parent />
					<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
				</CheckboxGroup.Root>
			));
			flush();

			const all = input(getByTestId, "all");
			expect(all.indeterminate).toBe(true);
			expect(all.checked).toBe(false);
			expect(getByTestId("root-all")).toHaveAttribute("data-indeterminate");
		});

		it("is checked when every value is checked", () => {
			const { getByTestId } = render(() => (
				<CheckboxGroup.Root allValues={FRUITS} defaultValue={[...FRUITS]}>
					<Parent />
					<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
				</CheckboxGroup.Root>
			));
			flush();

			const all = input(getByTestId, "all");
			expect(all.indeterminate).toBe(false);
			expect(all.checked).toBe(true);
			expect(getByTestId("root-all")).not.toHaveAttribute("data-indeterminate");
		});

		it("selects all, then clears all", async () => {
			const onChange = vi.fn();
			const { getByTestId } = render(() => (
				<CheckboxGroup.Root
					allValues={FRUITS}
					defaultValue={["banana"]}
					onChange={onChange}
				>
					<Parent />
					<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
				</CheckboxGroup.Root>
			));

			fireEvent.click(getByTestId("all"));
			await Promise.resolve();
			flush();

			expect(onChange).toHaveBeenLastCalledWith(["banana", "apple", "cherry"]);
			for (const fruit of FRUITS) {
				expect(input(getByTestId, fruit).checked).toBe(true);
			}
			expect(input(getByTestId, "all").checked).toBe(true);

			fireEvent.click(getByTestId("all"));
			await Promise.resolve();
			flush();

			expect(onChange).toHaveBeenLastCalledWith([]);
			for (const fruit of FRUITS) {
				expect(input(getByTestId, fruit).checked).toBe(false);
			}
			expect(input(getByTestId, "all").checked).toBe(false);
			expect(input(getByTestId, "all").indeterminate).toBe(false);
		});

		it("keeps values outside allValues when clearing", async () => {
			const onChange = vi.fn();
			const { getByTestId } = render(() => (
				<CheckboxGroup.Root
					allValues={["apple", "banana"]}
					defaultValue={["apple", "banana", "cherry"]}
					onChange={onChange}
				>
					<Parent />
					<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
				</CheckboxGroup.Root>
			));

			fireEvent.click(getByTestId("all"));
			await Promise.resolve();
			flush();

			expect(onChange).toHaveBeenLastCalledWith(["cherry"]);
		});

		it("follows the children as they are checked", async () => {
			const { getByTestId } = render(() => (
				<CheckboxGroup.Root allValues={FRUITS}>
					<Parent />
					<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
				</CheckboxGroup.Root>
			));
			flush();

			const all = input(getByTestId, "all");
			expect(all.indeterminate).toBe(false);

			fireEvent.click(getByTestId("apple"));
			await Promise.resolve();
			flush();
			expect(all.indeterminate).toBe(true);

			fireEvent.click(getByTestId("banana"));
			fireEvent.click(getByTestId("cherry"));
			await Promise.resolve();
			flush();
			expect(all.indeterminate).toBe(false);
			expect(all.checked).toBe(true);
		});

		it("submits nothing with the form", async () => {
			let form!: HTMLFormElement;
			const { getByTestId } = render(() => (
				<form ref={form}>
					<CheckboxGroup.Root name="fruits" allValues={FRUITS}>
						<Parent />
						<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
					</CheckboxGroup.Root>
				</form>
			));

			fireEvent.click(getByTestId("all"));
			await Promise.resolve();
			flush();

			expect(getByTestId("all")).not.toHaveAttribute("name");
			expect(new FormData(form).getAll("fruits")).toEqual(FRUITS);
			expect([...new FormData(form).keys()]).toEqual([
				"fruits",
				"fruits",
				"fruits",
			]);
		});

		it("does nothing when the group is disabled", async () => {
			const onChange = vi.fn();
			const { getByTestId } = render(() => (
				<CheckboxGroup.Root allValues={FRUITS} disabled onChange={onChange}>
					<Parent />
					<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
				</CheckboxGroup.Root>
			));

			expect(input(getByTestId, "all")).toBeDisabled();

			fireEvent.click(getByTestId("all"));
			await Promise.resolve();
			flush();

			expect(onChange).not.toHaveBeenCalled();
		});
	});
});
