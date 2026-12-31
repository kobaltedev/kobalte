import { createPointerEvent, installPointerEvent } from "@kobalte/tests";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from "@solidjs/testing-library";
import type { ComponentProps } from "@solidjs/web";
import userEvent from "@testing-library/user-event";
import { flush } from "solid-js";
import { vi } from "vitest";
import * as Dialog from "../dialog/index.tsx";
import * as Popover from "../popover/index.tsx";
import * as ToggleGroup from ".";

describe("ToggleGroup", () => {
	let user: ReturnType<typeof userEvent.setup>;

	beforeEach(() => {
		vi.useFakeTimers();
		user = userEvent.setup({ delay: null });
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	installPointerEvent();

	it("falls back to the default orientation, id and selection mode when passed as undefined", async () => {
		const { getByRole } = render(() => (
			<ToggleGroup.Root
				orientation={undefined}
				id={undefined}
				multiple={undefined}
			>
				<ToggleGroup.Item data-testid="item" value="dogs">
					Dogs
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="cats">
					Cats
				</ToggleGroup.Item>
			</ToggleGroup.Root>
		));

		const toggleGroup = getByRole("group");
		const toggles = within(toggleGroup).getAllByTestId("item");

		expect(toggleGroup).toHaveAttribute("data-orientation", "horizontal");
		expect(toggleGroup.id).toMatch(/^group-/);

		toggles[0].focus();
		await Promise.resolve();

		fireEvent.keyDown(toggles[0], {
			key: "ArrowRight",
			code: 39,
			charCode: 39,
		});
		await Promise.resolve();

		expect(toggles[1]).toHaveFocus();
	});

	it("can have a default value", async () => {
		const onChangeSpy = vi.fn();

		const { getByRole, getAllByTestId, getByText } = render(() => (
			<ToggleGroup.Root defaultValue="cats" onChange={onChangeSpy}>
				<ToggleGroup.Item data-testid="item" value="dogs">
					Dogs
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="cats">
					Cats
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="dragons">
					Dragons
				</ToggleGroup.Item>
			</ToggleGroup.Root>
		));

		const toggleGroup = getByRole("group");
		const buttons = getAllByTestId("item") as HTMLButtonElement[];

		expect(toggleGroup).toBeTruthy();
		expect(buttons.length).toBe(3);
		expect(onChangeSpy).not.toHaveBeenCalled();

		expect(buttons[0]).toHaveAttribute("aria-pressed", "false");
		expect(buttons[1]).toHaveAttribute("aria-pressed", "true");
		expect(buttons[2]).toHaveAttribute("aria-pressed", "false");

		const dragons = getByText("Dragons");

		fireEvent.click(dragons);
		await Promise.resolve();

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect(onChangeSpy).toHaveBeenCalledWith("dragons");

		expect(buttons[0]).toHaveAttribute("aria-pressed", "false");
		expect(buttons[1]).toHaveAttribute("aria-pressed", "false");
		expect(buttons[2]).toHaveAttribute("aria-pressed", "true");
	});

	it("allows user to change toggle item via left/right arrow keys with horizontal group", async () => {
		const { getByRole } = render(() => (
			<ToggleGroup.Root>
				<ToggleGroup.Item data-testid="item" value="dogs">
					Dogs
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="cats">
					Cats
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="dragons">
					Dragons
				</ToggleGroup.Item>
			</ToggleGroup.Root>
		));

		const toggleGroup = getByRole("group");
		const toggles = within(toggleGroup).getAllByTestId("item");
		const selectedItem = toggles[0];

		expect(toggleGroup).toHaveAttribute("data-orientation", "horizontal");

		expect(selectedItem).toHaveAttribute("tabindex", "-1");
		selectedItem.focus();
		await Promise.resolve();

		fireEvent.keyDown(selectedItem, {
			key: "ArrowRight",
			code: 39,
			charCode: 39,
		});
		await Promise.resolve();

		const nextSelectedItem = toggles[1];
		expect(nextSelectedItem).toHaveAttribute("tabindex", "0");

		fireEvent.keyDown(nextSelectedItem, {
			key: "ArrowLeft",
			code: 37,
			charCode: 37,
		});
		await Promise.resolve();

		expect(selectedItem).toHaveAttribute("tabindex", "0");

		/** Doesn't change selection because its horizontal group. */
		fireEvent.keyDown(selectedItem, { key: "ArrowUp", code: 38, charCode: 38 });
		await Promise.resolve();

		expect(selectedItem).toHaveAttribute("tabindex", "0");

		fireEvent.keyDown(selectedItem, {
			key: "ArrowDown",
			code: 40,
			charCode: 40,
		});
		await Promise.resolve();

		expect(selectedItem).toHaveAttribute("tabindex", "0");
	});

	it("allows user to change toggle item via up/down arrow keys with vertical group", async () => {
		const { getByRole } = render(() => (
			<ToggleGroup.Root orientation="vertical">
				<ToggleGroup.Item data-testid="item" value="dogs">
					Dogs
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="cats">
					Cats
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="dragons">
					Dragons
				</ToggleGroup.Item>
			</ToggleGroup.Root>
		));

		const toggleGroup = getByRole("group");
		const toggles = within(toggleGroup).getAllByTestId("item");
		const selectedItem = toggles[0];

		expect(toggleGroup).toHaveAttribute("data-orientation", "vertical");

		expect(selectedItem).toHaveAttribute("tabindex", "-1");
		selectedItem.focus();
		await Promise.resolve();

		fireEvent.keyDown(selectedItem, {
			key: "ArrowDown",
			code: 40,
			charCode: 40,
		});
		await Promise.resolve();

		const nextSelectedItem = toggles[1];
		expect(nextSelectedItem).toHaveAttribute("tabindex", "0");

		fireEvent.keyDown(nextSelectedItem, {
			key: "ArrowUp",
			code: 38,
			charCode: 38,
		});
		await Promise.resolve();

		expect(selectedItem).toHaveAttribute("tabindex", "0");

		/** Doesn't change selection because its vertical group. */
		fireEvent.keyDown(selectedItem, {
			key: "ArrowRight",
			code: 39,
			charCode: 39,
		});
		await Promise.resolve();

		expect(selectedItem).toHaveAttribute("tabindex", "0");

		fireEvent.keyDown(nextSelectedItem, {
			key: "ArrowLeft",
			code: 37,
			charCode: 37,
		});
		await Promise.resolve();

		expect(selectedItem).toHaveAttribute("tabindex", "0");
	});

	it("select last item via end key / select first item via home key", async () => {
		const { getByRole } = render(() => (
			<ToggleGroup.Root>
				<ToggleGroup.Item data-testid="item" value="dogs">
					Dogs
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="cats">
					Cats
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="dragons">
					Dragons
				</ToggleGroup.Item>
			</ToggleGroup.Root>
		));

		const toggleGroup = getByRole("group");
		const toggles = within(toggleGroup).getAllByTestId("item");
		const firstItem = toggles[0];

		firstItem.focus();
		await Promise.resolve();

		expect(toggleGroup).toHaveAttribute("data-orientation", "horizontal");

		expect(firstItem).toHaveAttribute("tabindex", "0");

		fireEvent.keyDown(firstItem, { key: "End", code: 35, charCode: 35 });
		await Promise.resolve();

		const lastItem = toggles[toggles.length - 1];

		expect(lastItem).toHaveAttribute("tabindex", "0");

		fireEvent.keyDown(lastItem, { key: "Home", code: 36, charCode: 36 });
		await Promise.resolve();

		expect(firstItem).toHaveAttribute("tabindex", "0");
	});

	it("supports using click to change state", async () => {
		const { getByRole } = render(() => (
			<ToggleGroup.Root>
				<ToggleGroup.Item data-testid="item" value="dogs">
					Dogs
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="cats">
					Cats
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="dragons">
					Dragons
				</ToggleGroup.Item>
			</ToggleGroup.Root>
		));

		const toggleGroup = getByRole("group");
		const toggles = within(toggleGroup).getAllByTestId("item");
		const [firstItem, secondItem] = toggles;

		expect(firstItem).toHaveAttribute("aria-pressed", "false");

		fireEvent(
			secondItem,
			createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		expect(secondItem).toHaveAttribute("aria-pressed", "true");

		fireEvent(
			firstItem,
			createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		expect(firstItem).toHaveAttribute("aria-pressed", "true");
		expect(secondItem).toHaveAttribute("aria-pressed", "false");
	});

	it("multi-select", async () => {
		const { getByRole } = render(() => (
			<ToggleGroup.Root multiple>
				<ToggleGroup.Item data-testid="item" value="dogs">
					Dogs
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="cats">
					Cats
				</ToggleGroup.Item>
				<ToggleGroup.Item data-testid="item" value="dragons">
					Dragons
				</ToggleGroup.Item>
			</ToggleGroup.Root>
		));

		const toggleGroup = getByRole("group");
		const toggles = within(toggleGroup).getAllByTestId("item");
		const [firstItem, secondItem] = toggles;

		expect(firstItem).toHaveAttribute("aria-pressed", "false");

		fireEvent(
			secondItem,
			createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		fireEvent(
			firstItem,
			createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		expect(firstItem).toHaveAttribute("aria-pressed", "true");
		expect(secondItem).toHaveAttribute("aria-pressed", "true");
	});

	it.skipIf(process.env.GITHUB_ACTIONS)(
		"should focus the selected item when tabbing in for the first time",
		async () => {
			const { getByRole } = render(() => (
				<ToggleGroup.Root defaultValue="dragons">
					<ToggleGroup.Item data-testid="item" value="dogs">
						Dogs
					</ToggleGroup.Item>
					<ToggleGroup.Item data-testid="item" value="cats">
						Cats
					</ToggleGroup.Item>
					<ToggleGroup.Item data-testid="item" value="dragons">
						Dragons
					</ToggleGroup.Item>
				</ToggleGroup.Root>
			));

			await user.tab();
			flush();

			const toggleGroup = getByRole("group");
			const toggles = within(toggleGroup).getAllByTestId("item");

			expect(document.activeElement).toBe(toggles[2]);
		},
	);

	it.skipIf(process.env.GITHUB_ACTIONS)(
		"should not focus if group is disabled",
		async () => {
			const { getByTestId } = render(() => (
				<>
					<ToggleGroup.Root disabled>
						<ToggleGroup.Item value="dogs">Dogs</ToggleGroup.Item>
						<ToggleGroup.Item value="cats">Cats</ToggleGroup.Item>
						<ToggleGroup.Item value="dragons">Dragons</ToggleGroup.Item>
					</ToggleGroup.Root>
					<button data-testid="focus-btn" type="button">
						hi
					</button>
				</>
			));

			await user.tab();
			flush();

			const button = getByTestId("focus-btn");

			expect(document.activeElement).toBe(button);
		},
	);

	it.skipIf(process.env.GITHUB_ACTIONS)(
		"disabled item should be be pressed",
		async () => {
			const onValueChangeSpy = vi.fn();

			const { getByRole } = render(() => (
				<ToggleGroup.Root>
					<ToggleGroup.Item data-testid="item" value="dogs">
						Dogs
					</ToggleGroup.Item>
					<ToggleGroup.Item data-testid="item" value="cats" disabled>
						Cats
					</ToggleGroup.Item>
					<ToggleGroup.Item data-testid="item" value="dragons">
						Dragons
					</ToggleGroup.Item>
				</ToggleGroup.Root>
			));

			await user.tab();
			flush();

			const toggleGroup = getByRole("group");
			const toggles = within(toggleGroup).getAllByTestId("item");

			expect(document.activeElement).toBe(toggles[0]);

			await user.click(toggles[1]);

			expect(onValueChangeSpy).not.toBeCalled();
		},
	);

	it.each([
		["a selected value", "day"],
		["no selection", undefined],
	])(
		"focusing an item from outside the group keeps focus on that item (%s)",
		async (_, value) => {
			const { getByRole } = render(() => (
				<ToggleGroup.Root aria-label="Precision" value={value}>
					<ToggleGroup.Item value="day">Day</ToggleGroup.Item>
					<ToggleGroup.Item value="month">Month</ToggleGroup.Item>
					<ToggleGroup.Item value="year">Year</ToggleGroup.Item>
				</ToggleGroup.Root>
			));

			const year = getByRole("button", { name: "Year" });

			year.focus();
			flush();

			expect(document.activeElement).toBe(year);
		},
	);
});

describe("ToggleGroup function-spread props", () => {
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<ToggleGroup.Root defaultValue="a" {...extra}>
					<ToggleGroup.Item value="a" {...extra}>
						A
					</ToggleGroup.Item>
					<ToggleGroup.Item value="b" {...extra}>
						B
					</ToggleGroup.Item>
				</ToggleGroup.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(3);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});

// Clearing fake timers with pending Dialog or Popover frames can stall
// jsdom's requestAnimationFrame in later files with `isolate: false`.
describe("ToggleGroup Escape key", () => {
	let user: ReturnType<typeof userEvent.setup>;

	beforeEach(() => {
		user = userEvent.setup({ delay: null });
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	installPointerEvent();

	const modes = [
		{ multiple: false, defaultValue: "dogs" },
		{ multiple: true, defaultValue: ["dogs", "cats"] },
	] satisfies ToggleGroup.ToggleGroupRootOptions[];

	function TestGroup(props: ComponentProps<typeof ToggleGroup.Root<"div">>) {
		return (
			<ToggleGroup.Root {...props}>
				<ToggleGroup.Item value="dogs">Dogs</ToggleGroup.Item>
				<ToggleGroup.Item value="cats">Cats</ToggleGroup.Item>
			</ToggleGroup.Root>
		);
	}

	function focusDogs() {
		const item = screen.getByRole("button", { name: "Dogs" });
		item.focus();
		expect(item).toHaveFocus();
		return item;
	}

	function expectPressedItems(multiple: boolean) {
		expect(screen.getByText("Dogs")).toHaveAttribute("aria-pressed", "true");
		expect(screen.getByText("Cats")).toHaveAttribute(
			"aria-pressed",
			String(multiple),
		);
	}

	it.each(modes)(
		"keeps the items pressed and does not prevent the event (multiple: $multiple)",
		(props) => {
			const onChangeSpy = vi.fn();
			const onKeyDownSpy = vi.fn();
			render(() => (
				<TestGroup {...props} onChange={onChangeSpy} onKeyDown={onKeyDownSpy} />
			));

			const item = focusDogs();
			expect(fireEvent.keyDown(item, { key: "Escape" })).toBe(true);
			flush();

			expectPressedItems(props.multiple);
			expect(onChangeSpy).not.toHaveBeenCalled();
			expect(onKeyDownSpy).toHaveBeenCalledTimes(1);
		},
	);

	it("does not prevent the event when no item is pressed", () => {
		render(() => <TestGroup />);

		const item = focusDogs();
		expect(fireEvent.keyDown(item, { key: "Escape" })).toBe(true);
	});

	it.each(modes)(
		"closes a parent dialog without changing the selection (multiple: $multiple)",
		async (props) => {
			const onOpenChangeSpy = vi.fn();
			render(() => (
				<Dialog.Root defaultOpen forceMount onOpenChange={onOpenChangeSpy}>
					<Dialog.Portal>
						<Dialog.Content>
							<TestGroup {...props} />
						</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			));

			focusDogs();
			await user.keyboard("{Escape}");
			flush();

			expect(onOpenChangeSpy).toHaveBeenCalledExactlyOnceWith(false);
			expectPressedItems(props.multiple);
		},
	);

	it("closes a parent popover", async () => {
		const onOpenChangeSpy = vi.fn();
		render(() => (
			<Popover.Root defaultOpen onOpenChange={onOpenChangeSpy}>
				<Popover.Trigger>Open</Popover.Trigger>
				<Popover.Portal>
					<Popover.Content>
						<TestGroup defaultValue="dogs" />
					</Popover.Content>
				</Popover.Portal>
			</Popover.Root>
		));

		focusDogs();
		await user.keyboard("{Escape}");

		expect(onOpenChangeSpy).toHaveBeenCalledExactlyOnceWith(false);
	});

	it("does not close a parent dialog when 'onKeyDown' prevents the event", async () => {
		const onOpenChangeSpy = vi.fn();
		render(() => (
			<Dialog.Root defaultOpen onOpenChange={onOpenChangeSpy}>
				<Dialog.Portal>
					<Dialog.Content>
						<TestGroup onKeyDown={(e) => e.preventDefault()} />
					</Dialog.Content>
				</Dialog.Portal>
			</Dialog.Root>
		));

		focusDogs();
		await user.keyboard("{Escape}");

		expect(onOpenChangeSpy).not.toHaveBeenCalled();
	});
});
