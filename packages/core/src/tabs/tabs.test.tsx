/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/703ab7b4559ecd4fc611e7f2c0e758867990fe01/packages/@react-spectrum/tabs/test/Tabs.test.js
 */

import {
	captureReactivityDiagnostics,
	captureReruns,
	createPointerEvent,
	installAnimationsMock,
} from "@kobalte/tests";
import { fireEvent, render, within } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createSignal, For, flush, Show } from "solid-js";
import { afterEach, onTestFinished, vi } from "vitest";

import { I18nProvider } from "../i18n/i18n-provider.tsx";
import * as Tabs from ".";

describe("Tabs", () => {
	// Make userEvent work with jest fakeTimers
	// See https://github.com/testing-library/user-event/issues/833#issuecomment-1013797822
	const user = userEvent.setup({ delay: null });

	const onValueChangeSpy = vi.fn();

	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.clearAllMocks();
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	it("renders properly", async () => {
		const { getByRole } = render(() => (
			<Tabs.Root>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
					<Tabs.Trigger value="three">Three</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one">Body 1</Tabs.Content>
				<Tabs.Content value="two">Body 2</Tabs.Content>
				<Tabs.Content value="three">Body 3</Tabs.Content>
			</Tabs.Root>
		));

		const tablist = getByRole("tablist");
		expect(tablist).toBeTruthy();
		expect(tablist).toHaveAttribute("aria-orientation", "horizontal");

		const tabs = within(tablist).getAllByRole("tab");
		expect(tabs.length).toBe(3);

		for (const tab of tabs) {
			expect(tab).toHaveAttribute("tabindex");
			expect(tab).toHaveAttribute("aria-selected");
			const isSelected = tab.getAttribute("aria-selected") === "true";

			if (isSelected) {
				expect(tab).toHaveAttribute("aria-controls");

				const tabpanel = document.getElementById(
					tab.getAttribute("aria-controls")!,
				);
				expect(tabpanel).toBeTruthy();
				expect(tabpanel).toHaveAttribute("aria-labelledby", tab.id);
				expect(tabpanel).toHaveAttribute("role", "tabpanel");
				expect(tabpanel).toHaveTextContent("Body 1");
			}
		}
	});

	it("allows user to change tab item select via left/right arrow keys with horizontal tabs", async () => {
		const { getByRole } = render(() => (
			<Tabs.Root>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
					<Tabs.Trigger value="three">Three</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one">Body 1</Tabs.Content>
				<Tabs.Content value="two">Body 2</Tabs.Content>
				<Tabs.Content value="three">Body 3</Tabs.Content>
			</Tabs.Root>
		));

		const tablist = getByRole("tablist");
		const tabs = within(tablist).getAllByRole("tab");
		const selectedItem = tabs[0];

		expect(tablist).toHaveAttribute("aria-orientation", "horizontal");

		expect(selectedItem).toHaveAttribute("aria-selected", "true");
		selectedItem.focus();

		fireEvent.keyDown(selectedItem, {
			key: "ArrowRight",
			code: 39,
			charCode: 39,
		});
		await Promise.resolve();

		const nextSelectedItem = tabs[1];
		expect(nextSelectedItem).toHaveAttribute("aria-selected", "true");

		fireEvent.keyDown(nextSelectedItem, {
			key: "ArrowLeft",
			code: 37,
			charCode: 37,
		});
		await Promise.resolve();

		expect(selectedItem).toHaveAttribute("aria-selected", "true");

		/** Doesn't change selection because its horizontal tabs. */
		fireEvent.keyDown(selectedItem, { key: "ArrowUp", code: 38, charCode: 38 });
		await Promise.resolve();

		expect(selectedItem).toHaveAttribute("aria-selected", "true");

		fireEvent.keyDown(selectedItem, {
			key: "ArrowDown",
			code: 40,
			charCode: 40,
		});
		await Promise.resolve();

		expect(selectedItem).toHaveAttribute("aria-selected", "true");
	});

	it("allows user to change tab item select via up/down arrow keys with vertical tabs", async () => {
		const { getByRole } = render(() => (
			<Tabs.Root orientation="vertical">
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
					<Tabs.Trigger value="three">Three</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one">Body 1</Tabs.Content>
				<Tabs.Content value="two">Body 2</Tabs.Content>
				<Tabs.Content value="three">Body 3</Tabs.Content>
			</Tabs.Root>
		));

		const tablist = getByRole("tablist");
		const tabs = within(tablist).getAllByRole("tab");
		const selectedItem = tabs[0];

		selectedItem.focus();

		expect(tablist).toHaveAttribute("aria-orientation", "vertical");

		/** Doesn't change selection because its vertical tabs. */
		expect(selectedItem).toHaveAttribute("aria-selected", "true");

		fireEvent.keyDown(selectedItem, {
			key: "ArrowRight",
			code: 39,
			charCode: 39,
		});
		await Promise.resolve();

		expect(selectedItem).toHaveAttribute("aria-selected", "true");

		fireEvent.keyDown(selectedItem, {
			key: "ArrowLeft",
			code: 37,
			charCode: 37,
		});
		await Promise.resolve();

		expect(selectedItem).toHaveAttribute("aria-selected", "true");

		const nextSelectedItem = tabs[1];

		fireEvent.keyDown(selectedItem, {
			key: "ArrowDown",
			code: 40,
			charCode: 40,
		});
		await Promise.resolve();

		expect(nextSelectedItem).toHaveAttribute("aria-selected", "true");

		fireEvent.keyDown(nextSelectedItem, {
			key: "ArrowUp",
			code: 38,
			charCode: 38,
		});
		await Promise.resolve();

		expect(selectedItem).toHaveAttribute("aria-selected", "true");
	});

	it("wraps focus from first to last/last to first item", async () => {
		const { getByRole } = render(() => (
			<Tabs.Root>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
					<Tabs.Trigger value="three">Three</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one">Body 1</Tabs.Content>
				<Tabs.Content value="two">Body 2</Tabs.Content>
				<Tabs.Content value="three">Body 3</Tabs.Content>
			</Tabs.Root>
		));

		const tablist = getByRole("tablist");
		const tabs = within(tablist).getAllByRole("tab");
		const firstItem = tabs[0];

		firstItem.focus();

		expect(tablist).toHaveAttribute("aria-orientation", "horizontal");

		expect(firstItem).toHaveAttribute("aria-selected", "true");

		fireEvent.keyDown(firstItem, { key: "ArrowLeft", code: 37, charCode: 37 });
		await Promise.resolve();

		const lastItem = tabs[tabs.length - 1];

		expect(lastItem).toHaveAttribute("aria-selected", "true");

		fireEvent.keyDown(lastItem, { key: "ArrowRight", code: 39, charCode: 39 });
		await Promise.resolve();

		expect(firstItem).toHaveAttribute("aria-selected", "true");
	});

	it("select last item via end key / select first item via home key", async () => {
		const { getByRole } = render(() => (
			<Tabs.Root>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
					<Tabs.Trigger value="three">Three</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one">Body 1</Tabs.Content>
				<Tabs.Content value="two">Body 2</Tabs.Content>
				<Tabs.Content value="three">Body 3</Tabs.Content>
			</Tabs.Root>
		));

		const tablist = getByRole("tablist");
		const tabs = within(tablist).getAllByRole("tab");
		const firstItem = tabs[0];

		firstItem.focus();

		expect(tablist).toHaveAttribute("aria-orientation", "horizontal");

		expect(firstItem).toHaveAttribute("aria-selected", "true");

		fireEvent.keyDown(firstItem, { key: "End", code: 35, charCode: 35 });
		await Promise.resolve();

		const lastItem = tabs[tabs.length - 1];

		expect(lastItem).toHaveAttribute("aria-selected", "true");

		fireEvent.keyDown(lastItem, { key: "Home", code: 36, charCode: 36 });
		await Promise.resolve();

		expect(firstItem).toHaveAttribute("aria-selected", "true");
	});

	it("does not select via left / right keys if 'activationMode' is manual, select on enter / spacebar", async () => {
		const { getByRole } = render(() => (
			<Tabs.Root
				activationMode="manual"
				defaultValue="one"
				onChange={onValueChangeSpy}
			>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
					<Tabs.Trigger value="three">Three</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one">Body 1</Tabs.Content>
				<Tabs.Content value="two">Body 2</Tabs.Content>
				<Tabs.Content value="three">Body 3</Tabs.Content>
			</Tabs.Root>
		));

		const tablist = getByRole("tablist");
		const tabs = within(tablist).getAllByRole("tab");
		const [firstItem, secondItem, thirdItem] = tabs;

		firstItem.focus();

		expect(firstItem).toHaveAttribute("aria-selected", "true");

		fireEvent.keyDown(firstItem, { key: "ArrowRight", code: 39, charCode: 39 });
		await Promise.resolve();

		expect(secondItem).toHaveAttribute("aria-selected", "false");
		expect(document.activeElement).toBe(secondItem);

		fireEvent.keyDown(secondItem, {
			key: "ArrowRight",
			code: 39,
			charCode: 39,
		});
		await Promise.resolve();

		expect(thirdItem).toHaveAttribute("aria-selected", "false");
		expect(document.activeElement).toBe(thirdItem);

		fireEvent.keyDown(thirdItem, { key: "Enter", code: 13, charCode: 13 });
		await Promise.resolve();

		expect(firstItem).toHaveAttribute("aria-selected", "false");
		expect(secondItem).toHaveAttribute("aria-selected", "false");
		expect(thirdItem).toHaveAttribute("aria-selected", "true");
		expect(onValueChangeSpy).toBeCalledTimes(1);
	});

	it("supports using click to change tab", async () => {
		const onValueChangeSpy = vi.fn();

		const { getByRole } = render(() => (
			<Tabs.Root defaultValue="one" onChange={onValueChangeSpy}>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
					<Tabs.Trigger value="three">Three</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one">Body 1</Tabs.Content>
				<Tabs.Content value="two">Body 2</Tabs.Content>
				<Tabs.Content value="three">Body 3</Tabs.Content>
			</Tabs.Root>
		));

		const tablist = getByRole("tablist");
		const tabs = within(tablist).getAllByRole("tab");
		const [firstItem, secondItem] = tabs;

		expect(firstItem).toHaveAttribute("aria-selected", "true");

		fireEvent(
			secondItem,
			createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		fireEvent(
			secondItem,
			createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		expect(secondItem).toHaveAttribute("aria-selected", "true");
		expect(secondItem).toHaveAttribute("aria-controls");

		const tabpanel = document.getElementById(
			secondItem.getAttribute("aria-controls")!,
		);

		expect(tabpanel).toBeTruthy();
		expect(tabpanel).toHaveAttribute("aria-labelledby", secondItem.id);
		expect(tabpanel).toHaveAttribute("role", "tabpanel");
		expect(tabpanel).toHaveTextContent("Body 2");
		expect(onValueChangeSpy).toBeCalledTimes(1);
	});

	it("links every panel to its trigger on the first render", async () => {
		const { getByRole, getAllByRole } = render(() => (
			<Tabs.Root defaultValue="one">
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two" id="custom-trigger">
						Two
					</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one" forceMount>
					Body 1
				</Tabs.Content>
				<Tabs.Content value="two" forceMount>
					Body 2
				</Tabs.Content>
			</Tabs.Root>
		));
		await Promise.resolve();

		const tabs = within(getByRole("tablist")).getAllByRole("tab");
		const tabpanels = getAllByRole("tabpanel", { hidden: true });

		expect(
			tabpanels.map((panel) => panel.getAttribute("aria-labelledby")),
		).toEqual(tabs.map((tab) => tab.id));
		expect(tabs[0]).toHaveAttribute("aria-controls", tabpanels[0].id);
	});

	it.skipIf(process.env.GITHUB_ACTIONS)(
		"should focus the selected tab when tabbing in for the first time",
		async () => {
			const { getByRole } = render(() => (
				<Tabs.Root defaultValue="two">
					<Tabs.List>
						<Tabs.Trigger value="one">One</Tabs.Trigger>
						<Tabs.Trigger value="two">Two</Tabs.Trigger>
						<Tabs.Trigger value="three">Three</Tabs.Trigger>
					</Tabs.List>
					<Tabs.Content value="one">Body 1</Tabs.Content>
					<Tabs.Content value="two">Body 2</Tabs.Content>
					<Tabs.Content value="three">Body 3</Tabs.Content>
				</Tabs.Root>
			));

			await user.tab();

			const tablist = getByRole("tablist");
			const tabs = within(tablist).getAllByRole("tab");

			expect(document.activeElement).toBe(tabs[1]);
		},
	);

	it.skipIf(process.env.GITHUB_ACTIONS)(
		"should not focus any tabs when isDisabled tabbing in for the first time",
		async () => {
			const { getByRole } = render(() => (
				<Tabs.Root defaultValue="two" disabled>
					<Tabs.List>
						<Tabs.Trigger value="one">One</Tabs.Trigger>
						<Tabs.Trigger value="two">Two</Tabs.Trigger>
						<Tabs.Trigger value="three">Three</Tabs.Trigger>
					</Tabs.List>
					<Tabs.Content value="one">Body 1</Tabs.Content>
					<Tabs.Content value="two">Body 2</Tabs.Content>
					<Tabs.Content value="three">Body 3</Tabs.Content>
				</Tabs.Root>
			));

			await user.tab();

			const tabpanel = getByRole("tabpanel");

			expect(document.activeElement).toBe(tabpanel);
		},
	);

	it.skipIf(process.env.GITHUB_ACTIONS)(
		"disabled tabs cannot be keyboard navigated to",
		async () => {
			const onValueChangeSpy = vi.fn();

			const { getByRole } = render(() => (
				<Tabs.Root defaultValue="one" onChange={onValueChangeSpy}>
					<Tabs.List>
						<Tabs.Trigger value="one">One</Tabs.Trigger>
						<Tabs.Trigger value="two" disabled>
							Two
						</Tabs.Trigger>
						<Tabs.Trigger value="three">Three</Tabs.Trigger>
					</Tabs.List>
					<Tabs.Content value="one">Body 1</Tabs.Content>
					<Tabs.Content value="two">Body 2</Tabs.Content>
					<Tabs.Content value="three">Body 3</Tabs.Content>
				</Tabs.Root>
			));

			await user.tab();

			const tablist = getByRole("tablist");
			const tabs = within(tablist).getAllByRole("tab");

			expect(document.activeElement).toBe(tabs[0]);

			fireEvent.keyDown(tabs[1], { key: "ArrowRight" });
			await Promise.resolve();

			fireEvent.keyUp(tabs[1], { key: "ArrowRight" });
			await Promise.resolve();

			expect(onValueChangeSpy).toBeCalledWith("three");
		},
	);

	it.skipIf(process.env.GITHUB_ACTIONS)(
		"disabled tabs cannot be pressed",
		async () => {
			const onValueChangeSpy = vi.fn();

			const { getByRole } = render(() => (
				<Tabs.Root defaultValue="one" onChange={onValueChangeSpy}>
					<Tabs.List>
						<Tabs.Trigger value="one">One</Tabs.Trigger>
						<Tabs.Trigger value="two" disabled>
							Two
						</Tabs.Trigger>
						<Tabs.Trigger value="three">Three</Tabs.Trigger>
					</Tabs.List>
					<Tabs.Content value="one">Body 1</Tabs.Content>
					<Tabs.Content value="two">Body 2</Tabs.Content>
					<Tabs.Content value="three">Body 3</Tabs.Content>
				</Tabs.Root>
			));

			await user.tab();

			const tablist = getByRole("tablist");
			const tabs = within(tablist).getAllByRole("tab");

			expect(document.activeElement).toBe(tabs[0]);

			await user.click(tabs[1]);

			expect(onValueChangeSpy).not.toBeCalled();
		},
	);

	it.skipIf(process.env.GITHUB_ACTIONS)(
		"selects first tab if all tabs are disabled",
		async () => {
			const { getByRole } = render(() => (
				<Tabs.Root onChange={onValueChangeSpy}>
					<Tabs.List>
						<Tabs.Trigger value="one" disabled>
							One
						</Tabs.Trigger>
						<Tabs.Trigger value="two" disabled>
							Two
						</Tabs.Trigger>
						<Tabs.Trigger value="three" disabled>
							Three
						</Tabs.Trigger>
					</Tabs.List>
					<Tabs.Content value="one">Body 1</Tabs.Content>
					<Tabs.Content value="two">Body 2</Tabs.Content>
					<Tabs.Content value="three">Body 3</Tabs.Content>
				</Tabs.Root>
			));

			await user.tab();

			const tablist = getByRole("tablist");
			const tabs = within(tablist).getAllByRole("tab");
			const tabpanel = getByRole("tabpanel");

			expect(tabs[0]).toHaveAttribute("aria-selected", "true");
			expect(onValueChangeSpy).toBeCalledWith("one");
			expect(document.activeElement).toBe(tabpanel);
		},
	);

	it("tabpanel should have tabIndex=0 only when there are no focusable elements", async () => {
		// TODO test create-presence
		const { getByRole, getAllByRole } = render(() => (
			<Tabs.Root>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one">
					<input />
				</Tabs.Content>
				<Tabs.Content value="two">
					<input disabled />
				</Tabs.Content>
			</Tabs.Root>
		));

		const tabs = getAllByRole("tab");
		const [firstItem, secondItem] = tabs;

		let tabpanel = getByRole("tabpanel");
		expect(tabpanel).not.toHaveAttribute("tabindex");

		fireEvent(
			secondItem,
			createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		fireEvent(
			secondItem,
			createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		vi.runAllTimers();
		await Promise.resolve();

		tabpanel = getByRole("tabpanel");
		expect(tabpanel).toHaveAttribute("tabindex", "0");

		fireEvent(
			firstItem,
			createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		fireEvent(
			firstItem,
			createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		vi.runAllTimers();
		await Promise.resolve();

		tabpanel = getByRole("tabpanel");
		expect(tabpanel).not.toHaveAttribute("tabindex");
	});

	it("fires onValueChange when clicking on the current tab", async () => {
		const { getByRole } = render(() => (
			<Tabs.Root defaultValue="one" onChange={onValueChangeSpy}>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
					<Tabs.Trigger value="three">Three</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one">Body 1</Tabs.Content>
				<Tabs.Content value="two">Body 2</Tabs.Content>
				<Tabs.Content value="three">Body 3</Tabs.Content>
			</Tabs.Root>
		));

		const tablist = getByRole("tablist");
		const tabs = within(tablist).getAllByRole("tab");
		const firstItem = tabs[0];

		expect(firstItem).toHaveAttribute("aria-selected", "true");

		fireEvent(
			firstItem,
			createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
		);
		await Promise.resolve();

		expect(onValueChangeSpy).toBeCalledTimes(1);
		expect(onValueChangeSpy).toHaveBeenCalledWith("one");
	});

	it("does not scroll the page to the selected tab when mounting", () => {
		const scrollIntoViewSpy = vi.spyOn(
			window.HTMLElement.prototype,
			"scrollIntoView",
		);

		render(() => (
			<Tabs.Root defaultValue="two">
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one">Body 1</Tabs.Content>
				<Tabs.Content value="two">Body 2</Tabs.Content>
			</Tabs.Root>
		));
		flush();

		expect(scrollIntoViewSpy).not.toHaveBeenCalled();
	});
	describe("arrow key direction (#754)", () => {
		afterEach(() => {
			document.documentElement.removeAttribute("dir");
		});

		const TestTabs = () => (
			<Tabs.Root defaultValue="b">
				<Tabs.List>
					<Tabs.Trigger value="a">A</Tabs.Trigger>
					<Tabs.Trigger value="b">B</Tabs.Trigger>
					<Tabs.Trigger value="c">C</Tabs.Trigger>
				</Tabs.List>
			</Tabs.Root>
		);

		const pressFromB = async (
			tabs: HTMLElement[],
			key: "ArrowLeft" | "ArrowRight",
		) => {
			tabs[1].focus();
			fireEvent.keyDown(tabs[1], { key });
			await Promise.resolve();
			return document.activeElement?.textContent;
		};

		it("follows dir=rtl on the document when the locale is LTR", async () => {
			document.documentElement.setAttribute("dir", "rtl");

			const { getAllByRole } = render(() => <TestTabs />);
			const tabs = getAllByRole("tab");

			expect(await pressFromB(tabs, "ArrowRight")).toBe("A");
			expect(await pressFromB(tabs, "ArrowLeft")).toBe("C");
		});

		it("follows dir=rtl on an ancestor of the tab list", async () => {
			const { getAllByRole } = render(() => (
				<div dir="rtl">
					<TestTabs />
				</div>
			));

			expect(await pressFromB(getAllByRole("tab"), "ArrowRight")).toBe("A");
		});

		it("lets dir=ltr win over an RTL locale", async () => {
			const { getAllByRole } = render(() => (
				<I18nProvider locale="ar">
					<div dir="ltr">
						<TestTabs />
					</div>
				</I18nProvider>
			));

			expect(await pressFromB(getAllByRole("tab"), "ArrowRight")).toBe("C");
		});

		it("falls back to the locale direction without a dir attribute", async () => {
			const { getAllByRole } = render(() => (
				<I18nProvider locale="ar">
					<TestTabs />
				</I18nProvider>
			));

			expect(await pressFromB(getAllByRole("tab"), "ArrowRight")).toBe("A");
		});

		it("falls back to the locale direction for dir=auto", async () => {
			const { getAllByRole } = render(() => (
				<div dir="auto">
					<TestTabs />
				</div>
			));

			expect(await pressFromB(getAllByRole("tab"), "ArrowRight")).toBe("C");
		});
	});
});

describe("Tabs content tabIndex updates", () => {
	// jsdom renders nothing and has no `checkVisibility`: a panel counts as rendered while selected.
	beforeEach(() => {
		vi.useFakeTimers();
		Object.defineProperty(HTMLElement.prototype, "checkVisibility", {
			configurable: true,
			value(this: HTMLElement) {
				return (
					this.getAttribute("role") !== "tabpanel" ||
					this.hasAttribute("data-selected")
				);
			},
		});
	});

	afterEach(() => {
		Reflect.deleteProperty(HTMLElement.prototype, "checkVisibility");
		vi.clearAllTimers();
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	const walksOf = (spy: { mock: { calls: unknown[][] } }, panel: HTMLElement) =>
		spy.mock.calls.filter(([root]) => root === panel).length;

	it("walks the panel once for a burst of content mutations", async () => {
		const [lines, setLines] = createSignal<string[]>([]);
		const [hasButton, setHasButton] = createSignal(false);

		const { getByTestId } = render(() => (
			<Tabs.Root defaultValue="one">
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one" data-testid="panel">
					<For each={lines()}>{(line) => <p>{line}</p>}</For>
					<Show when={hasButton()}>
						<button type="button">Stop</button>
					</Show>
				</Tabs.Content>
			</Tabs.Root>
		));

		const panel = getByTestId("panel");
		expect(panel).toHaveAttribute("tabindex", "0");

		const walker = vi.spyOn(document, "createTreeWalker");

		for (let i = 0; i < 20; i++) {
			setLines((prev) => [...prev, `line ${i}`]);
			flush();
			// Deliver each mutation record on its own.
			await Promise.resolve();
		}
		setHasButton(true);
		flush();
		await Promise.resolve();

		expect(walksOf(walker, panel)).toBe(0);

		vi.advanceTimersByTime(100);
		flush();

		expect(walksOf(walker, panel)).toBe(1);
		expect(panel).not.toHaveAttribute("tabindex");
	});

	it("does not walk a forceMount panel that is not rendered", async () => {
		const [value, setValue] = createSignal("one");
		const [lines, setLines] = createSignal<string[]>([]);

		const { getByTestId } = render(() => (
			<Tabs.Root value={value()}>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one">Body 1</Tabs.Content>
				<Tabs.Content value="two" forceMount data-testid="panel">
					<For each={lines()}>{(line) => <p>{line}</p>}</For>
					<button type="button">Open</button>
				</Tabs.Content>
			</Tabs.Root>
		));

		const panel = getByTestId("panel");
		const walker = vi.spyOn(document, "createTreeWalker");

		setLines(["line"]);
		flush();
		await Promise.resolve();
		vi.advanceTimersByTime(100);
		flush();

		// Nothing in it is visible, as the walk would find: the panel is its own tab stop.
		expect(walksOf(walker, panel)).toBe(0);
		expect(panel).toHaveAttribute("tabindex", "0");

		setValue("two");
		flush();

		expect(walksOf(walker, panel)).toBe(1);
		expect(panel).not.toHaveAttribute("tabindex");

		setValue("one");
		flush();

		expect(walksOf(walker, panel)).toBe(1);
		expect(panel).toHaveAttribute("tabindex", "0");
	});
});

describe("Tabs exit animation", () => {
	const animations = installAnimationsMock();

	const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

	it("should keep the content mounted until its exit animation finishes", async () => {
		const [value, setValue] = createSignal("one");

		const { getByTestId, queryByTestId } = render(() => (
			<Tabs.Root value={value()}>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one" data-testid="content">
					One
				</Tabs.Content>
				<Tabs.Content value="two">Two</Tabs.Content>
			</Tabs.Root>
		));

		const finish = animations.animate(getByTestId("content"));

		setValue("two");
		await wait();

		expect(queryByTestId("content")).toBeInTheDocument();

		finish();
		await wait();

		expect(queryByTestId("content")).not.toBeInTheDocument();
	});
});

describe("Tabs reactivity diagnostics", () => {
	it("tracks the selected tab without relaying it through an effect", () => {
		let selectedTab!: () => HTMLElement | undefined;

		const SelectedTabProbe = () => {
			selectedTab = Tabs.useTabsContext().selectedTab;
			return null;
		};

		// Enabled before mount, so the selection change is not the first write
		// the engine sees.
		const diagnostics = captureReactivityDiagnostics();

		try {
			const { getByRole } = render(() => (
				<Tabs.Root defaultValue="one">
					<Tabs.List>
						<Tabs.Trigger value="one">One</Tabs.Trigger>
						<Tabs.Trigger value="two">Two</Tabs.Trigger>
					</Tabs.List>
					<SelectedTabProbe />
					<Tabs.Content value="one">Body 1</Tabs.Content>
					<Tabs.Content value="two">Body 2</Tabs.Content>
				</Tabs.Root>
			));
			flush();

			const tabs = within(getByRole("tablist")).getAllByRole("tab");
			expect(selectedTab()).toBe(tabs[0]);

			// Mount logs nothing either (#812).
			expect(diagnostics.messages()).toEqual([]);

			tabs[0].focus();
			flush();
			fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
			flush();

			expect(tabs[1]).toHaveAttribute("aria-selected", "true");
			expect(selectedTab()).toBe(tabs[1]);
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it("only reruns the triggers whose highlight changes on a focus move", () => {
		const values = ["one", "two", "three", "four", "five", "six"];

		const { getByRole } = render(() => (
			<Tabs.Root activationMode="manual" defaultValue="one">
				<Tabs.List>
					{values.map((value) => (
						<Tabs.Trigger value={value}>{value}</Tabs.Trigger>
					))}
				</Tabs.List>
			</Tabs.Root>
		));
		flush();

		const tabs = within(getByRole("tablist")).getAllByRole("tab");

		tabs[0].focus();
		flush();

		expect(document.activeElement).toBe(tabs[0]);

		// The effect applying each trigger's props to its button.
		const reruns = captureReruns({ nodeName: /\.spread$/ });

		try {
			// Wrap around the whole list twice.
			for (let step = 1; step <= tabs.length * 2; step++) {
				reruns.clear();

				fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
				flush();

				const highlighted = tabs[step % tabs.length];

				expect(document.activeElement).toBe(highlighted);

				for (const tab of tabs) {
					expect(tab.getAttribute("data-highlighted")).toBe(
						tab === highlighted ? "" : null,
					);
				}

				// Only the trigger losing and the trigger gaining the highlight.
				expect(reruns.nodes()).toHaveLength(2);
			}
		} finally {
			reruns.stop();
		}
	});

	it("mounts with a default value without relaying the focused key (#812)", () => {
		const diagnostics = captureReactivityDiagnostics();

		try {
			const { getByRole } = render(() => (
				<Tabs.Root defaultValue="two">
					<Tabs.List>
						<Tabs.Trigger value="one">One</Tabs.Trigger>
						<Tabs.Trigger value="two">Two</Tabs.Trigger>
						<Tabs.Trigger value="three">Three</Tabs.Trigger>
					</Tabs.List>
					<Tabs.Content value="one">Body 1</Tabs.Content>
					<Tabs.Content value="two">Body 2</Tabs.Content>
					<Tabs.Content value="three">Body 3</Tabs.Content>
				</Tabs.Root>
			));
			flush();

			const tabs = within(getByRole("tablist")).getAllByRole("tab");
			expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual([
				"false",
				"true",
				"false",
			]);
			expect(tabs.map((tab) => tab.getAttribute("tabindex"))).toEqual([
				"-1",
				"0",
				"-1",
			]);
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it("moves the focused key with a controlled value changed while unfocused, without relaying it (#812)", () => {
		const [value, setValue] = createSignal("one");

		const { getByRole } = render(() => (
			<Tabs.Root value={value()} onChange={setValue}>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="one">Body 1</Tabs.Content>
				<Tabs.Content value="two">Body 2</Tabs.Content>
			</Tabs.Root>
		));
		flush();

		const tabs = within(getByRole("tablist")).getAllByRole("tab");
		expect(tabs.map((tab) => tab.getAttribute("tabindex"))).toEqual([
			"0",
			"-1",
		]);

		// Enabled after mount: the engine reports a tear once per pair of
		// nodes, so a capture opened before mount would hide this one behind
		// the mount report.
		const diagnostics = captureReactivityDiagnostics();

		try {
			setValue("two");
			flush();

			expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual([
				"false",
				"true",
			]);
			expect(tabs.map((tab) => tab.getAttribute("tabindex"))).toEqual([
				"-1",
				"0",
			]);
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it("keeps the focused key while the tablist has focus and the value changes", () => {
		const [value, setValue] = createSignal("one");

		const { getByRole } = render(() => (
			<Tabs.Root value={value()} onChange={setValue}>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
				</Tabs.List>
			</Tabs.Root>
		));
		flush();

		const tabs = within(getByRole("tablist")).getAllByRole("tab");
		tabs[0].focus();
		flush();

		setValue("two");
		flush();

		expect(tabs[1]).toHaveAttribute("aria-selected", "true");
		expect(tabs.map((tab) => tab.getAttribute("tabindex"))).toEqual([
			"0",
			"-1",
		]);
	});

	it("selects the first enabled tab with no value and reports it once", () => {
		const onChange = vi.fn();

		const { getByRole } = render(() => (
			<Tabs.Root onChange={onChange}>
				<Tabs.List>
					<Tabs.Trigger value="one" disabled>
						One
					</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
					<Tabs.Trigger value="three">Three</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="two">Body 2</Tabs.Content>
			</Tabs.Root>
		));
		flush();

		const tabs = within(getByRole("tablist")).getAllByRole("tab");
		expect(tabs[1]).toHaveAttribute("aria-selected", "true");
		expect(tabs[1]).toHaveAttribute("tabindex", "0");
		expect(tabs[2]).toHaveAttribute("tabindex", "-1");
		expect(getByRole("tabpanel")).toHaveTextContent("Body 2");
		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith("two");
	});

	it("keeps the auto-selected tab when a tab is added before it", () => {
		const [values, setValues] = createSignal(["two", "three"]);

		const { getByRole } = render(() => (
			<Tabs.Root>
				<Tabs.List>
					<For each={values()}>
						{(value) => <Tabs.Trigger value={value}>{value}</Tabs.Trigger>}
					</For>
				</Tabs.List>
			</Tabs.Root>
		));
		flush();

		expect(getByRole("tab", { name: "two" })).toHaveAttribute(
			"aria-selected",
			"true",
		);

		setValues(["one", "two", "three"]);
		flush();

		expect(getByRole("tab", { name: "one" })).toHaveAttribute(
			"aria-selected",
			"false",
		);
		expect(getByRole("tab", { name: "two" })).toHaveAttribute(
			"aria-selected",
			"true",
		);
	});

	it("selects the first enabled tab when the selected tab is removed", () => {
		const onChange = vi.fn();
		const [values, setValues] = createSignal(["one", "two", "three"]);
		const diagnostics = captureReactivityDiagnostics();
		onTestFinished(() => diagnostics.stop());

		const { getByRole } = render(() => (
			<Tabs.Root defaultValue="three" onChange={onChange}>
				<Tabs.List>
					<For each={values()}>
						{(value) => <Tabs.Trigger value={value}>{value}</Tabs.Trigger>}
					</For>
				</Tabs.List>
			</Tabs.Root>
		));
		flush();

		expect(getByRole("tab", { name: "three" })).toHaveAttribute(
			"aria-selected",
			"true",
		);
		expect(onChange).not.toHaveBeenCalled();

		setValues(["one", "two"]);
		flush();

		expect(getByRole("tab", { name: "one" })).toHaveAttribute(
			"aria-selected",
			"true",
		);
		expect(getByRole("tab", { name: "one" })).toHaveAttribute("tabindex", "0");
		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith("one");

		// The removed tab coming back does not take the selection back.
		setValues(["one", "two", "three"]);
		flush();

		expect(getByRole("tab", { name: "one" })).toHaveAttribute(
			"aria-selected",
			"true",
		);
		expect(getByRole("tab", { name: "three" })).toHaveAttribute(
			"aria-selected",
			"false",
		);
		expect(onChange).toHaveBeenCalledTimes(1);
		expect(diagnostics.messages()).toEqual([]);
	});

	it("mounts with no value without writing its own selection source", () => {
		const onChange = vi.fn();
		const diagnostics = captureReactivityDiagnostics();

		try {
			const { getByRole } = render(() => (
				<Tabs.Root onChange={onChange}>
					<Tabs.List>
						<Tabs.Trigger value="one" disabled>
							One
						</Tabs.Trigger>
						<Tabs.Trigger value="two">Two</Tabs.Trigger>
					</Tabs.List>
					<Tabs.Content value="one">Body 1</Tabs.Content>
					<Tabs.Content value="two">Body 2</Tabs.Content>
				</Tabs.Root>
			));
			flush();

			const tabs = within(getByRole("tablist")).getAllByRole("tab");
			expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual([
				"false",
				"true",
			]);
			expect(tabs[1]).toHaveAttribute("tabindex", "0");
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it("selects a re-added tab that was the held default value when it is clicked", () => {
		const onChange = vi.fn();
		const [values, setValues] = createSignal(["one", "two", "three"]);

		const { getByRole } = render(() => (
			<Tabs.Root defaultValue="three" onChange={onChange}>
				<Tabs.List>
					<For each={values()}>
						{(value) => <Tabs.Trigger value={value}>{value}</Tabs.Trigger>}
					</For>
				</Tabs.List>
			</Tabs.Root>
		));
		flush();

		setValues(["one", "two"]);
		flush();
		setValues(["one", "two", "three"]);
		flush();

		const three = getByRole("tab", { name: "three" });
		fireEvent.pointerDown(three, { pointerType: "mouse" });
		fireEvent.pointerUp(three, { pointerType: "mouse" });
		fireEvent.click(three);
		flush();

		expect(three).toHaveAttribute("aria-selected", "true");
		expect(getByRole("tab", { name: "one" })).toHaveAttribute(
			"aria-selected",
			"false",
		);
		expect(onChange.mock.calls).toEqual([["one"], ["three"]]);
	});

	it("keeps the fallback when a tab matching the unknown default value loads after mount, until it is clicked", () => {
		const onChange = vi.fn();
		const [values, setValues] = createSignal(["one", "two"]);

		const { getByRole } = render(() => (
			<Tabs.Root defaultValue="three" onChange={onChange}>
				<Tabs.List>
					<For each={values()}>
						{(value) => <Tabs.Trigger value={value}>{value}</Tabs.Trigger>}
					</For>
				</Tabs.List>
			</Tabs.Root>
		));
		flush();

		expect(getByRole("tab", { name: "one" })).toHaveAttribute(
			"aria-selected",
			"true",
		);

		setValues(["one", "two", "three"]);
		flush();

		const three = getByRole("tab", { name: "three" });
		fireEvent.pointerDown(three, { pointerType: "mouse" });
		fireEvent.pointerUp(three, { pointerType: "mouse" });
		fireEvent.click(three);
		flush();

		expect(three).toHaveAttribute("aria-selected", "true");
		expect(onChange.mock.calls).toEqual([["one"], ["three"]]);
	});

	it("reports the fallback when a controlled value changes to an unknown key", () => {
		const [value, setValue] = createSignal("one");
		const onChange = vi.fn((key: string) => setValue(key));
		const diagnostics = captureReactivityDiagnostics();
		onTestFinished(() => diagnostics.stop());

		const { getByRole } = render(() => (
			<Tabs.Root value={value()} onChange={onChange}>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
				</Tabs.List>
			</Tabs.Root>
		));
		flush();

		setValue("bogus");
		flush();

		expect(onChange.mock.calls).toEqual([["one"]]);
		expect(value()).toBe("one");
		expect(getByRole("tab", { name: "One" })).toHaveAttribute(
			"aria-selected",
			"true",
		);

		// Known remaining: the parent writes the reported fallback into
		// `value`, which the tabs read, so the nodes that already ran for
		// "bogus" run again (two EFFECT_RELAY_TEARs). Reporting the fallback
		// can only happen in an effect, and a controlled value that matches no
		// tab shows no tab selected until the parent takes the fallback, as
		// before. Nothing else is logged, and the write-back does not re-run
		// the reporting effect.
		const { writeBack, other } = splitWriteBackTears(diagnostics.messages());
		expect(other).toEqual([]);
		expect(writeBack).toHaveLength(2);
	});

	it("reports the first enabled tab to a controlled parent whose value starts undefined", () => {
		const [value, setValue] = createSignal<string | undefined>(undefined);
		const onChange = vi.fn((key: string) => setValue(key));
		const diagnostics = captureReactivityDiagnostics();
		onTestFinished(() => diagnostics.stop());

		const { getByRole } = render(() => (
			<Tabs.Root value={value()} onChange={onChange}>
				<Tabs.List>
					<Tabs.Trigger value="one">One</Tabs.Trigger>
					<Tabs.Trigger value="two">Two</Tabs.Trigger>
				</Tabs.List>
			</Tabs.Root>
		));
		flush();

		// Known remaining: `value` starts undefined, so the tabs are
		// uncontrolled until the parent writes the reported first tab back.
		// The memo that resolved the selection when the tabs registered runs
		// again for that write (one EFFECT_RELAY_TEAR), though its output
		// does not change. Nothing else is logged, and the write-back does not
		// re-run the reporting effect.
		const { writeBack, other } = splitWriteBackTears(diagnostics.messages());
		expect(other).toEqual([]);
		expect(writeBack).toHaveLength(1);
		expect(onChange.mock.calls).toEqual([["one"]]);
		expect(value()).toBe("one");
		expect(getByRole("tab", { name: "One" })).toHaveAttribute(
			"aria-selected",
			"true",
		);
		expect(getByRole("tab", { name: "One" })).toHaveAttribute("tabindex", "0");
	});

	it("shows no tab selected for an unknown controlled value the parent keeps", () => {
		const onChange = vi.fn();
		const [values, setValues] = createSignal(["one", "two"]);
		const diagnostics = captureReactivityDiagnostics();
		onTestFinished(() => diagnostics.stop());

		const { getAllByRole, getByRole } = render(() => (
			<Tabs.Root value="bogus" onChange={onChange}>
				<Tabs.List>
					<For each={values()}>
						{(value) => <Tabs.Trigger value={value}>{value}</Tabs.Trigger>}
					</For>
				</Tabs.List>
			</Tabs.Root>
		));
		flush();

		// As before this branch: the fallback is reported and focusable, but
		// the parent kept its value, so no tab is selected.
		expect(tabState(getAllByRole)).toBe("one:false:0 two:false:-1");
		expect(onChange.mock.calls).toEqual([["one"]]);

		setValues(["zero", "one", "two"]);
		flush();

		expect(tabState(getAllByRole)).toBe(
			"zero:false:0 one:false:-1 two:false:-1",
		);
		expect(onChange.mock.calls).toEqual([["one"], ["zero"]]);

		const two = getByRole("tab", { name: "two" });
		fireEvent.pointerDown(two, { pointerType: "mouse" });
		fireEvent.pointerUp(two, { pointerType: "mouse" });
		fireEvent.click(two);
		flush();

		// The parent did not accept "two" either.
		expect(
			getAllByRole("tab").map((tab) => tab.getAttribute("aria-selected")),
		).toEqual(["false", "false", "false"]);
		expect(onChange.mock.calls).toEqual([["one"], ["zero"], ["two"]]);
		expect(diagnostics.messages()).toEqual([]);
	});
});

describe("Tabs controlled value and empty collection", () => {
	it("selects the controlled value again when its tab comes back", () => {
		const onChange = vi.fn();
		const [values, setValues] = createSignal(["one", "two", "three"]);

		const { getAllByRole } = render(() => (
			<Tabs.Root value="three" onChange={onChange}>
				<Tabs.List>
					<For each={values()}>
						{(value) => <Tabs.Trigger value={value}>{value}</Tabs.Trigger>}
					</For>
				</Tabs.List>
			</Tabs.Root>
		));
		flush();

		setValues(["one", "two"]);
		flush();
		expect(onChange.mock.calls).toEqual([["one"]]);

		setValues(["one", "two", "three"]);
		flush();

		expect(tabState(getAllByRole)).toBe(
			"one:false:-1 two:false:-1 three:true:0",
		);
		expect(onChange.mock.calls).toEqual([["one"]]);
	});

	it("selects the controlled value when its tab loads after mount", () => {
		const onChange = vi.fn();
		const [values, setValues] = createSignal(["one"]);

		const { getAllByRole } = render(() => (
			<Tabs.Root value="two" onChange={onChange}>
				<Tabs.List>
					<For each={values()}>
						{(value) => <Tabs.Trigger value={value}>{value}</Tabs.Trigger>}
					</For>
				</Tabs.List>
			</Tabs.Root>
		));
		flush();

		setValues(["one", "two"]);
		flush();

		expect(tabState(getAllByRole)).toBe("one:false:-1 two:true:0");
		expect(onChange.mock.calls).toEqual([["one"]]);
	});

	it("shows the panel for the default value without triggers", () => {
		const { container } = render(() => (
			<Tabs.Root defaultValue="two">
				<Tabs.Content value="one">B1</Tabs.Content>
				<Tabs.Content value="two">B2</Tabs.Content>
			</Tabs.Root>
		));
		flush();

		expect(container).toHaveTextContent("B2");
		expect(container).not.toHaveTextContent("B1");
	});

	it("shows the panel for a controlled value without triggers", () => {
		const [value, setValue] = createSignal("two");

		const { container } = render(() => (
			<Tabs.Root value={value()} onChange={setValue}>
				<Tabs.Content value="one">B1</Tabs.Content>
				<Tabs.Content value="two">B2</Tabs.Content>
			</Tabs.Root>
		));
		flush();
		expect(container).toHaveTextContent("B2");

		setValue("one");
		flush();
		expect(container).toHaveTextContent("B1");
	});
});

/**
 * Splits the relay tears caused by a controlling parent writing a reported
 * value back into its `value` signal from the other diagnostics.
 */
function splitWriteBackTears(messages: string[]) {
	const isWriteBack = (message: string) =>
		message.startsWith("[EFFECT_RELAY_TEAR]") &&
		message.includes('relayed it by writing "value"');
	return {
		writeBack: messages.filter(isWriteBack),
		other: messages.filter((message) => !isWriteBack(message)),
	};
}

function tabState(getAllByRole: (role: string) => HTMLElement[]) {
	return getAllByRole("tab")
		.map(
			(tab) =>
				`${tab.textContent}:${tab.getAttribute("aria-selected")}:${tab.getAttribute("tabindex")}`,
		)
		.join(" ");
}
