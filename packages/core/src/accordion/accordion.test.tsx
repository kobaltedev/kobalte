/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/21a7c97dc8efa79fecca36428eec49f187294085/packages/react/accordion/src/Accordion.test.tsx
 */

import { installPointerEvent } from "@kobalte/tests";
import { fireEvent, render, screen, within } from "@solidjs/testing-library";
import type { ComponentProps } from "@solidjs/web";
import userEvent from "@testing-library/user-event";
import { For, flush } from "solid-js";
import { vi } from "vitest";

import * as Dialog from "../dialog/index.tsx";
import * as Popover from "../popover/index.tsx";
import * as Accordion from ".";

function AccordionTest(props: ComponentProps<typeof Accordion.Root>) {
	return (
		<Accordion.Root data-testid="container" {...props}>
			<For each={["one", "two", "three"]}>
				{(val) => (
					<Accordion.Item value={val} data-testid={`item-${val}`}>
						<Accordion.Header data-testid={`header-${val}`}>
							<Accordion.Trigger>Trigger {val}</Accordion.Trigger>
						</Accordion.Header>
						<Accordion.Content>Content {val}</Accordion.Content>
					</Accordion.Item>
				)}
			</For>
		</Accordion.Root>
	);
}

describe.skipIf(process.env.GITHUB_ACTIONS)("Accordion", () => {
	installPointerEvent();

	it("renders properly", () => {
		const { getAllByRole } = render(() => (
			<AccordionTest defaultValue={["one"]} />
		));

		const items = getAllByRole("heading");
		expect(items.length).toBe(3);

		for (const item of items) {
			const button = within(item).getByRole("button");
			expect(button).toHaveAttribute("aria-expanded");

			if (button.getAttribute("aria-expanded") === "true") {
				expect(button).toHaveAttribute("aria-controls");

				const region = document.getElementById(
					button.getAttribute("aria-controls")!,
				);
				expect(region).toBeTruthy();
				expect(region).toHaveAttribute("aria-labelledby", button.id);
				expect(region).toHaveAttribute("role", "region");
				expect(region).toHaveTextContent("Content one");
			}
		}
	});

	describe("falls back to defaults when props are undefined", () => {
		it("root 'id'", () => {
			const { getByTestId } = render(() => <AccordionTest id={undefined} />);

			expect(getByTestId("container").id).toMatch(/^accordion-/);
		});

		it("root 'shouldFocusWrap'", async () => {
			const { getAllByRole } = render(() => (
				<AccordionTest shouldFocusWrap={undefined} />
			));

			const [firstItem, , thirdItem] = getAllByRole("button");

			firstItem.focus();
			fireEvent.keyDown(firstItem, { key: "ArrowUp" });
			await Promise.resolve();
			expect(document.activeElement).toBe(thirdItem);
		});

		it("item, trigger and content 'id'", () => {
			const { getAllByRole } = render(() => (
				<Accordion.Root multiple defaultValue={["one", "two"]}>
					<For each={["one", "two"]}>
						{(val) => (
							<Accordion.Item value={val} id={undefined}>
								<Accordion.Header>
									<Accordion.Trigger id={undefined}>
										Trigger {val}
									</Accordion.Trigger>
								</Accordion.Header>
								<Accordion.Content id={undefined}>
									Content {val}
								</Accordion.Content>
							</Accordion.Item>
						)}
					</For>
				</Accordion.Root>
			));

			const [first, second] = getAllByRole("button");

			expect(first.id).toBeTruthy();
			expect(first.id).not.toContain("undefined");
			expect(first.id).not.toBe(second.id);

			const region = document.getElementById(
				first.getAttribute("aria-controls")!,
			);
			expect(region).toHaveAttribute("aria-labelledby", first.id);
		});
	});

	it("can have default expanded value", async () => {
		const { getAllByRole, getByText } = render(() => (
			<AccordionTest defaultValue={["one"]} />
		));

		const buttons = getAllByRole("button");
		const [firstItem] = buttons;
		const contentOne = getByText("Content one");

		expect(firstItem).toHaveAttribute("aria-expanded", "true");
		expect(contentOne).toBeVisible();
	});

	it("can be controlled", async () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole, getByText } = render(() => (
			<AccordionTest value={["one"]} onChange={onChangeSpy} />
		));

		const buttons = getAllByRole("button");
		const [firstItem, secondItem] = buttons;
		const contentOne = getByText("Content one");

		expect(firstItem).toHaveAttribute("aria-expanded", "true");
		expect(contentOne).toBeVisible();
		expect(secondItem).toHaveAttribute("aria-expanded", "false");

		await userEvent.click(secondItem);
		expect(onChangeSpy).toHaveBeenCalledWith(["two"]);
		expect(onChangeSpy).toHaveBeenCalledTimes(1);

		// First item is still expanded because Accordion is controlled.
		expect(firstItem).toHaveAttribute("aria-expanded", "true");
		expect(contentOne).toBeVisible();
		expect(secondItem).toHaveAttribute("aria-expanded", "false");
	});

	it("allows users to navigate accordion headers through arrow keys", async () => {
		const { getAllByRole } = render(() => <AccordionTest />);

		const buttons = getAllByRole("button");
		const [firstItem, secondItem, thirdItem] = buttons;

		firstItem.focus();
		expect(document.activeElement).toBe(firstItem);

		fireEvent.keyDown(firstItem, { key: "ArrowUp" });
		await Promise.resolve();
		expect(document.activeElement).toBe(thirdItem);

		fireEvent.keyDown(thirdItem, { key: "ArrowDown" });
		await Promise.resolve();
		expect(document.activeElement).toBe(firstItem);

		fireEvent.keyDown(firstItem, { key: "ArrowDown" });
		await Promise.resolve();
		expect(document.activeElement).toBe(secondItem);

		fireEvent.keyDown(secondItem, { key: "ArrowDown" });
		await Promise.resolve();
		expect(document.activeElement).toBe(thirdItem);

		fireEvent.keyDown(thirdItem, { key: "ArrowUp" });
		await Promise.resolve();
		expect(document.activeElement).toBe(secondItem);
	});

	it("should not wrap focus when navigating accordion headers through arrow keys if 'shouldFocusWrap=false'", async () => {
		const { getAllByRole } = render(() => (
			<AccordionTest shouldFocusWrap={false} />
		));

		const buttons = getAllByRole("button");
		const [firstItem, secondItem, thirdItem] = buttons;

		firstItem.focus();
		expect(document.activeElement).toBe(firstItem);

		fireEvent.keyDown(firstItem, { key: "ArrowUp" });
		await Promise.resolve();
		expect(document.activeElement).toBe(firstItem);

		fireEvent.keyDown(firstItem, { key: "ArrowDown" });
		await Promise.resolve();
		expect(document.activeElement).toBe(secondItem);

		fireEvent.keyDown(secondItem, { key: "ArrowDown" });
		await Promise.resolve();
		expect(document.activeElement).toBe(thirdItem);

		fireEvent.keyDown(thirdItem, { key: "ArrowDown" });
		await Promise.resolve();
		expect(document.activeElement).toBe(thirdItem);

		fireEvent.keyDown(thirdItem, { key: "ArrowUp" });
		await Promise.resolve();
		expect(document.activeElement).toBe(secondItem);
	});

	it("allows users to navigate to first/last accordion headers through 'Home/End' keys", async () => {
		const { getAllByRole } = render(() => <AccordionTest />);

		const buttons = getAllByRole("button");
		const [firstItem, _, thirdItem] = buttons;

		firstItem.focus();
		expect(document.activeElement).toBe(firstItem);

		fireEvent.keyDown(firstItem, { key: "End" });
		await Promise.resolve();
		expect(document.activeElement).toBe(thirdItem);

		fireEvent.keyDown(thirdItem, { key: "Home" });
		await Promise.resolve();
		expect(document.activeElement).toBe(firstItem);
	});

	it("allows users to navigate accordion headers through the tab key", async () => {
		const { getAllByRole } = render(() => <AccordionTest />);

		const buttons = getAllByRole("button");
		const [firstItem, secondItem, thirdItem] = buttons;

		firstItem.focus();
		expect(document.activeElement).toBe(firstItem);

		await userEvent.tab();
		expect(document.activeElement).toBe(secondItem);

		await userEvent.tab({ shift: true });
		expect(document.activeElement).toBe(firstItem);

		await userEvent.tab();
		expect(document.activeElement).toBe(secondItem);

		await userEvent.tab();
		expect(document.activeElement).toBe(thirdItem);

		await userEvent.tab();
		expect(document.activeElement).not.toBe(firstItem);
		expect(document.activeElement).not.toBe(secondItem);
		expect(document.activeElement).not.toBe(thirdItem);

		await userEvent.tab({ shift: true });
		expect(document.activeElement).toBe(thirdItem);
	});

	it("should toggle between different accordion items when clicking a trigger", async () => {
		const { getAllByRole, getByText } = render(() => <AccordionTest />);

		const buttons = getAllByRole("button");
		const [firstItem, secondItem] = buttons;

		await userEvent.click(firstItem);
		const contentOne = getByText("Content one");
		expect(firstItem).toHaveAttribute("aria-expanded", "true");
		expect(contentOne).toBeVisible();

		await userEvent.click(secondItem);
		expect(firstItem).toHaveAttribute("aria-expanded", "false");
		//		expect(contentOne).not.toBeVisible(); // TODO: fix solid-presence vitest

		const contentTwo = getByText("Content two");
		expect(secondItem).toHaveAttribute("aria-expanded", "true");
		expect(contentTwo).toBeVisible();
	});

	it("should no toggle the same accordion item when clicking its trigger by default", async () => {
		const { getAllByRole, getByText } = render(() => <AccordionTest />);

		const buttons = getAllByRole("button");
		const [firstItem] = buttons;

		await userEvent.click(firstItem);
		const contentOne = getByText("Content one");
		expect(firstItem).toHaveAttribute("aria-expanded", "true");
		expect(contentOne).toBeVisible();

		await userEvent.click(firstItem);

		// Stay expanded because Accordion is not `multiple` or `collapsible`.
		expect(firstItem).toHaveAttribute("aria-expanded", "true");
		expect(contentOne).toBeVisible();
	});

	it("should call 'onChange' when clicking a trigger", async () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<AccordionTest onChange={onChangeSpy} />
		));

		const buttons = getAllByRole("button");
		const [firstItem, secondItem] = buttons;

		await userEvent.click(firstItem);
		expect(onChangeSpy).toHaveBeenCalledWith(["one"]);

		await userEvent.click(firstItem);

		// Called once because Accordion is not `multiple` or `collapsible`.
		expect(onChangeSpy).toHaveBeenCalledTimes(1);

		await userEvent.click(secondItem);
		expect(onChangeSpy).toHaveBeenCalledWith(["two"]);
		expect(onChangeSpy).toHaveBeenCalledTimes(2);
	});

	describe("collapsible", () => {
		it("should toggle the same accordion item when clicking its trigger if collapsible", async () => {
			const { getAllByRole, getByText } = render(() => (
				<AccordionTest collapsible defaultValue={["one"]} />
			));

			const buttons = getAllByRole("button");
			const [firstItem] = buttons;

			expect(firstItem).toHaveAttribute("aria-expanded", "true");
			expect(getByText("Content one")).toBeVisible();

			await userEvent.click(firstItem);
			expect(firstItem).toHaveAttribute("aria-expanded", "false");
			//			expect(queryByText("Content one")).not.toBeInTheDocument(); // TODO: fix solid-presence vitest

			await userEvent.click(firstItem);
			expect(firstItem).toHaveAttribute("aria-expanded", "true");
			expect(getByText("Content one")).toBeVisible();
		});

		it("should allows users to open and close accordion item with enter / space key when collapsible", async () => {
			const { getAllByRole, getByText } = render(() => (
				<AccordionTest collapsible defaultValue={["one"]} />
			));

			const buttons = getAllByRole("button");
			const [firstItem] = buttons;

			expect(firstItem).toHaveAttribute("aria-expanded", "true");
			expect(getByText("Content one")).toBeVisible();

			firstItem.focus();
			expect(document.activeElement).toBe(firstItem);

			fireEvent.keyDown(firstItem, { key: "Enter" });
			fireEvent.keyUp(firstItem, { key: "Enter" });
			await Promise.resolve();

			expect(firstItem).toHaveAttribute("aria-expanded", "false");
			//			expect(queryByText("Content one")).not.toBeInTheDocument(); // TODO: fix solid-presence vitest

			fireEvent.keyDown(firstItem, { key: "Enter" });
			fireEvent.keyUp(firstItem, { key: "Enter" });
			await Promise.resolve();

			expect(firstItem).toHaveAttribute("aria-expanded", "true");
			expect(getByText("Content one")).toBeVisible();
		});
	});

	describe("multiple", () => {
		it("should expand multiple accordion items when clicking triggers", async () => {
			const { getAllByRole, getByText } = render(() => (
				<AccordionTest multiple />
			));

			const buttons = getAllByRole("button");
			const [firstItem, secondItem] = buttons;

			await userEvent.click(firstItem);
			const contentOne = getByText("Content one");
			expect(firstItem).toHaveAttribute("aria-expanded", "true");
			expect(contentOne).toBeVisible();

			await userEvent.click(secondItem);
			const contentTwo = getByText("Content two");
			expect(secondItem).toHaveAttribute("aria-expanded", "true");
			expect(contentTwo).toBeVisible();

			// Content one stay expanded
			expect(firstItem).toHaveAttribute("aria-expanded", "true");
			expect(contentOne).toBeVisible();
		});

		it("should toggle the same accordion item when clicking its trigger if multiple", async () => {
			const { getAllByRole, getByText } = render(() => (
				<AccordionTest multiple defaultValue={["one"]} />
			));

			const buttons = getAllByRole("button");
			const [firstItem] = buttons;

			expect(firstItem).toHaveAttribute("aria-expanded", "true");
			expect(getByText("Content one")).toBeVisible();

			await userEvent.click(firstItem);
			expect(firstItem).toHaveAttribute("aria-expanded", "false");
			//			expect(queryByText("Content one")).not.toBeInTheDocument(); // TODO: fix solid-presence vitest

			await userEvent.click(firstItem);
			expect(firstItem).toHaveAttribute("aria-expanded", "true");
			expect(getByText("Content one")).toBeVisible();
		});

		it("should allows users to open and close accordion item with enter / space key when multiple", async () => {
			const { getAllByRole, getByText } = render(() => (
				<AccordionTest multiple defaultValue={["one"]} />
			));

			const buttons = getAllByRole("button");
			const [firstItem] = buttons;

			expect(firstItem).toHaveAttribute("aria-expanded", "true");
			expect(getByText("Content one")).toBeVisible();

			firstItem.focus();
			expect(document.activeElement).toBe(firstItem);

			fireEvent.keyDown(firstItem, { key: "Enter" });
			fireEvent.keyUp(firstItem, { key: "Enter" });
			await Promise.resolve();

			expect(firstItem).toHaveAttribute("aria-expanded", "false");
			//			expect(queryByText("Content one")).not.toBeInTheDocument(); // TODO: fix solid-presence vitest

			fireEvent.keyDown(firstItem, { key: "Enter" });
			fireEvent.keyUp(firstItem, { key: "Enter" });
			await Promise.resolve();

			expect(firstItem).toHaveAttribute("aria-expanded", "true");
			expect(getByText("Content one")).toBeVisible();
		});

		it("should call 'onChange' when clicking triggers", async () => {
			const onChangeSpy = vi.fn();

			const { getAllByRole } = render(() => (
				<AccordionTest multiple onChange={onChangeSpy} />
			));

			const buttons = getAllByRole("button");
			const [firstItem, secondItem] = buttons;

			await userEvent.click(firstItem);
			expect(onChangeSpy).toHaveBeenCalledWith(["one"]);

			await userEvent.click(secondItem);
			expect(onChangeSpy).toHaveBeenCalledWith(["one", "two"]);

			expect(onChangeSpy).toHaveBeenCalledTimes(2);
		});
	});

	describe("Escape key", () => {
		it.each([
			["single", {}],
			["collapsible", { collapsible: true }],
			["multiple", { multiple: true }],
		])(
			"should keep the items expanded and not prevent the event (%s)",
			(_, props) => {
				const onChangeSpy = vi.fn();
				const onKeyDownSpy = vi.fn();
				const { getAllByRole } = render(() => (
					<AccordionTest
						defaultValue={["one"]}
						onChange={onChangeSpy}
						onKeyDown={onKeyDownSpy}
						{...props}
					/>
				));

				const trigger = getAllByRole("button")[0]!;
				trigger.focus();

				// `fireEvent` returns `false` when the default is prevented.
				expect(fireEvent.keyDown(trigger, { key: "Escape" })).toBe(true);
				flush();

				expect(trigger).toHaveAttribute("aria-expanded", "true");
				expect(onChangeSpy).not.toHaveBeenCalled();
				expect(onKeyDownSpy).toHaveBeenCalledTimes(1);
			},
		);

		it("should close a parent dialog", async () => {
			const onOpenChangeSpy = vi.fn();
			render(() => (
				<Dialog.Root defaultOpen onOpenChange={onOpenChangeSpy}>
					<Dialog.Portal>
						<Dialog.Content>
							<AccordionTest collapsible defaultValue={["one"]} />
						</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			));

			screen.getByText("Trigger one").focus();
			await userEvent.keyboard("{Escape}");

			expect(onOpenChangeSpy).toHaveBeenCalledExactlyOnceWith(false);
		});

		it("should close a parent popover from a nested accordion", async () => {
			const onOpenChangeSpy = vi.fn();
			render(() => (
				<Popover.Root defaultOpen onOpenChange={onOpenChangeSpy}>
					<Popover.Trigger>Open</Popover.Trigger>
					<Popover.Portal>
						<Popover.Content>
							<Accordion.Root collapsible defaultValue={["outer"]}>
								<Accordion.Item value="outer">
									<Accordion.Header>
										<Accordion.Trigger>Outer</Accordion.Trigger>
									</Accordion.Header>
									<Accordion.Content>
										<AccordionTest multiple defaultValue={["one"]} />
									</Accordion.Content>
								</Accordion.Item>
							</Accordion.Root>
						</Popover.Content>
					</Popover.Portal>
				</Popover.Root>
			));

			screen.getByText("Trigger one").focus();
			await userEvent.keyboard("{Escape}");

			expect(onOpenChangeSpy).toHaveBeenCalledExactlyOnceWith(false);
		});

		it("should not close a parent dialog when 'onKeyDown' prevents the event", async () => {
			const onOpenChangeSpy = vi.fn();
			render(() => (
				<Dialog.Root defaultOpen onOpenChange={onOpenChangeSpy}>
					<Dialog.Portal>
						<Dialog.Content>
							<AccordionTest onKeyDown={(e) => e.preventDefault()} />
						</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			));

			screen.getByText("Trigger one").focus();
			await userEvent.keyboard("{Escape}");

			expect(onOpenChangeSpy).not.toHaveBeenCalled();
		});
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<Accordion.Root defaultValue={["one"]} {...extra}>
					<Accordion.Item value="one" {...extra}>
						<Accordion.Header {...extra}>
							<Accordion.Trigger {...extra}>Trigger</Accordion.Trigger>
						</Accordion.Header>
						<Accordion.Content {...extra}>Content</Accordion.Content>
					</Accordion.Item>
				</Accordion.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(5);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
