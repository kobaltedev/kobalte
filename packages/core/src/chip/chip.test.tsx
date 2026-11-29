import { installPointerEvent } from "@kobalte/tests";
import { cleanup, fireEvent, render, within } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createSignal, For, flush } from "solid-js";
import { vi } from "vitest";

import * as Chip from ".";

describe("Chip", () => {
	installPointerEvent();

	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	describe("static", () => {
		it("renders as a non-interactive span by default", () => {
			const { getByTestId } = render(() => (
				<Chip.Root data-testid="chip">Default</Chip.Root>
			));

			const chip = getByTestId("chip");

			expect(chip.tagName).toBe("SPAN");
			expect(chip).not.toHaveAttribute("role");
			expect(chip).not.toHaveAttribute("tabindex");
			expect(chip).not.toHaveAttribute("aria-checked");
			expect(chip).not.toHaveAttribute("data-clickable");
		});

		it("does not expose aria-disabled when it is not interactive", () => {
			const { getByTestId } = render(() => (
				<Chip.Root data-testid="chip" disabled>
					Default
				</Chip.Root>
			));

			const chip = getByTestId("chip");

			expect(chip).toHaveAttribute("data-disabled");
			expect(chip).not.toHaveAttribute("aria-disabled");
		});
	});

	describe("clickable", () => {
		it("becomes a keyboard-operable button when 'onClick' is provided", () => {
			const onClickSpy = vi.fn();

			const { getByTestId } = render(() => (
				<Chip.Root data-testid="chip" onClick={onClickSpy}>
					Clickable
				</Chip.Root>
			));

			const chip = getByTestId("chip");

			expect(chip).toHaveAttribute("role", "button");
			expect(chip).toHaveAttribute("tabindex", "0");
			expect(chip).toHaveAttribute("data-clickable");
			expect(chip).not.toHaveAttribute("aria-checked");

			fireEvent.click(chip);
			expect(onClickSpy).toHaveBeenCalledTimes(1);

			fireEvent.keyDown(chip, { key: "Enter" });
			expect(onClickSpy).toHaveBeenCalledTimes(2);

			fireEvent.keyDown(chip, { key: " " });
			expect(onClickSpy).toHaveBeenCalledTimes(3);
		});

		it("does not add a synthetic role when rendered as a native button", () => {
			const { getByTestId } = render(() => (
				<Chip.Root data-testid="chip" as="button" onClick={() => {}}>
					Clickable
				</Chip.Root>
			));

			const chip = getByTestId("chip");

			expect(chip).not.toHaveAttribute("role");
			expect(chip).not.toHaveAttribute("tabindex");
		});

		it("does not fire 'onClick' and removes tabindex when disabled", () => {
			const onClickSpy = vi.fn();

			const { getByTestId } = render(() => (
				<Chip.Root data-testid="chip" disabled onClick={onClickSpy}>
					Clickable
				</Chip.Root>
			));

			const chip = getByTestId("chip");

			expect(chip).not.toHaveAttribute("tabindex");
			expect(chip).toHaveAttribute("aria-disabled", "true");
			expect(chip).toHaveAttribute("data-disabled");

			fireEvent.click(chip);
			fireEvent.keyDown(chip, { key: "Enter" });
			expect(onClickSpy).not.toHaveBeenCalled();
		});

		it("forwards the native 'disabled' attribute when rendered as a native button", () => {
			const { getByTestId } = render(() => (
				<Chip.Root data-testid="chip" as="button" disabled onClick={() => {}}>
					Clickable
				</Chip.Root>
			));

			const chip = getByTestId("chip");

			expect(chip).toHaveAttribute("disabled");
			expect(chip).not.toHaveAttribute("aria-disabled");
		});
	});

	describe("checkable", () => {
		it("is a checkbox when 'defaultChecked' is provided", () => {
			const onChangeSpy = vi.fn();

			const { getByRole } = render(() => (
				<Chip.Root defaultChecked={false} onChange={onChangeSpy}>
					Solid
				</Chip.Root>
			));

			const chip = getByRole("checkbox");

			expect(chip).toHaveAttribute("aria-checked", "false");
			expect(chip).toHaveAttribute("tabindex", "0");
			expect(chip).not.toHaveAttribute("data-checked");

			fireEvent.click(chip);
			flush();

			expect(onChangeSpy).toHaveBeenLastCalledWith(true);
			expect(chip).toHaveAttribute("aria-checked", "true");
			expect(chip).toHaveAttribute("data-checked");

			fireEvent.click(chip);
			flush();

			expect(onChangeSpy).toHaveBeenLastCalledWith(false);
			expect(chip).toHaveAttribute("aria-checked", "false");
		});

		it("toggles with Space but not with Enter", () => {
			const { getByRole } = render(() => (
				<Chip.Root defaultChecked>Solid</Chip.Root>
			));

			const chip = getByRole("checkbox");

			expect(chip).toHaveAttribute("aria-checked", "true");

			fireEvent.keyDown(chip, { key: "Enter" });
			flush();
			expect(chip).toHaveAttribute("aria-checked", "true");

			fireEvent.keyDown(chip, { key: " " });
			flush();
			expect(chip).toHaveAttribute("aria-checked", "false");
		});

		it("can be controlled", () => {
			const onChangeSpy = vi.fn();

			const { getByRole } = render(() => (
				<Chip.Root checked={false} onChange={onChangeSpy}>
					Solid
				</Chip.Root>
			));

			const chip = getByRole("checkbox");

			fireEvent.click(chip);
			flush();

			expect(onChangeSpy).toHaveBeenCalledWith(true);
			expect(chip).toHaveAttribute("aria-checked", "false");
		});

		it("follows the controlled 'checked' prop", () => {
			const [checked, setChecked] = createSignal(false);

			const { getByRole } = render(() => (
				<Chip.Root checked={checked()} onChange={setChecked}>
					Solid
				</Chip.Root>
			));

			const chip = getByRole("checkbox");

			fireEvent.click(chip);
			flush();
			expect(chip).toHaveAttribute("aria-checked", "true");

			setChecked(false);
			flush();
			expect(chip).toHaveAttribute("aria-checked", "false");
		});

		it("keeps the checkbox role on a native button and toggles once per Space", async () => {
			const user = userEvent.setup();
			const onChangeSpy = vi.fn();

			const { getByRole } = render(() => (
				<Chip.Root as="button" defaultChecked={false} onChange={onChangeSpy}>
					Solid
				</Chip.Root>
			));

			const chip = getByRole("checkbox");

			expect(chip.tagName).toBe("BUTTON");
			expect(chip).toHaveAttribute("type", "button");
			expect(chip).not.toHaveAttribute("tabindex");

			const enter = fireEvent.keyDown(chip, { key: "Enter" });
			expect(enter).toBe(false); // default (native click) prevented

			chip.focus();
			// keydown + keyup (+ the native click a button would fire on keyup).
			await user.keyboard(" ");
			flush();

			expect(onChangeSpy).toHaveBeenCalledTimes(1);
			expect(chip).toHaveAttribute("aria-checked", "true");
		});

		it("does not submit an enclosing form when rendered as a native button", async () => {
			const user = userEvent.setup();
			const onSubmitSpy = vi.fn((e: SubmitEvent) => e.preventDefault());
			const onChangeSpy = vi.fn();
			const onClickSpy = vi.fn();

			const { getByTestId } = render(() => (
				<form onSubmit={onSubmitSpy}>
					<Chip.Root
						as="button"
						data-testid="checkable"
						defaultChecked={false}
						onChange={onChangeSpy}
					>
						Solid
					</Chip.Root>
					<Chip.Root as="button" data-testid="clickable" onClick={onClickSpy}>
						Action
					</Chip.Root>
					<Chip.Root as="button" data-testid="submit" type="submit">
						Submit
					</Chip.Root>
				</form>
			));

			expect(getByTestId("checkable")).toHaveAttribute("type", "button");
			expect(getByTestId("clickable")).toHaveAttribute("type", "button");
			// An explicit `type` is kept.
			expect(getByTestId("submit")).toHaveAttribute("type", "submit");

			await user.click(getByTestId("checkable"));
			await user.click(getByTestId("clickable"));
			flush();

			expect(onChangeSpy).toHaveBeenCalledWith(true);
			expect(onClickSpy).toHaveBeenCalledTimes(1);
			expect(onSubmitSpy).not.toHaveBeenCalled();
		});

		it("does not render a 'type' attribute on a non-button chip", () => {
			const { getByRole } = render(() => (
				<Chip.Root defaultChecked={false}>Solid</Chip.Root>
			));

			expect(getByRole("checkbox")).not.toHaveAttribute("type");
		});

		it("does not toggle when disabled", () => {
			const onChangeSpy = vi.fn();

			const { getByRole } = render(() => (
				<Chip.Root defaultChecked={false} disabled onChange={onChangeSpy}>
					Solid
				</Chip.Root>
			));

			const chip = getByRole("checkbox");

			expect(chip).toHaveAttribute("aria-disabled", "true");
			expect(chip).not.toHaveAttribute("tabindex");

			fireEvent.click(chip);
			fireEvent.keyDown(chip, { key: " " });
			flush();

			expect(onChangeSpy).not.toHaveBeenCalled();
			expect(chip).toHaveAttribute("aria-checked", "false");
		});

		it("still calls 'onClick' when checkable", () => {
			const onClickSpy = vi.fn();

			const { getByRole } = render(() => (
				<Chip.Root defaultChecked={false} onClick={onClickSpy}>
					Solid
				</Chip.Root>
			));

			fireEvent.click(getByRole("checkbox"));
			flush();

			expect(onClickSpy).toHaveBeenCalledTimes(1);
			expect(getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
		});
	});

	describe("Chip.Delete", () => {
		it("has a default 'aria-label' from translations", () => {
			const { getByRole } = render(() => (
				<Chip.Root>
					Tag
					<Chip.Delete />
				</Chip.Root>
			));

			expect(getByRole("button")).toHaveAttribute("aria-label", "Remove");
		});

		it("supports a custom 'aria-label' and translations", () => {
			const { getAllByRole } = render(() => (
				<>
					<Chip.Root>
						Tag
						<Chip.Delete aria-label="Remove tag" />
					</Chip.Root>
					<Chip.Root translations={{ remove: "Supprimer" }}>
						Étiquette
						<Chip.Delete />
					</Chip.Root>
				</>
			));

			const [custom, translated] = getAllByRole("button");

			expect(custom).toHaveAttribute("aria-label", "Remove tag");
			expect(translated).toHaveAttribute("aria-label", "Supprimer");
		});

		it("stays in the tab order inside a static chip", () => {
			const { getByRole, getByTestId } = render(() => (
				<Chip.Root data-testid="chip">
					Tag
					<Chip.Delete />
				</Chip.Root>
			));

			flush();

			expect(getByRole("button")).not.toHaveAttribute("tabindex");
			expect(getByTestId("chip")).not.toHaveAttribute("aria-keyshortcuts");
		});

		it("calls 'onClick' without triggering the chip's own 'onClick'", () => {
			const onChipClickSpy = vi.fn();
			const onDeleteClickSpy = vi.fn();

			const { getByTestId } = render(() => (
				<Chip.Root data-testid="chip" onClick={onChipClickSpy}>
					Tag
					<Chip.Delete data-testid="delete" onClick={onDeleteClickSpy} />
				</Chip.Root>
			));

			fireEvent.click(getByTestId("delete"));

			expect(onDeleteClickSpy).toHaveBeenCalledTimes(1);
			expect(onChipClickSpy).not.toHaveBeenCalled();
		});

		it("does not toggle a checkable chip", () => {
			const onDeleteClickSpy = vi.fn();

			const { getByTestId, getByRole } = render(() => (
				<Chip.Root defaultChecked={false}>
					Tag
					<Chip.Delete data-testid="delete" onClick={onDeleteClickSpy} />
				</Chip.Root>
			));

			const del = getByTestId("delete");

			fireEvent.click(del);
			fireEvent.keyDown(del, { key: " " });
			flush();

			expect(onDeleteClickSpy).toHaveBeenCalledTimes(1);
			expect(getByRole("checkbox")).toHaveAttribute("aria-checked", "false");
		});

		it("is removed from the tab order of an interactive chip, which triggers it with Delete/Backspace", () => {
			const onDeleteClickSpy = vi.fn();

			const { getByTestId, getByRole } = render(() => (
				<Chip.Root defaultChecked={false}>
					Tag
					<Chip.Delete data-testid="delete" onClick={onDeleteClickSpy} />
				</Chip.Root>
			));

			flush();

			const chip = getByRole("checkbox");

			expect(getByTestId("delete")).toHaveAttribute("tabindex", "-1");
			expect(chip).toHaveAttribute("aria-keyshortcuts", "Delete Backspace");

			fireEvent.keyDown(chip, { key: "Backspace" });
			expect(onDeleteClickSpy).toHaveBeenCalledTimes(1);

			fireEvent.keyDown(chip, { key: "Delete" });
			expect(onDeleteClickSpy).toHaveBeenCalledTimes(2);

			expect(chip).toHaveAttribute("aria-checked", "false");
		});

		it("does not offer or trigger the keyboard shortcut when Chip.Delete is disabled", () => {
			const onDeleteSpy = vi.fn();

			const { getByRole } = render(() => (
				<Chip.Root defaultChecked={false}>
					Solid
					<Chip.Delete disabled onClick={onDeleteSpy} />
				</Chip.Root>
			));

			const chip = getByRole("checkbox");

			expect(chip).not.toHaveAttribute("aria-keyshortcuts");

			const backspace = fireEvent.keyDown(chip, { key: "Backspace" });
			flush();

			expect(backspace).toBe(true); // default not prevented
			expect(onDeleteSpy).not.toHaveBeenCalled();
		});

		it("is disabled when the parent 'Chip.Root' is disabled", () => {
			const onDeleteClickSpy = vi.fn();

			const { getByRole, getByTestId } = render(() => (
				<Chip.Root data-testid="chip" disabled onClick={() => {}}>
					Tag
					<Chip.Delete onClick={onDeleteClickSpy} />
				</Chip.Root>
			));

			flush();

			const del = getByRole("button", { name: "Remove" });

			expect(del).toHaveAttribute("disabled");
			expect(getByTestId("chip")).not.toHaveAttribute("aria-keyshortcuts");

			fireEvent.keyDown(getByTestId("chip"), { key: "Backspace" });
			expect(onDeleteClickSpy).not.toHaveBeenCalled();
		});
	});

	describe("Chip.Group (single selection)", () => {
		function SingleGroup(props: {
			defaultValue?: string;
			onChange?: (value: string | null) => void;
			disabledValue?: string;
		}) {
			return (
				<Chip.Group
					aria-label="Framework"
					defaultValue={props.defaultValue}
					onChange={props.onChange}
				>
					<For each={["react", "solid", "vue", "svelte"]}>
						{(value) => (
							<Chip.Root
								value={value}
								data-testid={value}
								disabled={value === props.disabledValue}
							>
								{value}
							</Chip.Root>
						)}
					</For>
				</Chip.Group>
			);
		}

		it("is a radiogroup of radios", () => {
			const { getByRole, getAllByRole } = render(() => (
				<SingleGroup defaultValue="solid" />
			));

			flush();

			const group = getByRole("radiogroup");
			const radios = within(group).getAllByRole("radio");

			expect(group).toHaveAttribute("aria-label", "Framework");
			expect(group).toHaveAttribute("data-orientation", "horizontal");
			expect(radios).toHaveLength(4);
			expect(getAllByRole("radio", { checked: true })).toEqual([radios[1]]);
			expect(radios[1]).toHaveAttribute("data-checked");
		});

		it("checks a chip on click and cannot uncheck it by clicking again", () => {
			const onChangeSpy = vi.fn();

			const { getByTestId } = render(() => (
				<SingleGroup defaultValue="solid" onChange={onChangeSpy} />
			));

			flush();

			fireEvent.click(getByTestId("vue"));
			flush();

			expect(onChangeSpy).toHaveBeenLastCalledWith("vue");
			expect(getByTestId("vue")).toHaveAttribute("aria-checked", "true");
			expect(getByTestId("solid")).toHaveAttribute("aria-checked", "false");

			fireEvent.click(getByTestId("vue"));
			flush();

			expect(onChangeSpy).toHaveBeenCalledTimes(1);
			expect(getByTestId("vue")).toHaveAttribute("aria-checked", "true");
		});

		it("is a single tab stop that lands on the checked chip", async () => {
			const user = userEvent.setup();

			const { getByTestId } = render(() => (
				<>
					<button type="button">before</button>
					<SingleGroup defaultValue="vue" />
					<button type="button">after</button>
				</>
			));

			flush();

			await user.tab();
			await user.tab();
			flush();

			expect(document.activeElement).toBe(getByTestId("vue"));
			expect(getByTestId("vue")).toHaveAttribute("tabindex", "0");
			expect(getByTestId("react")).toHaveAttribute("tabindex", "-1");

			await user.tab();
			flush();

			expect(document.activeElement).toHaveTextContent("after");
		});

		it("focuses the first chip without checking it when nothing is checked", async () => {
			const user = userEvent.setup();
			const onChangeSpy = vi.fn();

			const { getByTestId } = render(() => (
				<SingleGroup onChange={onChangeSpy} />
			));

			flush();

			await user.tab();
			flush();

			expect(document.activeElement).toBe(getByTestId("react"));
			expect(getByTestId("react")).toHaveAttribute("aria-checked", "false");
			expect(onChangeSpy).not.toHaveBeenCalled();

			await user.keyboard(" ");
			flush();

			expect(onChangeSpy).toHaveBeenCalledWith("react");
			expect(getByTestId("react")).toHaveAttribute("aria-checked", "true");
		});

		it("moves focus and checks with all arrow keys, wrapping and skipping disabled chips", async () => {
			const user = userEvent.setup();
			const onChangeSpy = vi.fn();

			const { getByTestId } = render(() => (
				<SingleGroup
					defaultValue="react"
					disabledValue="vue"
					onChange={onChangeSpy}
				/>
			));

			flush();

			await user.tab();
			flush();
			expect(document.activeElement).toBe(getByTestId("react"));

			await user.keyboard("{ArrowRight}");
			flush();
			expect(document.activeElement).toBe(getByTestId("solid"));
			expect(onChangeSpy).toHaveBeenLastCalledWith("solid");

			// Disabled "vue" is skipped.
			await user.keyboard("{ArrowDown}");
			flush();
			expect(document.activeElement).toBe(getByTestId("svelte"));
			expect(onChangeSpy).toHaveBeenLastCalledWith("svelte");

			// Wraps around.
			await user.keyboard("{ArrowDown}");
			flush();
			expect(document.activeElement).toBe(getByTestId("react"));
			expect(getByTestId("react")).toHaveAttribute("aria-checked", "true");

			await user.keyboard("{ArrowUp}");
			flush();
			expect(document.activeElement).toBe(getByTestId("svelte"));

			await user.keyboard("{ArrowLeft}");
			flush();
			expect(document.activeElement).toBe(getByTestId("solid"));

			await user.keyboard("{Home}");
			flush();
			expect(document.activeElement).toBe(getByTestId("react"));

			await user.keyboard("{End}");
			flush();
			expect(document.activeElement).toBe(getByTestId("svelte"));
			expect(getByTestId("svelte")).toHaveAttribute("aria-checked", "true");

			expect(getByTestId("vue")).toHaveAttribute("aria-disabled", "true");
			expect(getByTestId("vue")).not.toHaveAttribute("tabindex");
		});

		it("keeps the checked chip as the tab stop when the value changes from outside", async () => {
			const user = userEvent.setup();
			const [value, setValue] = createSignal<string | null>(null);

			const { getByTestId, getByText } = render(() => (
				<>
					<button type="button">before</button>
					<Chip.Group
						aria-label="Framework"
						value={value()}
						onChange={setValue}
					>
						<For each={["react", "solid", "vue"]}>
							{(v) => (
								<Chip.Root value={v} data-testid={v}>
									{v}
								</Chip.Root>
							)}
						</For>
					</Chip.Group>
					<button type="button">after</button>
				</>
			));

			flush();

			await user.click(getByTestId("react"));
			flush();
			expect(value()).toBe("react");

			getByText("after").focus();
			flush();

			setValue("vue");
			flush();

			expect(getByTestId("vue")).toHaveAttribute("tabindex", "0");
			expect(getByTestId("react")).toHaveAttribute("tabindex", "-1");

			await user.tab({ shift: true });
			flush();

			expect(document.activeElement).toBe(getByTestId("vue"));
			expect(getByTestId("vue")).toHaveAttribute("aria-checked", "true");
		});

		it("checks the chip that arrow keys move to even with modifier keys held", async () => {
			const user = userEvent.setup();
			const onChangeSpy = vi.fn();

			const { getByTestId } = render(() => (
				<SingleGroup defaultValue="react" onChange={onChangeSpy} />
			));

			flush();

			await user.tab();
			flush();
			expect(document.activeElement).toBe(getByTestId("react"));

			await user.keyboard("{Control>}{ArrowRight}{/Control}");
			flush();
			expect(document.activeElement).toBe(getByTestId("solid"));
			expect(getByTestId("solid")).toHaveAttribute("aria-checked", "true");

			await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
			flush();
			expect(document.activeElement).toBe(getByTestId("vue"));
			expect(getByTestId("vue")).toHaveAttribute("aria-checked", "true");
			expect(onChangeSpy).toHaveBeenLastCalledWith("vue");
		});

		it("can be controlled", () => {
			const [value, setValue] = createSignal<string | null>("react");

			const { getByTestId } = render(() => (
				<Chip.Group value={value()} onChange={() => {}}>
					<Chip.Root value="react" data-testid="react">
						React
					</Chip.Root>
					<Chip.Root value="solid" data-testid="solid">
						Solid
					</Chip.Root>
				</Chip.Group>
			));

			flush();

			fireEvent.click(getByTestId("solid"));
			flush();
			expect(getByTestId("react")).toHaveAttribute("aria-checked", "true");

			setValue("solid");
			flush();
			expect(getByTestId("solid")).toHaveAttribute("aria-checked", "true");
			expect(getByTestId("react")).toHaveAttribute("aria-checked", "false");
		});

		it("disables every chip when the group is disabled", () => {
			const onChangeSpy = vi.fn();

			const { getByRole, getAllByRole } = render(() => (
				<Chip.Group disabled onChange={onChangeSpy}>
					<Chip.Root value="react">React</Chip.Root>
					<Chip.Root value="solid">Solid</Chip.Root>
				</Chip.Group>
			));

			flush();

			expect(getByRole("radiogroup")).toHaveAttribute("aria-disabled", "true");
			expect(getByRole("radiogroup")).not.toHaveAttribute("tabindex");

			for (const radio of getAllByRole("radio")) {
				expect(radio).toHaveAttribute("aria-disabled", "true");
				expect(radio).not.toHaveAttribute("tabindex");
				fireEvent.click(radio);
			}

			flush();
			expect(onChangeSpy).not.toHaveBeenCalled();
		});
	});

	describe("Chip.Group (multiple selection)", () => {
		it("is a group of checkboxes", () => {
			const { getByRole } = render(() => (
				<Chip.Group multiple defaultValue={["solid"]} aria-label="Tags">
					<Chip.Root value="react">React</Chip.Root>
					<Chip.Root value="solid">Solid</Chip.Root>
				</Chip.Group>
			));

			flush();

			const group = getByRole("group");
			const checkboxes = within(group).getAllByRole("checkbox");

			expect(checkboxes).toHaveLength(2);
			expect(checkboxes[0]).toHaveAttribute("aria-checked", "false");
			expect(checkboxes[1]).toHaveAttribute("aria-checked", "true");
		});

		it("toggles chips independently on click", () => {
			const onChangeSpy = vi.fn();

			const { getByTestId } = render(() => (
				<Chip.Group multiple onChange={onChangeSpy}>
					<Chip.Root value="react" data-testid="react">
						React
					</Chip.Root>
					<Chip.Root value="solid" data-testid="solid">
						Solid
					</Chip.Root>
				</Chip.Group>
			));

			flush();

			fireEvent.click(getByTestId("react"));
			flush();
			expect(onChangeSpy).toHaveBeenLastCalledWith(["react"]);

			fireEvent.click(getByTestId("solid"));
			flush();
			expect(onChangeSpy).toHaveBeenLastCalledWith(["react", "solid"]);

			fireEvent.click(getByTestId("react"));
			flush();
			expect(onChangeSpy).toHaveBeenLastCalledWith(["solid"]);
			expect(getByTestId("react")).toHaveAttribute("aria-checked", "false");
		});

		it("moves focus with arrow keys without checking, toggles with Space, and ignores Escape", async () => {
			const user = userEvent.setup();
			const onChangeSpy = vi.fn();

			const { getByTestId } = render(() => (
				<Chip.Group multiple onChange={onChangeSpy}>
					<Chip.Root value="react" data-testid="react">
						React
					</Chip.Root>
					<Chip.Root value="solid" data-testid="solid">
						Solid
					</Chip.Root>
					<Chip.Root value="vue" data-testid="vue">
						Vue
					</Chip.Root>
				</Chip.Group>
			));

			flush();

			await user.tab();
			flush();
			expect(document.activeElement).toBe(getByTestId("react"));

			await user.keyboard("{ArrowRight}");
			flush();
			expect(document.activeElement).toBe(getByTestId("solid"));
			expect(onChangeSpy).not.toHaveBeenCalled();

			// Horizontal group: vertical arrows don't move focus.
			await user.keyboard("{ArrowDown}");
			flush();
			expect(document.activeElement).toBe(getByTestId("solid"));

			await user.keyboard(" ");
			flush();
			expect(onChangeSpy).toHaveBeenLastCalledWith(["solid"]);

			await user.keyboard("{Enter}");
			flush();
			expect(onChangeSpy).toHaveBeenCalledTimes(1);

			await user.keyboard("{ArrowRight} ");
			flush();
			expect(onChangeSpy).toHaveBeenLastCalledWith(["solid", "vue"]);

			await user.keyboard("{Escape}");
			flush();
			expect(getByTestId("solid")).toHaveAttribute("aria-checked", "true");
			expect(getByTestId("vue")).toHaveAttribute("aria-checked", "true");
		});

		it("supports vertical orientation", async () => {
			const user = userEvent.setup();

			const { getByTestId, getByRole } = render(() => (
				<Chip.Group multiple orientation="vertical">
					<Chip.Root value="react" data-testid="react">
						React
					</Chip.Root>
					<Chip.Root value="solid" data-testid="solid">
						Solid
					</Chip.Root>
				</Chip.Group>
			));

			flush();

			expect(getByRole("group")).toHaveAttribute(
				"data-orientation",
				"vertical",
			);

			await user.tab();
			flush();

			await user.keyboard("{ArrowRight}");
			flush();
			expect(document.activeElement).toBe(getByTestId("react"));

			await user.keyboard("{ArrowDown}");
			flush();
			expect(document.activeElement).toBe(getByTestId("solid"));
		});

		it("keeps keyboard focus in the group when a chip is removed with Backspace", async () => {
			const user = userEvent.setup();

			function Removable() {
				const [tags, setTags] = createSignal(["react", "solid", "vue"]);

				return (
					<>
						<Chip.Group multiple>
							<For each={tags()}>
								{(tag) => (
									<Chip.Root value={tag} data-testid={tag}>
										{tag}
										<Chip.Delete
											onClick={() =>
												setTags((prev) => prev.filter((t) => t !== tag))
											}
										/>
									</Chip.Root>
								)}
							</For>
						</Chip.Group>
						<button type="button">after</button>
					</>
				);
			}

			const { getByTestId, queryByTestId } = render(() => <Removable />);

			flush();

			await user.tab();
			flush();
			expect(document.activeElement).toBe(getByTestId("react"));

			await user.keyboard("{Backspace}");
			flush();

			expect(queryByTestId("react")).toBeNull();
			expect(document.activeElement).toBe(getByTestId("solid"));
			expect(getByTestId("solid")).toHaveAttribute("tabindex", "0");

			// Removing the last chip moves focus to the previous one.
			await user.keyboard("{ArrowRight}");
			flush();
			expect(document.activeElement).toBe(getByTestId("vue"));

			await user.keyboard("{Delete}");
			flush();
			expect(queryByTestId("vue")).toBeNull();
			expect(document.activeElement).toBe(getByTestId("solid"));
		});

		it("stays reachable with Tab after the focused chip is removed with the mouse", async () => {
			const user = userEvent.setup();

			function Removable() {
				const [tags, setTags] = createSignal(["react", "solid"]);

				return (
					<>
						<button type="button">before</button>
						<Chip.Group multiple>
							<For each={tags()}>
								{(tag) => (
									<Chip.Root value={tag} data-testid={tag}>
										{tag}
										<Chip.Delete
											data-testid={`delete-${tag}`}
											onClick={() =>
												setTags((prev) => prev.filter((t) => t !== tag))
											}
										/>
									</Chip.Root>
								)}
							</For>
						</Chip.Group>
					</>
				);
			}

			const { getByTestId, getByText } = render(() => <Removable />);

			flush();

			// Focus "react", then move focus out of the group.
			getByTestId("react").focus();
			flush();
			getByText("before").focus();
			flush();

			fireEvent.click(getByTestId("delete-react"));
			flush();

			await user.tab();
			flush();

			expect(document.activeElement).toBe(getByTestId("solid"));
		});

		function MultipleGroup(props: {
			defaultValue?: string[];
			onChange?: (value: string[]) => void;
		}) {
			return (
				<Chip.Group
					multiple
					defaultValue={props.defaultValue}
					onChange={props.onChange}
				>
					<For each={["react", "solid", "vue", "svelte"]}>
						{(value) => (
							<Chip.Root value={value} data-testid={value}>
								{value}
							</Chip.Root>
						)}
					</For>
				</Chip.Group>
			);
		}

		it("does not extend the selection with Shift + arrow keys or Ctrl + Shift + Home/End", async () => {
			const user = userEvent.setup();
			const onChangeSpy = vi.fn();

			const { getByTestId } = render(() => (
				<MultipleGroup onChange={onChangeSpy} />
			));

			flush();

			await user.tab();
			flush();

			// "react" becomes the selection anchor.
			await user.keyboard(" ");
			flush();
			expect(onChangeSpy).toHaveBeenLastCalledWith(["react"]);

			await user.keyboard("{ArrowRight}{Shift>}{ArrowRight}{/Shift}");
			flush();
			expect(document.activeElement).toBe(getByTestId("vue"));

			await user.keyboard("{Control>}{Shift>}{End}{/Shift}{/Control}");
			flush();
			expect(document.activeElement).toBe(getByTestId("svelte"));

			await user.keyboard("{Control>}{Shift>}{Home}{/Shift}{/Control}");
			flush();
			expect(document.activeElement).toBe(getByTestId("react"));

			expect(onChangeSpy).toHaveBeenCalledTimes(1);
			expect(getByTestId("react")).toHaveAttribute("aria-checked", "true");
			for (const value of ["solid", "vue", "svelte"]) {
				expect(getByTestId(value)).toHaveAttribute("aria-checked", "false");
			}
		});

		it("toggles only the clicked chip on Shift + click", async () => {
			const user = userEvent.setup();
			const onChangeSpy = vi.fn();

			const { getByTestId } = render(() => (
				<MultipleGroup onChange={onChangeSpy} />
			));

			flush();

			await user.click(getByTestId("react"));
			flush();
			expect(onChangeSpy).toHaveBeenLastCalledWith(["react"]);

			await user.keyboard("{Shift>}");
			await user.click(getByTestId("vue"));
			await user.keyboard("{/Shift}");
			flush();

			expect(onChangeSpy).toHaveBeenCalledTimes(2);
			expect(onChangeSpy).toHaveBeenLastCalledWith(["react", "vue"]);
			expect(getByTestId("solid")).toHaveAttribute("aria-checked", "false");
		});

		it("marks chips with their key so the group can scroll the focused chip into view", async () => {
			const user = userEvent.setup();

			const { getByRole, getByTestId } = render(() => <MultipleGroup />);

			flush();

			await user.tab();
			await user.keyboard("{ArrowRight}");
			flush();

			expect(getByTestId("solid")).toHaveAttribute("data-key", "solid");
			expect(getByRole("group").querySelector('[data-key="solid"]')).toBe(
				document.activeElement,
			);
		});

		function RemovableGroup(props: {
			multiple?: boolean;
			onChange?: (value: string[] | string | null) => void;
			defaultValue?: string;
			defaultValues?: string[];
			confirmDelete?: () => boolean;
		}) {
			const [tags, setTags] = createSignal(["react", "solid", "vue"]);

			const chips = () => (
				<For each={tags()}>
					{(tag) => (
						<Chip.Root value={tag} data-testid={tag}>
							{tag}
							<Chip.Delete
								onClick={() => {
									if (props.confirmDelete?.() ?? true) {
										setTags((prev) => prev.filter((t) => t !== tag));
									}
								}}
							/>
						</Chip.Root>
					)}
				</For>
			);

			return props.multiple ? (
				<Chip.Group
					multiple
					defaultValue={props.defaultValues}
					onChange={props.onChange}
				>
					{chips()}
				</Chip.Group>
			) : (
				<Chip.Group defaultValue={props.defaultValue} onChange={props.onChange}>
					{chips()}
				</Chip.Group>
			);
		}

		it("drops the value of a removed chip from an uncontrolled selection", async () => {
			const user = userEvent.setup();
			const onChangeSpy = vi.fn();

			const { getByTestId, queryByTestId } = render(() => (
				<RemovableGroup
					multiple
					defaultValues={["react"]}
					onChange={onChangeSpy}
				/>
			));

			flush();

			await user.tab();
			flush();
			expect(document.activeElement).toBe(getByTestId("react"));

			await user.keyboard("{Backspace}");
			flush();

			expect(queryByTestId("react")).toBeNull();
			expect(onChangeSpy).toHaveBeenLastCalledWith([]);
			expect(document.activeElement).toBe(getByTestId("solid"));

			await user.keyboard(" ");
			flush();

			expect(onChangeSpy).toHaveBeenLastCalledWith(["solid"]);
		});

		it("clears a single selection when the checked chip is removed", async () => {
			const user = userEvent.setup();
			const onChangeSpy = vi.fn();

			const { getByTestId, queryByTestId } = render(() => (
				<RemovableGroup defaultValue="react" onChange={onChangeSpy} />
			));

			flush();

			await user.tab();
			flush();
			expect(document.activeElement).toBe(getByTestId("react"));

			await user.keyboard("{Backspace}");
			flush();

			expect(queryByTestId("react")).toBeNull();
			expect(onChangeSpy).toHaveBeenLastCalledWith(null);
			expect(document.activeElement).toBe(getByTestId("solid"));
			expect(getByTestId("solid")).toHaveAttribute("aria-checked", "false");
		});

		it("keeps focus on the chip when its removal is cancelled", async () => {
			const user = userEvent.setup();
			const confirmDelete = vi.fn(() => false);

			const { getByTestId } = render(() => (
				<RemovableGroup multiple confirmDelete={confirmDelete} />
			));

			flush();

			await user.tab();
			flush();
			expect(document.activeElement).toBe(getByTestId("react"));

			await user.keyboard("{Backspace}");
			flush();

			expect(confirmDelete).toHaveBeenCalledTimes(1);
			expect(getByTestId("react")).toBeInTheDocument();
			expect(document.activeElement).toBe(getByTestId("react"));
			expect(getByTestId("react")).toHaveAttribute("tabindex", "0");
		});

		it("does not move focus when the chip's Chip.Delete is disabled", async () => {
			const user = userEvent.setup();
			const onDeleteSpy = vi.fn();

			const { getByTestId } = render(() => (
				<Chip.Group multiple>
					<Chip.Root value="a" data-testid="a">
						A
						<Chip.Delete disabled onClick={onDeleteSpy} />
					</Chip.Root>
					<Chip.Root value="b" data-testid="b">
						B
						<Chip.Delete onClick={onDeleteSpy} />
					</Chip.Root>
				</Chip.Group>
			));

			flush();

			expect(getByTestId("a")).not.toHaveAttribute("aria-keyshortcuts");
			expect(getByTestId("b")).toHaveAttribute(
				"aria-keyshortcuts",
				"Delete Backspace",
			);

			await user.tab();
			flush();
			expect(document.activeElement).toBe(getByTestId("a"));

			await user.keyboard("{Backspace}");
			flush();

			expect(onDeleteSpy).not.toHaveBeenCalled();
			expect(document.activeElement).toBe(getByTestId("a"));
		});
	});
});
