import { installPointerEvent } from "@kobalte/tests";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { flush } from "solid-js";
import { vi } from "vitest";

import * as Accordion from "../accordion/index.tsx";
import * as Dialog from "../dialog/index.tsx";
import * as DropdownMenu from "../dropdown-menu/index.tsx";
import * as Select from "../select/index.tsx";
import * as ToggleButton from "../toggle-button/index.tsx";
import * as ToggleGroup from "../toggle-group/index.tsx";

import * as Button from ".";

describe("Button", () => {
	installPointerEvent();

	it("should have attribute 'type=button' by default", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button">Button</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).toHaveAttribute("type", "button");
	});

	it("should not have attribute 'type=button' by default when it's not a 'button' tag", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button" as="div">
				Button
			</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).not.toHaveAttribute("type", "button");
	});

	it("should keep attribute 'type' when provided and it's a native 'button' or 'input'", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button" as="input" type="submit">
				Button
			</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).toHaveAttribute("type", "submit");
	});

	it("should not have attribute 'role=button' when it's a native button", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button">Button</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).not.toHaveAttribute("role", "button");
	});

	it("should not have attribute 'role=button' when it's an 'a' tag with 'href'", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button" as="a" href="https://kobalte.dev">
				Button
			</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).not.toHaveAttribute("role", "button");
	});

	it("should have attribute 'role=button' when it's not a native button", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button" as="div">
				Button
			</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).toHaveAttribute("role", "button");
	});

	it("should have attribute 'role=button' when it's an 'a' tag without 'href'", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button" as="a">
				Button
			</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).toHaveAttribute("role", "button");
	});

	it("should have attribute 'tabindex=0' when it's not a native button", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button" as="div">
				Button
			</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).toHaveAttribute("tabindex", "0");
	});

	it("should not have attribute 'tabindex=0' when it's an 'a' tag with 'href'", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button" as="a" href="https://kobalte.dev">
				Button
			</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).not.toHaveAttribute("tabindex", "0");
	});

	it("should not have attribute 'tabindex=0' when it's disabled", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button" disabled as="div">
				Button
			</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).not.toHaveAttribute("tabindex", "0");
	});

	it("should have correct 'disabled' attribute when disabled and it's a native button", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button" disabled>
				Button
			</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).toHaveAttribute("disabled");
		expect(button).not.toHaveAttribute("aria-disabled");
	});

	it("should have correct 'disabled' attribute when disabled and it's an input", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button" disabled as="input">
				Button
			</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).toHaveAttribute("disabled");
		expect(button).not.toHaveAttribute("aria-disabled");
	});

	it("should have correct 'disabled' attribute when disabled and it's not a native button nor input", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button" disabled as="div">
				Button
			</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).not.toHaveAttribute("disabled");
		expect(button).toHaveAttribute("aria-disabled");
	});

	it("should not have attribute 'data-disabled'  by default", async () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button">Button</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).not.toHaveAttribute("data-disabled");
	});

	it("should have attribute 'data-disabled' when disabled", () => {
		const { getByTestId } = render(() => (
			<Button.Root data-testid="button" disabled>
				Button
			</Button.Root>
		));

		const button = getByTestId("button");

		expect(button).toHaveAttribute("data-disabled");
	});

	describe("keyboard activation", () => {
		const keys = [
			["Enter", "{Enter}"],
			["Space", " "],
		] as const;

		it.each(keys)("clicks a non-native button once on %s", async (_, key) => {
			const onClick = vi.fn();
			render(() => (
				<Button.Root as="div" onClick={onClick}>
					Button
				</Button.Root>
			));

			screen.getByRole("button").focus();
			await userEvent.keyboard(key);

			expect(onClick).toHaveBeenCalledTimes(1);
		});

		it.each(keys)("clicks a native button once on %s", async (_, key) => {
			const onClick = vi.fn();
			render(() => <Button.Root onClick={onClick}>Button</Button.Root>);

			screen.getByRole("button").focus();
			await userEvent.keyboard(key);

			expect(onClick).toHaveBeenCalledTimes(1);
		});

		it("leaves the keys of a link to the browser", () => {
			const onClick = vi.fn((e: MouseEvent) => e.preventDefault());
			render(() => (
				<Button.Root as="a" href="#link" onClick={onClick}>
					Link
				</Button.Root>
			));
			const link = screen.getByRole("link");

			// `fireEvent` returns `false` when the default is prevented.
			expect(fireEvent.keyDown(link, { key: "Enter" })).toBe(true);
			expect(fireEvent.keyDown(link, { key: " " })).toBe(true);
			fireEvent.keyUp(link, { key: " " });

			expect(onClick).not.toHaveBeenCalled();
		});

		it("activates on key down for Enter and on key up for Space", () => {
			const onClick = vi.fn();
			render(() => (
				<Button.Root as="div" onClick={onClick}>
					Button
				</Button.Root>
			));
			const button = screen.getByRole("button");

			expect(fireEvent.keyDown(button, { key: "Enter" })).toBe(false);
			expect(onClick).toHaveBeenCalledTimes(1);
			fireEvent.keyDown(button, { key: "Enter", repeat: true });
			expect(onClick).toHaveBeenCalledTimes(1);

			// Prevented, so the page doesn't scroll.
			expect(fireEvent.keyDown(button, { key: " " })).toBe(false);
			expect(onClick).toHaveBeenCalledTimes(1);
			fireEvent.keyUp(button, { key: " " });
			expect(onClick).toHaveBeenCalledTimes(2);
		});

		it("ignores a Space released after focus moved", () => {
			const onClick = vi.fn();
			render(() => (
				<Button.Root as="div" onClick={onClick}>
					Button
				</Button.Root>
			));
			const button = screen.getByRole("button");

			button.focus();
			fireEvent.keyDown(button, { key: " " });
			button.blur();
			fireEvent.keyUp(button, { key: " " });

			expect(onClick).not.toHaveBeenCalled();
		});

		it("doesn't click when disabled, prevented or typing in a nested input", async () => {
			const onClick = vi.fn();
			render(() => (
				<>
					<Button.Root as="div" disabled tabindex={0} onClick={onClick}>
						Disabled
					</Button.Root>
					<Button.Root
						as="div"
						onClick={onClick}
						onKeyDown={(e: KeyboardEvent) => e.preventDefault()}
					>
						Prevented
					</Button.Root>
					<Button.Root as="div" onClick={onClick}>
						<input />
					</Button.Root>
				</>
			));

			for (const element of [
				screen.getByText("Disabled"),
				screen.getByText("Prevented"),
				screen.getByRole("textbox"),
			]) {
				element.focus();
				await userEvent.keyboard(" {Enter}");
			}

			expect(onClick).not.toHaveBeenCalled();
			expect(screen.getByRole("textbox")).toHaveValue(" ");
		});

		it("ignores modified keys and IME composition", () => {
			const onClick = vi.fn();
			render(() => (
				<Button.Root as="div" onClick={onClick}>
					Button
				</Button.Root>
			));
			const button = screen.getByRole("button");

			for (const init of [
				{ ctrlKey: true },
				{ metaKey: true },
				{ altKey: true },
				{ isComposing: true },
			]) {
				expect(fireEvent.keyDown(button, { key: "Enter", ...init })).toBe(true);
				expect(fireEvent.keyDown(button, { key: " ", ...init })).toBe(true);
				fireEvent.keyUp(button, { key: " ", ...init });
			}

			expect(onClick).not.toHaveBeenCalled();
		});

		describe.each(keys)("triggers rendered as a div on %s", (_, key) => {
			const onChange = vi.fn();
			const press = async (name: string) => {
				screen.getByText(name).focus();
				await userEvent.keyboard(key);
				flush();
			};

			beforeEach(() => {
				onChange.mockClear();
			});

			it("opens a dialog", async () => {
				render(() => (
					<Dialog.Root onOpenChange={onChange}>
						<Dialog.Trigger as="div">Trigger</Dialog.Trigger>
					</Dialog.Root>
				));
				await press("Trigger");
				expect(onChange.mock.calls).toEqual([[true]]);
			});

			it("presses a toggle button", async () => {
				render(() => (
					<ToggleButton.Root as="div" onChange={onChange}>
						Trigger
					</ToggleButton.Root>
				));
				await press("Trigger");
				expect(onChange.mock.calls).toEqual([[true]]);
			});

			it("opens a menu once", async () => {
				render(() => (
					<DropdownMenu.Root onOpenChange={onChange}>
						<DropdownMenu.Trigger as="div">Trigger</DropdownMenu.Trigger>
					</DropdownMenu.Root>
				));
				expect(screen.getByText("Trigger")).toHaveAttribute("role", "button");
				await press("Trigger");
				expect(onChange.mock.calls).toEqual([[true]]);
			});

			it("opens a select once", async () => {
				render(() => (
					<Select.Root options={["One"]} onOpenChange={onChange}>
						<Select.Trigger as="div">Trigger</Select.Trigger>
					</Select.Root>
				));
				await press("Trigger");
				expect(onChange.mock.calls).toEqual([[true]]);
			});

			it("expands an accordion item once", async () => {
				render(() => (
					<Accordion.Root collapsible onChange={onChange}>
						<Accordion.Item value="one">
							<Accordion.Trigger as="div">Trigger</Accordion.Trigger>
						</Accordion.Item>
					</Accordion.Root>
				));
				await press("Trigger");
				expect(onChange.mock.calls).toEqual([[["one"]]]);
			});

			it("presses a toggle group item once", async () => {
				render(() => (
					<ToggleGroup.Root onChange={onChange}>
						<ToggleGroup.Item as="div" value="one">
							Trigger
						</ToggleGroup.Item>
					</ToggleGroup.Root>
				));
				await press("Trigger");
				expect(onChange.mock.calls).toEqual([["one"]]);
			});
		});
	});

	// Vitest doesn't check types: these expectations are checked by `pnpm typecheck`.
	it("should type 'type' from the rendered element", () => {
		type ButtonType = NonNullable<Button.ButtonRootProps<"button">["type"]>;

		expectTypeOf<ButtonType>().toEqualTypeOf<
			"submit" | "reset" | "button" | "menu" | false
		>();
		expectTypeOf<Button.ButtonRootProps<"input">["type"]>().toEqualTypeOf<
			string | undefined
		>();
	});
});
