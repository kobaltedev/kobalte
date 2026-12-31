import { fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import userEvent from "@testing-library/user-event";
import { flush } from "solid-js";
import { vi } from "vitest";
import * as Combobox from "../combobox/index.tsx";
import * as Dialog from "../dialog/index.tsx";
import * as DropdownMenu from "../dropdown-menu/index.tsx";
import * as Listbox from "../listbox/index.tsx";
import * as Select from "../select/index.tsx";
import * as Tabs from "../tabs/index.tsx";

describe("Escape key in a selectable collection", () => {
	const onDialogOpenChange = vi.fn();

	afterEach(() => {
		vi.clearAllMocks();
	});

	const renderInDialog = (children: () => JSX.Element) =>
		render(() => (
			<Dialog.Root defaultOpen forceMount onOpenChange={onDialogOpenChange}>
				<Dialog.Portal>
					<Dialog.Content>{children()}</Dialog.Content>
				</Dialog.Portal>
			</Dialog.Root>
		));

	const pressEscape = async () => {
		await userEvent.keyboard("{Escape}");
		flush();
	};

	it.each(["automatic", "manual"] as const)(
		"closes a parent dialog from Tabs (%s activation)",
		async (activationMode) => {
			renderInDialog(() => (
				<Tabs.Root defaultValue="two" activationMode={activationMode}>
					<Tabs.List>
						<Tabs.Trigger value="one">One</Tabs.Trigger>
						<Tabs.Trigger value="two">Two</Tabs.Trigger>
					</Tabs.List>
				</Tabs.Root>
			));

			const tab = screen.getByRole("tab", { name: "Two" });
			tab.focus();
			await pressEscape();

			expect(onDialogOpenChange).toHaveBeenCalledExactlyOnceWith(false);
			expect(tab).toHaveAttribute("aria-selected", "true");
		},
	);

	describe("Listbox", () => {
		const onChange = vi.fn();

		const TestListbox = (props: {
			defaultValue?: string[];
			disallowEmptySelection?: boolean;
		}) => (
			<Listbox.Root
				options={["One", "Two"]}
				onChange={onChange}
				renderItem={(item) => (
					<Listbox.Item item={item}>{item.rawValue}</Listbox.Item>
				)}
				{...props}
			/>
		);

		it("closes a parent dialog when nothing is selected", async () => {
			renderInDialog(() => <TestListbox />);

			screen.getByRole("option", { name: "One" }).focus();
			await pressEscape();

			expect(onDialogOpenChange).toHaveBeenCalledExactlyOnceWith(false);
			expect(onChange).not.toHaveBeenCalled();
		});

		it("closes a parent dialog when the selection can't be empty", async () => {
			renderInDialog(() => (
				<TestListbox defaultValue={["One"]} disallowEmptySelection />
			));

			const option = screen.getByRole("option", { name: "One" });
			option.focus();
			await pressEscape();

			expect(onDialogOpenChange).toHaveBeenCalledExactlyOnceWith(false);
			expect(option).toHaveAttribute("aria-selected", "true");
		});

		it("clears the selection first, then closes a parent dialog", async () => {
			renderInDialog(() => <TestListbox defaultValue={["One"]} />);

			const option = screen.getByRole("option", { name: "One" });
			option.focus();
			await pressEscape();

			expect(option).toHaveAttribute("aria-selected", "false");
			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onDialogOpenChange).not.toHaveBeenCalled();

			await pressEscape();

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onDialogOpenChange).toHaveBeenCalledExactlyOnceWith(false);
		});
	});

	describe("closes only the open popup in a parent dialog", () => {
		const onOpenChange = vi.fn();

		it("DropdownMenu", async () => {
			renderInDialog(() => (
				<DropdownMenu.Root defaultOpen onOpenChange={onOpenChange}>
					<DropdownMenu.Trigger>Menu</DropdownMenu.Trigger>
					<DropdownMenu.Portal>
						<DropdownMenu.Content>
							<DropdownMenu.Item>Item</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu.Root>
			));

			const item = screen.getByRole("menuitem");
			item.focus();
			// `fireEvent` returns `false` when the default is prevented.
			expect(fireEvent.keyDown(item, { key: "Escape" })).toBe(false);
			flush();

			expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
			expect(onDialogOpenChange).not.toHaveBeenCalled();
		});

		it("does not prevent Escape when a forceMounted DropdownMenu is closed", () => {
			let wasDefaultPrevented: boolean | undefined;
			const { container } = render(() => (
				<DropdownMenu.Root forceMount onOpenChange={onOpenChange}>
					<DropdownMenu.Trigger>Menu</DropdownMenu.Trigger>
					<DropdownMenu.Content>
						<DropdownMenu.Item>Item</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			));
			container.addEventListener("keydown", (e) => {
				wasDefaultPrevented = e.defaultPrevented;
			});

			const item = screen.getByRole("menuitem");
			item.focus();
			fireEvent.keyDown(item, { key: "Escape" });

			expect(wasDefaultPrevented).toBe(false);
			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("Combobox", async () => {
			renderInDialog(() => (
				<Combobox.Root
					options={["One", "Two"]}
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Combobox.Item item={props.item}>
							{props.item.rawValue}
						</Combobox.Item>
					)}
				>
					<Combobox.Control>
						<Combobox.Input />
					</Combobox.Control>
					<Combobox.Portal>
						<Combobox.Content>
							<Combobox.Listbox />
						</Combobox.Content>
					</Combobox.Portal>
				</Combobox.Root>
			));

			screen.getByRole("combobox").focus();
			await userEvent.keyboard("{ArrowDown}");
			flush();
			expect(onOpenChange.mock.calls[0]![0]).toBe(true);
			onOpenChange.mockClear();

			await pressEscape();

			expect(onOpenChange).toHaveBeenCalledTimes(1);
			expect(onOpenChange.mock.calls[0]![0]).toBe(false);
			expect(onDialogOpenChange).not.toHaveBeenCalled();
		});

		it("Select, keeping the selection", async () => {
			const onChange = vi.fn();
			renderInDialog(() => (
				<Select.Root
					defaultOpen
					defaultValue="One"
					options={["One", "Two"]}
					onChange={onChange}
					onOpenChange={onOpenChange}
					itemComponent={(props) => (
						<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
					)}
				>
					<Select.Trigger>Select</Select.Trigger>
					<Select.Portal>
						<Select.Content>
							<Select.Listbox />
						</Select.Content>
					</Select.Portal>
				</Select.Root>
			));

			screen.getByRole("option", { name: "One" }).focus();
			await pressEscape();

			expect(onOpenChange).toHaveBeenCalledWith(false);
			expect(onChange).not.toHaveBeenCalled();
			expect(onDialogOpenChange).not.toHaveBeenCalled();
		});
	});
});
