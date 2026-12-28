import { fireEvent, render, screen, waitFor } from "@solidjs/testing-library";
import { createSignal, For, flush, Show } from "solid-js";
import { vi } from "vitest";

import * as Command from "./index.tsx";

const FRUITS = ["Apple", "Banana", "Blueberry", "Cherry"];

function visibleValues() {
	return screen
		.queryAllByRole("option")
		.map((option) => option.getAttribute("data-value"));
}

function selectedValue() {
	return (
		screen
			.queryAllByRole("option")
			.find((option) => option.getAttribute("aria-selected") === "true")
			?.getAttribute("data-value") ?? null
	);
}

function type(input: HTMLElement, value: string) {
	fireEvent.input(input, { target: { value } });
	flush();
}

function press(target: HTMLElement, key: string, init: KeyboardEventInit = {}) {
	fireEvent.keyDown(target, { key, ...init });
	fireEvent.keyUp(target, { key, ...init });
	flush();
}

function Basic(props: {
	loop?: boolean;
	vimBindings?: boolean;
	shouldFilter?: boolean;
	filter?: Command.CommandFilter;
	onSelect?: (value: string) => void;
	value?: string;
	onValueChange?: (value: string) => void;
	search?: string;
	onSearchChange?: (search: string) => void;
	disabled?: string;
}) {
	return (
		<Command.Root
			label="Fruits"
			loop={props.loop}
			vimBindings={props.vimBindings}
			shouldFilter={props.shouldFilter}
			filter={props.filter}
			value={props.value}
			onValueChange={props.onValueChange}
			search={props.search}
			onSearchChange={props.onSearchChange}
		>
			<Command.Input data-testid="input" />
			<Command.List data-testid="list">
				<Command.Empty data-testid="empty">No results.</Command.Empty>
				<For each={FRUITS}>
					{(fruit) => (
						<Command.Item
							value={fruit}
							disabled={props.disabled === fruit}
							onSelect={props.onSelect}
						>
							{fruit}
						</Command.Item>
					)}
				</For>
			</Command.List>
		</Command.Root>
	);
}

describe("Command", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	describe("aria", () => {
		it("wires the input to the listbox as a combobox", () => {
			render(() => <Basic />);
			flush();

			const input = screen.getByRole("combobox");
			const list = screen.getByRole("listbox");

			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-autocomplete", "list");
			expect(input).toHaveAttribute("aria-controls", list.id);
			expect(list).toHaveAttribute("aria-label", "Suggestions");
			expect(screen.getByText("Fruits").tagName).toBe("LABEL");
			expect(input).toHaveAttribute(
				"aria-labelledby",
				screen.getByText("Fruits").id,
			);
		});

		it("points aria-activedescendant at the highlighted item", () => {
			render(() => <Basic />);
			flush();

			const input = screen.getByRole("combobox");
			const apple = screen.getByRole("option", { name: "Apple" });

			expect(apple).toHaveAttribute("aria-selected", "true");
			expect(input).toHaveAttribute("aria-activedescendant", apple.id);

			press(input, "ArrowDown");

			const banana = screen.getByRole("option", { name: "Banana" });
			expect(input).toHaveAttribute("aria-activedescendant", banana.id);
		});

		it("uses the list id provided by the consumer", () => {
			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List id="my-list">
						<Command.Item>One</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			expect(screen.getByRole("combobox")).toHaveAttribute(
				"aria-controls",
				"my-list",
			);
		});
	});

	describe("filtering", () => {
		it("renders every item while the search is empty", () => {
			render(() => <Basic />);
			flush();

			expect(visibleValues()).toEqual(FRUITS);
		});

		it("hides items that do not match the search", () => {
			render(() => <Basic />);
			flush();

			type(screen.getByRole("combobox"), "b");

			expect(visibleValues()).toEqual(["Banana", "Blueberry"]);
		});

		it("is case and diacritic insensitive by default", () => {
			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Item>Crème brûlée</Command.Item>
						<Command.Item>Tiramisu</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			type(screen.getByRole("combobox"), "CREME");

			expect(visibleValues()).toEqual(["Crème brûlée"]);
		});

		it("infers the value from the text content when none is given", () => {
			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Item>
							<span>Settings</span>
						</Command.Item>
						<Command.Item>Profile</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			expect(visibleValues()).toEqual(["Settings", "Profile"]);

			type(screen.getByRole("combobox"), "prof");

			expect(visibleValues()).toEqual(["Profile"]);
		});

		it("matches item keywords", () => {
			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Item value="Settings" keywords={["preferences"]}>
							Settings
						</Command.Item>
						<Command.Item value="Profile">Profile</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			type(screen.getByRole("combobox"), "pref");

			expect(visibleValues()).toEqual(["Settings"]);
		});

		it("sorts matching items by score", () => {
			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Item>Undo paste</Command.Item>
						<Command.Item>Paste</Command.Item>
						<Command.Item>Copy and paste here</Command.Item>
						<Command.Item>Pasted text</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			type(screen.getByRole("combobox"), "paste");

			// exact > prefix > word start (two items, kept in source order)
			expect(visibleValues()).toEqual([
				"Paste",
				"Pasted text",
				"Undo paste",
				"Copy and paste here",
			]);

			type(screen.getByRole("combobox"), "");

			// clearing the search restores the source order
			expect(visibleValues()).toEqual([
				"Undo paste",
				"Paste",
				"Copy and paste here",
				"Pasted text",
			]);
		});

		it("uses a custom filter and hides items scored 0", () => {
			const filter = vi.fn((value: string, search: string) =>
				value.endsWith(search) ? 1 : 0,
			);

			render(() => <Basic filter={filter} />);
			flush();

			type(screen.getByRole("combobox"), "rry");

			expect(visibleValues()).toEqual(["Blueberry", "Cherry"]);
			expect(filter).toHaveBeenCalledWith("Cherry", "rry", []);
		});

		it("does not filter or sort when shouldFilter is false", () => {
			render(() => <Basic shouldFilter={false} />);
			flush();

			type(screen.getByRole("combobox"), "zzz");

			expect(visibleValues()).toEqual(FRUITS);
			expect(screen.queryByTestId("empty")).not.toBeInTheDocument();
		});

		it("keeps forceMount items rendered while searching", () => {
			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Item>Apple</Command.Item>
						<Command.Item forceMount>Help</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			type(screen.getByRole("combobox"), "app");

			expect(visibleValues()).toEqual(["Apple", "Help"]);
		});

		it("supports a controlled search", () => {
			const onSearchChange = vi.fn();
			const [search, setSearch] = createSignal("ch");

			render(() => <Basic search={search()} onSearchChange={onSearchChange} />);
			flush();

			const input = screen.getByRole("combobox") as HTMLInputElement;

			expect(input.value).toBe("ch");
			expect(visibleValues()).toEqual(["Cherry"]);

			type(input, "chx");
			expect(onSearchChange).toHaveBeenCalledWith("chx");
			// controlled: stays filtered on the controlled value
			expect(visibleValues()).toEqual(["Cherry"]);
			// ...and the input shows the committed value, not the rejected text
			expect(input.value).toBe("ch");

			setSearch("ban");
			flush();
			expect(visibleValues()).toEqual(["Banana"]);
		});
	});

	describe("empty", () => {
		it("renders Empty only when nothing matches", () => {
			render(() => <Basic />);
			flush();

			expect(screen.queryByTestId("empty")).not.toBeInTheDocument();

			type(screen.getByRole("combobox"), "zzz");

			expect(visibleValues()).toEqual([]);
			expect(screen.getByTestId("empty")).toHaveTextContent("No results.");
			// hidden inside the listbox, announced through the live region
			expect(screen.getByTestId("empty")).toHaveAttribute(
				"aria-hidden",
				"true",
			);
			expect(screen.getByRole("status")).toHaveTextContent("No results.");

			type(screen.getByRole("combobox"), "");

			expect(screen.queryByTestId("empty")).not.toBeInTheDocument();
			expect(screen.getByRole("status")).toHaveTextContent("");
		});

		it("renders Empty when there are no items at all", () => {
			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Empty data-testid="empty">Nothing</Command.Empty>
					</Command.List>
				</Command.Root>
			));
			flush();

			expect(screen.getByTestId("empty")).toBeInTheDocument();
		});

		it("does not count forceMount items as results", () => {
			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Empty data-testid="empty">Nothing</Command.Empty>
						<Command.Item>Apple</Command.Item>
						<Command.Item forceMount>Help</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			type(screen.getByRole("combobox"), "zzz");

			expect(screen.getByTestId("empty")).toBeInTheDocument();
		});
	});

	describe("groups", () => {
		function Grouped() {
			return (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Group heading="Fruits" data-testid="fruits">
							<Command.Item>Apple</Command.Item>
							<Command.Item>Banana</Command.Item>
						</Command.Group>
						<Command.Separator data-testid="separator" />
						<Command.Group heading="Vegetables" data-testid="vegetables">
							<Command.Item>Carrot</Command.Item>
							<Command.Item>Broccoli</Command.Item>
						</Command.Group>
						<Command.Group heading="Help" forceMount data-testid="help">
							<Command.Item>Docs</Command.Item>
						</Command.Group>
					</Command.List>
				</Command.Root>
			);
		}

		it("labels the group with its heading", () => {
			render(() => <Grouped />);
			flush();

			const group = screen.getByRole("group", { name: "Fruits" });
			expect(group).toContainElement(
				screen.getByRole("option", { name: "Apple" }),
			);
		});

		it("hides groups without matching items", () => {
			render(() => <Grouped />);
			flush();

			type(screen.getByRole("combobox"), "carr");

			expect(screen.getByTestId("fruits")).toHaveAttribute("hidden");
			expect(screen.getByTestId("vegetables")).not.toHaveAttribute("hidden");
			// forceMount group stays and keeps its items
			expect(screen.getByTestId("help")).not.toHaveAttribute("hidden");
			expect(visibleValues()).toEqual(["Carrot", "Docs"]);

			type(screen.getByRole("combobox"), "");

			expect(screen.getByTestId("fruits")).not.toHaveAttribute("hidden");
		});

		it("hides separators while searching", () => {
			render(() => <Grouped />);
			flush();

			// purely visual: a listbox may only own options and groups
			const separator = screen.getByTestId("separator");
			expect(separator).toHaveAttribute("role", "none");
			expect(separator).toHaveAttribute("aria-hidden", "true");
			expect(separator).toHaveAttribute("data-kb-command-separator");

			type(screen.getByRole("combobox"), "a");

			expect(screen.queryByTestId("separator")).not.toBeInTheDocument();
		});

		it("sorts groups by their best match", () => {
			render(() => <Grouped />);
			flush();

			type(screen.getByRole("combobox"), "b");

			const groups = Array.from(
				document.querySelectorAll("[data-kb-command-group]:not([hidden])"),
			).map((group) => group.getAttribute("data-testid"));

			// "Banana" and "Broccoli" are both prefix matches, so the tie keeps
			// source order; the forced Help group has no match and goes last.
			expect(groups).toEqual(["fruits", "vegetables", "help"]);
			expect(visibleValues()).toEqual(["Banana", "Broccoli", "Docs"]);
		});

		it("moves the group with the best match first", () => {
			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Item>Stripe dashboard</Command.Item>
						<Command.Group heading="Animals" data-testid="animals">
							<Command.Item>Zebra stripes</Command.Item>
						</Command.Group>
						<Command.Group heading="Patterns" data-testid="patterns">
							<Command.Item>Stripes</Command.Item>
						</Command.Group>
					</Command.List>
				</Command.Root>
			));
			flush();

			const order = () =>
				Array.from(document.querySelectorAll("[data-kb-command-group]")).map(
					(group) => group.getAttribute("data-testid"),
				);

			type(screen.getByRole("combobox"), "stripes");

			expect(order()).toEqual(["patterns", "animals"]);
			// ungrouped items come first
			expect(visibleValues()).toEqual([
				"Stripe dashboard",
				"Stripes",
				"Zebra stripes",
			]);

			type(screen.getByRole("combobox"), "");

			expect(order()).toEqual(["animals", "patterns"]);
		});

		it("moves between groups with alt+arrows", () => {
			render(() => <Grouped />);
			flush();

			const input = screen.getByRole("combobox");

			expect(selectedValue()).toBe("Apple");

			press(input, "ArrowDown", { altKey: true });
			expect(selectedValue()).toBe("Carrot");

			press(input, "ArrowDown", { altKey: true });
			expect(selectedValue()).toBe("Docs");

			press(input, "ArrowUp", { altKey: true });
			expect(selectedValue()).toBe("Carrot");
		});
	});

	describe("keyboard navigation", () => {
		it("highlights the first item initially and moves with arrows", () => {
			render(() => <Basic />);
			flush();

			const input = screen.getByRole("combobox");

			expect(selectedValue()).toBe("Apple");

			press(input, "ArrowDown");
			expect(selectedValue()).toBe("Banana");

			press(input, "ArrowDown");
			press(input, "ArrowDown");
			expect(selectedValue()).toBe("Cherry");

			// no loop by default
			press(input, "ArrowDown");
			expect(selectedValue()).toBe("Cherry");

			press(input, "ArrowUp");
			expect(selectedValue()).toBe("Blueberry");
		});

		it("jumps with Home and End and with meta+arrows", () => {
			render(() => <Basic />);
			flush();

			const input = screen.getByRole("combobox");

			press(input, "End");
			expect(selectedValue()).toBe("Cherry");

			press(input, "Home");
			expect(selectedValue()).toBe("Apple");

			press(input, "ArrowDown", { metaKey: true });
			expect(selectedValue()).toBe("Cherry");

			press(input, "ArrowUp", { metaKey: true });
			expect(selectedValue()).toBe("Apple");
		});

		it("wraps around with loop", () => {
			render(() => <Basic loop />);
			flush();

			const input = screen.getByRole("combobox");

			press(input, "ArrowUp");
			expect(selectedValue()).toBe("Cherry");

			press(input, "ArrowDown");
			expect(selectedValue()).toBe("Apple");
		});

		it("supports vim bindings", () => {
			render(() => <Basic />);
			flush();

			const input = screen.getByRole("combobox");

			press(input, "n", { ctrlKey: true });
			expect(selectedValue()).toBe("Banana");

			press(input, "j", { ctrlKey: true });
			expect(selectedValue()).toBe("Blueberry");

			press(input, "p", { ctrlKey: true });
			expect(selectedValue()).toBe("Banana");

			press(input, "k", { ctrlKey: true });
			expect(selectedValue()).toBe("Apple");

			// without ctrl, the letters are just typed
			press(input, "j");
			expect(selectedValue()).toBe("Apple");
		});

		it("ignores vim bindings when disabled", () => {
			render(() => <Basic vimBindings={false} />);
			flush();

			press(screen.getByRole("combobox"), "n", { ctrlKey: true });

			expect(selectedValue()).toBe("Apple");
		});

		it("skips disabled items", () => {
			render(() => <Basic disabled="Banana" />);
			flush();

			const input = screen.getByRole("combobox");

			expect(screen.getByRole("option", { name: "Banana" })).toHaveAttribute(
				"aria-disabled",
				"true",
			);

			press(input, "ArrowDown");
			expect(selectedValue()).toBe("Blueberry");
		});

		it("follows the sorted order and re-highlights the first match on search", () => {
			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Item>Undo paste</Command.Item>
						<Command.Item>Paste</Command.Item>
						<Command.Item>Copy</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			const input = screen.getByRole("combobox");

			press(input, "ArrowDown");
			expect(selectedValue()).toBe("Paste");

			type(input, "paste");
			expect(selectedValue()).toBe("Paste");

			press(input, "ArrowDown");
			expect(selectedValue()).toBe("Undo paste");
		});

		it("ignores keys during IME composition", () => {
			render(() => <Basic />);
			flush();

			press(screen.getByRole("combobox"), "ArrowDown", { isComposing: true });

			expect(selectedValue()).toBe("Apple");
		});
	});

	describe("selection", () => {
		it("calls onSelect with the item value on Enter", () => {
			const onSelect = vi.fn();
			render(() => <Basic onSelect={onSelect} />);
			flush();

			const input = screen.getByRole("combobox");

			press(input, "ArrowDown");
			press(input, "Enter");

			expect(onSelect).toHaveBeenCalledTimes(1);
			expect(onSelect).toHaveBeenCalledWith("Banana");
		});

		it("calls onSelect on click and prevents the mousedown default so focus stays in the input", () => {
			const onSelect = vi.fn();
			render(() => <Basic onSelect={onSelect} />);
			flush();

			const cherry = screen.getByRole("option", { name: "Cherry" });
			// jsdom never moves focus on a synthetic mousedown, so the prevented
			// default is what keeps focus in the input in a browser.
			const mouseDown = fireEvent.mouseDown(cherry);
			fireEvent.click(cherry);
			flush();

			expect(mouseDown).toBe(false); // default prevented
			expect(onSelect).toHaveBeenCalledWith("Cherry");
			expect(selectedValue()).toBe("Cherry");
		});

		it("does not select disabled items", () => {
			const onSelect = vi.fn();
			render(() => <Basic onSelect={onSelect} disabled="Banana" />);
			flush();

			fireEvent.click(screen.getByRole("option", { name: "Banana" }));
			flush();

			expect(onSelect).not.toHaveBeenCalled();
		});

		it("highlights on pointer move", () => {
			render(() => <Basic />);
			flush();

			fireEvent.pointerMove(screen.getByRole("option", { name: "Cherry" }));
			flush();

			expect(selectedValue()).toBe("Cherry");
		});

		it("does not highlight a disabled item on pointer move", () => {
			render(() => <Basic disabled="Banana" />);
			flush();

			fireEvent.pointerMove(screen.getByRole("option", { name: "Banana" }));
			flush();

			expect(selectedValue()).toBe("Apple");
		});

		it("ignores pointer moves with disablePointerSelection", () => {
			render(() => (
				<Command.Root disablePointerSelection>
					<Command.Input />
					<Command.List>
						<Command.Item>One</Command.Item>
						<Command.Item>Two</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			fireEvent.pointerMove(screen.getByRole("option", { name: "Two" }));
			flush();

			expect(selectedValue()).toBe("One");
		});

		it("supports a controlled highlighted value", () => {
			const onValueChange = vi.fn();
			const [value, setValue] = createSignal("Blueberry");

			render(() => <Basic value={value()} onValueChange={onValueChange} />);
			flush();

			expect(selectedValue()).toBe("Blueberry");

			press(screen.getByRole("combobox"), "ArrowDown");
			expect(onValueChange).toHaveBeenCalledWith("Cherry");
			// controlled: unchanged until the owner updates it
			expect(selectedValue()).toBe("Blueberry");

			setValue("Apple");
			flush();
			expect(selectedValue()).toBe("Apple");
		});

		it("highlights the first item when the controlled value is cleared", () => {
			const [value, setValue] = createSignal("Banana");

			render(() => <Basic value={value()} onValueChange={setValue} />);
			flush();

			expect(selectedValue()).toBe("Banana");

			setValue("");
			flush();

			const input = screen.getByRole("combobox");
			const apple = screen.getByRole("option", { name: "Apple" });
			expect(selectedValue()).toBe("Apple");
			expect(input).toHaveAttribute("aria-activedescendant", apple.id);
		});

		it("highlights the first item when the value matches no item", () => {
			const [value, setValue] = createSignal("Banana");

			render(() => <Basic value={value()} onValueChange={setValue} />);
			flush();

			setValue("Durian");
			flush();

			expect(selectedValue()).toBe("Apple");
		});

		it("highlights the first item when defaultValue matches no item", () => {
			render(() => (
				<Command.Root defaultValue="Nope">
					<Command.Input />
					<Command.List>
						<Command.Item>One</Command.Item>
						<Command.Item>Two</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			expect(selectedValue()).toBe("One");
		});

		it("respects defaultValue", () => {
			render(() => (
				<Command.Root defaultValue="Two">
					<Command.Input />
					<Command.List>
						<Command.Item>One</Command.Item>
						<Command.Item>Two</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			expect(selectedValue()).toBe("Two");
		});
	});

	describe("dynamic items", () => {
		it("registers items added later and unregisters removed ones", () => {
			const [items, setItems] = createSignal(["One"]);

			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Empty data-testid="empty">Nothing</Command.Empty>
						<For each={items()}>
							{(item) => <Command.Item>{item}</Command.Item>}
						</For>
					</Command.List>
				</Command.Root>
			));
			flush();

			setItems(["One", "Two"]);
			flush();
			expect(visibleValues()).toEqual(["One", "Two"]);

			type(screen.getByRole("combobox"), "two");
			expect(visibleValues()).toEqual(["Two"]);

			setItems(["One"]);
			flush();
			expect(visibleValues()).toEqual([]);
			expect(screen.getByTestId("empty")).toBeInTheDocument();
		});
	});

	describe("source order", () => {
		it("restores an item added after the first render to its source position", () => {
			const [items, setItems] = createSignal(["A1", "C1"]);

			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<For each={items()}>
							{(item) => <Command.Item>{item}</Command.Item>}
						</For>
					</Command.List>
				</Command.Root>
			));
			flush();

			setItems(["A1", "B1", "C1"]);
			flush();
			expect(visibleValues()).toEqual(["A1", "B1", "C1"]);

			const input = screen.getByRole("combobox");
			type(input, "1");
			type(input, "");

			expect(visibleValues()).toEqual(["A1", "B1", "C1"]);
		});

		it("restores an item added while searching to its source position", () => {
			const [items, setItems] = createSignal(["Undo paste", "Paste", "Copy"]);

			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<For each={items()}>
							{(item) => <Command.Item>{item}</Command.Item>}
						</For>
					</Command.List>
				</Command.Root>
			));
			flush();

			const input = screen.getByRole("combobox");
			type(input, "paste");
			expect(visibleValues()).toEqual(["Paste", "Undo paste"]);

			setItems(["Undo paste", "Paste again", "Paste", "Copy"]);
			flush();

			type(input, "");

			expect(visibleValues()).toEqual([
				"Undo paste",
				"Paste again",
				"Paste",
				"Copy",
			]);
		});

		it("restores groups added after the first render to their source position", () => {
			const [groups, setGroups] = createSignal(["G1", "G3"]);

			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<For each={groups()}>
							{(group) => (
								<Command.Group heading={group}>
									<Command.Item>{`${group} item`}</Command.Item>
								</Command.Group>
							)}
						</For>
					</Command.List>
				</Command.Root>
			));
			flush();

			setGroups(["G1", "G2", "G3"]);
			flush();

			const input = screen.getByRole("combobox");
			type(input, "item");
			type(input, "");

			expect(visibleValues()).toEqual(["G1 item", "G2 item", "G3 item"]);
		});
	});

	describe("text values", () => {
		it("re-reads the text of an item without a value when it changes", async () => {
			const [label, setLabel] = createSignal("Alpha");
			const onSelect = vi.fn();

			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Item onSelect={onSelect}>{label()}</Command.Item>
						<Command.Item>Beta</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			setLabel("Gamma");
			flush();

			// the text is re-read from a MutationObserver callback
			await waitFor(() => expect(visibleValues()).toEqual(["Gamma", "Beta"]));

			const input = screen.getByRole("combobox");
			type(input, "gam");

			expect(visibleValues()).toEqual(["Gamma"]);
			expect(selectedValue()).toBe("Gamma");

			press(input, "Enter");
			expect(onSelect).toHaveBeenCalledWith("Gamma");
		});
	});

	describe("loading", () => {
		it("renders a labelled progress bar", () => {
			render(() => (
				<Command.Root>
					<Command.List>
						<Command.Loading progress={40}>Fetching…</Command.Loading>
					</Command.List>
				</Command.Root>
			));

			flush();

			// hidden inside the listbox, announced through the live region
			const progress = screen.getByRole("progressbar", { hidden: true });

			expect(progress).toHaveAttribute("aria-hidden", "true");
			expect(progress).toHaveAttribute("aria-label", "Fetching…");
			expect(progress).toHaveAttribute("aria-valuenow", "40");
			expect(progress).toHaveTextContent("Fetching…");
			expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
			expect(screen.getByRole("status")).toHaveTextContent("Fetching…");
		});

		it("clears the announcement when Loading unmounts", () => {
			const [loading, setLoading] = createSignal(true);

			render(() => (
				<Command.Root>
					<Command.List>
						<Show when={loading()}>
							<Command.Loading label="Fetching fruits" />
						</Show>
						<Command.Item>Apple</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			expect(screen.getByRole("status")).toHaveTextContent("Fetching fruits");

			setLoading(false);
			flush();

			expect(screen.getByRole("status")).toHaveTextContent("");
		});
	});

	describe("dialog", () => {
		it("renders the command menu in a modal dialog when open", async () => {
			const onOpenChange = vi.fn();
			const onSelect = vi.fn();
			const [open, setOpen] = createSignal(false);

			render(() => (
				<Command.Dialog
					open={open()}
					onOpenChange={(isOpen) => {
						onOpenChange(isOpen);
						setOpen(isOpen);
					}}
					label="Command palette"
					contentClass="content"
				>
					<Command.Input />
					<Command.List>
						<Command.Item onSelect={onSelect}>Open file</Command.Item>
						<Command.Item onSelect={onSelect}>Close file</Command.Item>
					</Command.List>
				</Command.Dialog>
			));
			flush();

			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

			setOpen(true);
			flush();

			const dialog = screen.getByRole("dialog");
			expect(dialog).toHaveAttribute("aria-label", "Command palette");
			expect(dialog).toHaveClass("content");

			const input = screen.getByRole("combobox");
			expect(dialog).toContainElement(input);

			type(input, "close");
			expect(visibleValues()).toEqual(["Close file"]);

			press(input, "Enter");
			expect(onSelect).toHaveBeenCalledWith("Close file");

			fireEvent.keyDown(input, { key: "Escape" });
			await Promise.resolve();
			flush();
			expect(onOpenChange).toHaveBeenCalledWith(false);
			await waitFor(() =>
				expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
			);
		});
	});

	describe("accessible name", () => {
		it("warns when the input has no accessible name", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

			render(() => (
				<Command.Root>
					<Command.Input placeholder="Search" />
					<Command.List>
						<Command.Item>Apple</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			expect(
				warn.mock.calls.some((call) =>
					String(call[0]).includes("accessible name"),
				),
			).toBe(true);
		});

		it("accepts an aria-label on the input instead of a label", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

			render(() => (
				<Command.Root>
					<Command.Input aria-label="Search commands" />
					<Command.List>
						<Command.Item>Apple</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			expect(screen.getByRole("combobox")).toHaveAccessibleName(
				"Search commands",
			);
			expect(
				warn.mock.calls.some((call) =>
					String(call[0]).includes("accessible name"),
				),
			).toBe(false);
		});

		it("names the dialog when no label is given", () => {
			render(() => (
				<Command.Dialog open>
					<Command.Input aria-label="Search" />
					<Command.List>
						<Command.Item>Apple</Command.Item>
					</Command.List>
				</Command.Dialog>
			));
			flush();

			expect(screen.getByRole("dialog")).toHaveAttribute(
				"aria-label",
				"Command menu",
			);
		});
	});

	describe("translations", () => {
		it("localizes the default labels", () => {
			render(() => (
				<Command.Dialog
					open
					translations={{
						listboxLabel: "Suggestions FR",
						loadingLabel: "Chargement",
						dialogLabel: "Menu de commandes",
					}}
				>
					<Command.Input aria-label="Rechercher" />
					<Command.List>
						<Command.Loading />
						<Command.Item>Apple</Command.Item>
					</Command.List>
				</Command.Dialog>
			));
			flush();

			expect(screen.getByRole("dialog")).toHaveAttribute(
				"aria-label",
				"Menu de commandes",
			);
			expect(screen.getByRole("listbox")).toHaveAttribute(
				"aria-label",
				"Suggestions FR",
			);
			expect(screen.getByRole("status")).toHaveTextContent("Chargement");
		});
	});

	describe("review regressions", () => {
		it("keeps a group visible while it holds a forceMount item", () => {
			const onDocs = vi.fn();

			render(() => (
				<Command.Root label="Commands">
					<Command.Input />
					<Command.List>
						<Command.Item>Apple</Command.Item>
						<Command.Group heading="Help" data-testid="help">
							<Command.Item forceMount onSelect={onDocs}>
								Docs
							</Command.Item>
							<Command.Item>Shortcuts</Command.Item>
						</Command.Group>
					</Command.List>
				</Command.Root>
			));
			flush();

			const input = screen.getByRole("combobox");
			type(input, "zzz");

			expect(screen.getByTestId("help")).not.toHaveAttribute("hidden");
			const docs = screen.getByRole("option", { name: "Docs" });
			expect(docs).toBeVisible();
			expect(input).toHaveAttribute("aria-activedescendant", docs.id);
		});

		it("lets Enter and arrows reach a focused control nested in the command", () => {
			const onSelect = vi.fn();
			const onClose = vi.fn();

			render(() => (
				<Command.Root label="Fruits">
					<Command.Input />
					<Command.List>
						<Command.Item onSelect={onSelect}>Apple</Command.Item>
						<Command.Item onSelect={onSelect}>Banana</Command.Item>
					</Command.List>
					<button type="button" onClick={onClose}>
						Close
					</button>
				</Command.Root>
			));
			flush();

			const button = screen.getByRole("button", { name: "Close" });

			expect(fireEvent.keyDown(button, { key: "Enter" })).toBe(true);
			expect(onSelect).not.toHaveBeenCalled();

			expect(fireEvent.keyDown(button, { key: "ArrowDown" })).toBe(true);
			flush();
			expect(selectedValue()).toBe("Apple");

			// the listbox itself still handles keys
			press(screen.getByRole("listbox"), "ArrowDown");
			expect(selectedValue()).toBe("Banana");
		});

		it("announces the text of Loading when it has no label", () => {
			render(() => (
				<Command.Root label="Frameworks">
					<Command.List>
						<Command.Loading>Searching…</Command.Loading>
					</Command.List>
				</Command.Root>
			));
			flush();

			expect(screen.getByRole("status")).toHaveTextContent("Searching…");
			expect(screen.getByRole("progressbar", { hidden: true })).toHaveAttribute(
				"aria-label",
				"Searching…",
			);
		});

		it("marks the highlighted item with data-highlighted", () => {
			render(() => <Basic />);
			flush();

			const apple = screen.getByRole("option", { name: "Apple" });
			expect(apple).toHaveAttribute("data-highlighted");
			expect(apple).not.toHaveAttribute("data-selected");
			expect(
				screen.getByRole("option", { name: "Banana" }),
			).not.toHaveAttribute("data-highlighted");
		});

		it("restores the latest source order after the items are reordered", () => {
			const [items, setItems] = createSignal(["A1", "B1"]);

			render(() => (
				<Command.Root label="Items">
					<Command.Input />
					<Command.List>
						<For each={items()}>
							{(item) => <Command.Item>{item}</Command.Item>}
						</For>
					</Command.List>
				</Command.Root>
			));
			flush();

			setItems(["B1", "A1"]);
			flush();
			expect(visibleValues()).toEqual(["B1", "A1"]);

			const input = screen.getByRole("combobox");
			type(input, "1");
			type(input, "");

			expect(visibleValues()).toEqual(["B1", "A1"]);
		});

		it("does not keep a controlled value on a disabled item highlighted", () => {
			const onSelect = vi.fn();

			render(() => (
				<Basic value="Banana" disabled="Banana" onSelect={onSelect} />
			));
			flush();

			expect(screen.getByRole("option", { name: "Banana" })).toHaveAttribute(
				"aria-selected",
				"false",
			);

			press(screen.getByRole("combobox"), "Enter");
			expect(onSelect).not.toHaveBeenCalledWith("Banana");
		});

		it("moves the highlight off an item that becomes disabled", () => {
			const [disabled, setDisabled] = createSignal<string>();

			render(() => <Basic disabled={disabled()} />);
			flush();

			const input = screen.getByRole("combobox");
			press(input, "ArrowDown");
			expect(selectedValue()).toBe("Banana");

			setDisabled("Banana");
			flush();

			expect(selectedValue()).toBe("Apple");

			press(input, "ArrowDown");
			expect(selectedValue()).toBe("Blueberry");

			press(input, "ArrowUp");
			expect(selectedValue()).toBe("Apple");
		});
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container, unmount } = render(() => (
				<Command.Root label="Fruits" {...extra}>
					<Command.Input {...extra} />
					<Command.List {...extra}>
						<Command.Loading {...extra} />
						<Command.Group heading="Fruits" {...extra}>
							<Command.Item {...extra}>Apple</Command.Item>
						</Command.Group>
						<Command.Separator {...extra} />
					</Command.List>
				</Command.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(7);

			unmount();

			const empty = render(() => (
				<Command.Root defaultSearch="zzz" {...extra}>
					<Command.Input {...extra} />
					<Command.List {...extra}>
						<Command.Empty {...extra}>No results</Command.Empty>
						<Command.Item {...extra}>Apple</Command.Item>
					</Command.List>
				</Command.Root>
			));

			flush();

			expect(
				empty.container.querySelector("[data-kb-command-item]"),
			).toBeNull();
			expect(empty.container.querySelectorAll("[data-extra]")).toHaveLength(4);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	it("warns in dev when two Command.Item components share the same value", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		try {
			render(() => (
				<Command.Root>
					<Command.Input />
					<Command.List>
						<Command.Item>Copy</Command.Item>
						<Command.Item>Copy</Command.Item>
					</Command.List>
				</Command.Root>
			));
			flush();

			const dupWarnings = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("Duplicate `Command.Item` value"));
			expect(dupWarnings).toHaveLength(1);
		} finally {
			warn.mockRestore();
		}
	});
});
