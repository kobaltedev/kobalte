import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, For, flush } from "solid-js";
import { vi } from "vitest";

import * as Chip from "./index.tsx";

describe("Chip", () => {
	describe("static", () => {
		it("renders a Badge that isn't focusable", () => {
			const { getByText } = render(() => <Chip.Root>Design</Chip.Root>);

			const chip = getByText("Design");
			expect(chip.tagName).toBe("SPAN");
			expect(chip).toHaveAttribute("role", "status");
			expect(chip).not.toHaveAttribute("tabindex");
			expect(chip).not.toHaveAttribute("data-clickable");
		});

		it("keeps Chip.Delete as a regular button in the tab order", () => {
			const onDelete = vi.fn();
			const { getByRole } = render(() => (
				<Chip.Root>
					urgent
					<Chip.Delete onClick={onDelete} />
				</Chip.Root>
			));

			const del = getByRole("button", { name: "Remove" });
			expect(del).not.toHaveAttribute("tabindex");
			expect(del).not.toHaveAttribute("aria-hidden");

			fireEvent.click(del);
			expect(onDelete).toHaveBeenCalledTimes(1);
		});

		it("disables Chip.Delete when the chip is disabled", () => {
			const { getByRole, getByText } = render(() => (
				<Chip.Root disabled>
					urgent
					<Chip.Delete />
				</Chip.Root>
			));

			expect(getByText("urgent")).toHaveAttribute("data-disabled");
			expect(getByRole("button", { name: "Remove" })).toBeDisabled();
		});

		it("localizes the Chip.Delete label", () => {
			const { getByRole } = render(() => (
				<Chip.Root translations={{ remove: "Supprimer" }}>
					urgent
					<Chip.Delete />
				</Chip.Root>
			));

			expect(getByRole("button", { name: "Supprimer" })).toBeInTheDocument();
		});
	});

	describe("clickable", () => {
		it("renders a focusable button that activates on click, Enter and Space", () => {
			const onClick = vi.fn();
			const { getByRole } = render(() => (
				<Chip.Root onClick={onClick}>React</Chip.Root>
			));

			const chip = getByRole("button", { name: "React" });
			expect(chip).toHaveAttribute("tabindex", "0");
			expect(chip).toHaveAttribute("data-clickable");

			fireEvent.click(chip);
			fireEvent.keyDown(chip, { key: "Enter" });
			fireEvent.keyDown(chip, { key: " " });
			fireEvent.keyUp(chip, { key: " " });

			expect(onClick).toHaveBeenCalledTimes(3);
		});

		it("does not call onClick when disabled", () => {
			const onClick = vi.fn();
			const { getByRole } = render(() => (
				<Chip.Root onClick={onClick} disabled>
					React
				</Chip.Root>
			));

			const chip = getByRole("button", { name: "React" });
			expect(chip).toHaveAttribute("aria-disabled", "true");
			expect(chip).not.toHaveAttribute("tabindex");

			fireEvent.click(chip);
			fireEvent.keyDown(chip, { key: "Enter" });
			expect(onClick).not.toHaveBeenCalled();
		});

		it("triggers Chip.Delete on Delete/Backspace, which leaves the tab order", () => {
			const onClick = vi.fn();
			const onDelete = vi.fn();
			const { getByRole, getByLabelText } = render(() => (
				<Chip.Root onClick={onClick}>
					React
					<Chip.Delete onClick={onDelete} />
				</Chip.Root>
			));

			const chip = getByRole("button", { name: "React" });
			const del = getByLabelText("Remove");

			expect(del).toHaveAttribute("tabindex", "-1");
			expect(del).toHaveAttribute("aria-hidden", "true");
			expect(chip).toHaveAttribute("aria-keyshortcuts", "Delete Backspace");

			fireEvent.keyDown(chip, { key: "Delete" });
			fireEvent.keyDown(chip, { key: "Backspace" });
			expect(onDelete).toHaveBeenCalledTimes(2);

			// A click on Chip.Delete doesn't reach the chip.
			fireEvent.click(del);
			expect(onDelete).toHaveBeenCalledTimes(3);
			expect(onClick).not.toHaveBeenCalled();
		});
	});

	describe("checkable", () => {
		it("renders a Checkbox labelled by the chip", () => {
			const onChange = vi.fn();
			const { getByRole, getByText } = render(() => (
				<Chip.Root onChange={onChange}>Only open issues</Chip.Root>
			));

			const input = getByRole("checkbox", { name: "Only open issues" });
			const chip = getByText("Only open issues");

			expect(chip.tagName).toBe("LABEL");
			expect(chip).not.toHaveAttribute("role");
			expect(chip).toHaveAttribute("data-clickable");
			expect(chip).not.toHaveAttribute("data-checked");

			fireEvent.click(chip);
			flush();

			expect(onChange).toHaveBeenCalledWith(true);
			expect(input).toBeChecked();
			expect(chip).toHaveAttribute("data-checked");
		});

		it("supports a controlled checked state", () => {
			const [checked, setChecked] = createSignal(true);
			const { getByRole } = render(() => (
				<Chip.Root checked={checked()} onChange={setChecked}>
					Open
				</Chip.Root>
			));

			const input = getByRole("checkbox", { name: "Open" });
			expect(input).toBeChecked();

			fireEvent.click(input);
			flush();
			expect(checked()).toBe(false);
			expect(input).not.toBeChecked();
		});

		it("submits its value with a form", () => {
			let form!: HTMLFormElement;
			render(() => (
				<form ref={form}>
					<Chip.Root name="open" value="yes" defaultChecked>
						Open
					</Chip.Root>
				</form>
			));
			flush();

			expect(new FormData(form).get("open")).toBe("yes");
		});

		it("does not toggle when Chip.Delete is clicked", () => {
			const onChange = vi.fn();
			const onDelete = vi.fn();
			const { getByRole, getByLabelText } = render(() => (
				<Chip.Root onChange={onChange}>
					Open
					<Chip.Delete onClick={onDelete} />
				</Chip.Root>
			));

			fireEvent.click(getByLabelText("Remove"));
			flush();

			expect(onDelete).toHaveBeenCalledTimes(1);
			expect(onChange).not.toHaveBeenCalled();
			expect(getByRole("checkbox", { name: "Open" })).not.toBeChecked();
		});

		it("keeps the hidden Chip.Delete out of the accessible name", () => {
			const { getByRole } = render(() => (
				<Chip.Root defaultChecked>
					Open
					<Chip.Delete />
				</Chip.Root>
			));

			const input = getByRole("checkbox", { name: "Open" });
			expect(input).toHaveAttribute("aria-keyshortcuts", "Delete Backspace");
		});

		it("does not offer the shortcut when disabled", () => {
			const onDelete = vi.fn();
			const { getByRole, getByLabelText } = render(() => (
				<Chip.Root defaultChecked disabled>
					Locked
					<Chip.Delete onClick={onDelete} />
				</Chip.Root>
			));

			const input = getByRole("checkbox", { name: "Locked" });
			expect(input).toBeDisabled();
			expect(input).not.toHaveAttribute("aria-keyshortcuts");
			expect(getByLabelText("Remove")).toBeDisabled();

			fireEvent.keyDown(input, { key: "Delete" });
			expect(onDelete).not.toHaveBeenCalled();
		});
	});

	describe("single selection group", () => {
		it("renders a RadioGroup of radio chips", () => {
			const onChange = vi.fn();
			const { getByRole } = render(() => (
				<Chip.Group aria-label="Framework" onChange={onChange}>
					<Chip.Root value="react">React</Chip.Root>
					<Chip.Root value="solid">Solid</Chip.Root>
				</Chip.Group>
			));

			const group = getByRole("radiogroup", { name: "Framework" });
			expect(group).toHaveAttribute("aria-orientation", "horizontal");
			expect(group).toHaveAttribute("data-orientation", "horizontal");

			const solid = getByRole("radio", { name: "Solid" });
			fireEvent.click(solid);
			flush();

			expect(onChange).toHaveBeenCalledWith("solid");
			expect(solid).toBeChecked();
			expect(solid.closest("label")).toHaveAttribute("data-checked");
		});

		it("gives every radio the same name so they form one native group", () => {
			let form!: HTMLFormElement;
			const { getByRole } = render(() => (
				<form ref={form}>
					<Chip.Group
						aria-label="Framework"
						name="framework"
						defaultValue="vue"
					>
						<Chip.Root value="react">React</Chip.Root>
						<Chip.Root value="vue">Vue</Chip.Root>
					</Chip.Group>
				</form>
			));
			flush();

			expect(getByRole("radio", { name: "React" })).toHaveAttribute(
				"name",
				"framework",
			);
			expect(new FormData(form).get("framework")).toBe("vue");
		});

		it("supports a controlled value, including null", () => {
			const [value, setValue] = createSignal<string | null>("react");
			const { getByRole } = render(() => (
				<Chip.Group aria-label="Framework" value={value()} onChange={setValue}>
					<Chip.Root value="react">React</Chip.Root>
					<Chip.Root value="solid">Solid</Chip.Root>
				</Chip.Group>
			));

			expect(getByRole("radio", { name: "React" })).toBeChecked();

			setValue(null);
			flush();
			expect(getByRole("radio", { name: "React" })).not.toBeChecked();
			expect(getByRole("radio", { name: "Solid" })).not.toBeChecked();
		});

		it("disables every chip when the group is disabled", () => {
			const { getAllByRole } = render(() => (
				<Chip.Group aria-label="Framework" disabled>
					<Chip.Root value="react">React</Chip.Root>
					<Chip.Root value="solid">Solid</Chip.Root>
				</Chip.Group>
			));

			for (const radio of getAllByRole("radio")) {
				expect(radio).toBeDisabled();
			}
		});
	});

	describe("multiple selection group", () => {
		it("renders a CheckboxGroup of checkbox chips", () => {
			const onChange = vi.fn();
			const { getByRole } = render(() => (
				<Chip.Group
					multiple
					aria-label="Labels"
					defaultValue={["bug"]}
					onChange={onChange}
				>
					<Chip.Root value="bug">bug</Chip.Root>
					<Chip.Root value="docs">docs</Chip.Root>
				</Chip.Group>
			));

			expect(getByRole("group", { name: "Labels" })).toHaveAttribute(
				"data-orientation",
				"horizontal",
			);
			expect(getByRole("checkbox", { name: "bug" })).toBeChecked();

			fireEvent.click(getByRole("checkbox", { name: "docs" }));
			flush();

			expect(onChange).toHaveBeenCalledWith(["bug", "docs"]);
		});

		it("submits every checked chip under the group's name", () => {
			let form!: HTMLFormElement;
			render(() => (
				<form ref={form}>
					<Chip.Group
						multiple
						aria-label="Labels"
						name="labels"
						defaultValue={["bug", "docs"]}
					>
						<Chip.Root value="bug">bug</Chip.Root>
						<Chip.Root value="feature">feature</Chip.Root>
						<Chip.Root value="docs">docs</Chip.Root>
					</Chip.Group>
				</form>
			));
			flush();

			expect(new FormData(form).getAll("labels")).toEqual(["bug", "docs"]);
		});
	});

	describe("deleting chips in a group", () => {
		function Deletable(props: { onChange?: (value: string[]) => void }) {
			const [tags, setTags] = createSignal(["solid", "react", "vue"]);
			return (
				<Chip.Group
					multiple
					aria-label="Frameworks"
					defaultValue={["react"]}
					onChange={props.onChange}
				>
					<For each={tags()}>
						{(tag) => (
							<Chip.Root value={tag}>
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
			);
		}

		it("moves focus to the next chip after Delete", () => {
			const { getByRole, queryByRole } = render(() => <Deletable />);

			const react = getByRole("checkbox", { name: "react" });
			react.focus();
			fireEvent.keyDown(react, { key: "Delete" });
			flush();

			expect(queryByRole("checkbox", { name: "react" })).toBeNull();
			expect(document.activeElement).toBe(
				getByRole("checkbox", { name: "vue" }),
			);
		});

		it("moves focus to the previous chip when the last one is removed", () => {
			const { getByRole } = render(() => <Deletable />);

			const vue = getByRole("checkbox", { name: "vue" });
			vue.focus();
			fireEvent.keyDown(vue, { key: "Backspace" });
			flush();

			expect(document.activeElement).toBe(
				getByRole("checkbox", { name: "react" }),
			);
		});

		it("drops a removed chip's value from the group", () => {
			const onChange = vi.fn();
			const { getAllByLabelText } = render(() => (
				<Deletable onChange={onChange} />
			));

			// The "react" chip's delete button.
			fireEvent.click(getAllByLabelText("Remove")[1]!);
			flush();

			expect(onChange).toHaveBeenCalledWith([]);
		});

		it("leaves the value alone when an unchecked chip is removed", () => {
			const onChange = vi.fn();
			const { getAllByLabelText } = render(() => (
				<Deletable onChange={onChange} />
			));

			fireEvent.click(getAllByLabelText("Remove")[0]!);
			flush();

			expect(onChange).not.toHaveBeenCalled();
		});
	});

	describe("keyboard event forwarding", () => {
		it("forwards onKeyDown and onKeyUp on a standalone checkable chip without breaking Delete/Backspace", () => {
			const onKeyDown = vi.fn();
			const onKeyUp = vi.fn();
			const onDelete = vi.fn();
			const { getByRole } = render(() => (
				<Chip.Root defaultChecked onKeyDown={onKeyDown} onKeyUp={onKeyUp}>
					Open
					<Chip.Delete onClick={onDelete} />
				</Chip.Root>
			));
			flush();

			const input = getByRole("checkbox", { name: "Open" });
			fireEvent.keyDown(input, { key: "a" });
			fireEvent.keyUp(input, { key: "a" });
			expect(onKeyDown).toHaveBeenCalledTimes(1);
			expect(onKeyUp).toHaveBeenCalledTimes(1);

			fireEvent.keyDown(input, { key: "Delete" });
			fireEvent.keyDown(input, { key: "Backspace" });
			expect(onKeyDown).toHaveBeenCalledTimes(3);
			expect(onDelete).toHaveBeenCalledTimes(2);
		});

		it("forwards onKeyDown and onKeyUp on radio chips in a single Chip.Group without breaking Delete/Backspace", () => {
			const onKeyDown = vi.fn();
			const onKeyUp = vi.fn();
			const [tags, setTags] = createSignal(["react", "solid"]);
			const { getByRole, queryByRole } = render(() => (
				<Chip.Group aria-label="Framework" defaultValue="react">
					<For each={tags()}>
						{(tag) => (
							<Chip.Root value={tag} onKeyDown={onKeyDown} onKeyUp={onKeyUp}>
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
			));
			flush();

			const radio = getByRole("radio", { name: "react" });
			radio.focus();
			fireEvent.keyDown(radio, { key: "a" });
			fireEvent.keyUp(radio, { key: "a" });
			expect(onKeyDown).toHaveBeenCalledTimes(1);
			expect(onKeyUp).toHaveBeenCalledTimes(1);

			fireEvent.keyDown(radio, { key: "Delete" });
			flush();
			expect(onKeyDown).toHaveBeenCalledTimes(2);
			expect(queryByRole("radio", { name: "react" })).toBeNull();
			expect(document.activeElement).toBe(
				getByRole("radio", { name: "solid" }),
			);
		});

		it("forwards onKeyDown and onKeyUp on checkbox chips in a multiple Chip.Group", () => {
			const onKeyDown = vi.fn();
			const onKeyUp = vi.fn();
			const { getByRole } = render(() => (
				<Chip.Group multiple aria-label="Labels">
					<Chip.Root value="bug" onKeyDown={onKeyDown} onKeyUp={onKeyUp}>
						bug
					</Chip.Root>
				</Chip.Group>
			));
			flush();

			const checkbox = getByRole("checkbox", { name: "bug" });
			fireEvent.keyDown(checkbox, { key: "x" });
			fireEvent.keyUp(checkbox, { key: "x" });
			expect(onKeyDown).toHaveBeenCalledTimes(1);
			expect(onKeyUp).toHaveBeenCalledTimes(1);
		});

		it("skips Delete removal when the consumer prevents default in onKeyDown", () => {
			const onDelete = vi.fn();
			const { getByRole } = render(() => (
				<Chip.Root
					defaultChecked
					onKeyDown={(e) => {
						if (e.key === "Delete") {
							e.preventDefault();
						}
					}}
				>
					Open
					<Chip.Delete onClick={onDelete} />
				</Chip.Root>
			));
			flush();

			fireEvent.keyDown(getByRole("checkbox", { name: "Open" }), {
				key: "Delete",
			});
			expect(onDelete).not.toHaveBeenCalled();
		});
	});

	describe("dev warnings", () => {
		const warnings = (warn: { mock: { calls: unknown[][] } }, text: string) =>
			warn.mock.calls.map((c) => c.join(" ")).filter((m) => m.includes(text));

		afterEach(() => {
			vi.restoreAllMocks();
		});

		it("warns when a Chip inside a single Chip.Group is missing a value", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			render(() => (
				<Chip.Group aria-label="Framework">
					<Chip.Root>React</Chip.Root>
				</Chip.Group>
			));
			flush();

			expect(
				warnings(warn, "A `Chip` inside a `Chip.Group` must have a `value`."),
			).toHaveLength(1);
		});

		it("warns when a Chip inside a single Chip.Group has an empty value", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			render(() => (
				<Chip.Group aria-label="Framework">
					<Chip.Root value="">React</Chip.Root>
				</Chip.Group>
			));
			flush();

			expect(
				warnings(
					warn,
					"A `Chip` inside a single selection `Chip.Group` must have a non-empty `value`.",
				),
			).toHaveLength(1);
		});

		it("warns when a Chip inside a multiple Chip.Group is missing a value", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			render(() => (
				<Chip.Group multiple aria-label="Labels">
					<Chip.Root>bug</Chip.Root>
				</Chip.Group>
			));
			flush();

			expect(
				warnings(warn, "A `Chip` inside a `Chip.Group` must have a `value`."),
			).toHaveLength(1);
		});

		it("does not warn when every Chip inside a Chip.Group has a value", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			render(() => (
				<Chip.Group aria-label="Framework" defaultValue="solid">
					<Chip.Root value="react">React</Chip.Root>
					<Chip.Root value="solid">Solid</Chip.Root>
				</Chip.Group>
			));
			flush();

			expect(warnings(warn, "[kobalte]:")).toHaveLength(0);
		});

		it("warns once when a Chip transitions from static to checkable after creation", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			const [checked, setChecked] = createSignal<boolean | undefined>(
				undefined,
			);
			render(() => <Chip.Root checked={checked()}>Open</Chip.Root>);
			flush();
			expect(warnings(warn, "chooses its kind once at creation")).toHaveLength(
				0,
			);

			setChecked(true);
			flush();
			expect(warnings(warn, "chooses its kind once at creation")).toHaveLength(
				1,
			);

			// Toggling further does not repeat the warning.
			setChecked(false);
			flush();
			setChecked(undefined);
			flush();
			setChecked(true);
			flush();
			expect(warnings(warn, "chooses its kind once at creation")).toHaveLength(
				1,
			);
		});

		it("warns once when a Chip transitions from static to clickable after creation", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			const [onClick, setOnClick] = createSignal<(() => void) | undefined>(
				undefined,
			);
			render(() => <Chip.Root onClick={onClick()}>Action</Chip.Root>);
			flush();
			expect(warnings(warn, "chooses its kind once at creation")).toHaveLength(
				0,
			);

			setOnClick(() => () => {});
			flush();
			expect(warnings(warn, "chooses its kind once at creation")).toHaveLength(
				1,
			);
		});

		it("does not warn when a checkable Chip toggles between false and true", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			const [checked, setChecked] = createSignal(false);
			render(() => (
				<Chip.Root checked={checked()} onChange={setChecked}>
					Open
				</Chip.Root>
			));
			flush();
			setChecked(true);
			flush();

			expect(warnings(warn, "[kobalte]:")).toHaveLength(0);
			expect(warnings(warn, "STRICT_READ")).toHaveLength(0);
		});

		it("warns once when Chip.Group changes multiple after creation", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			const [multiple, setMultiple] = createSignal(false);
			render(() => (
				<Chip.Group multiple={multiple() as any} aria-label="Tags">
					<Chip.Root value="a">A</Chip.Root>
				</Chip.Group>
			));
			flush();
			expect(
				warnings(warn, "Changing `multiple` on `Chip.Group`"),
			).toHaveLength(0);

			setMultiple(true);
			flush();
			expect(
				warnings(warn, "Changing `multiple` on `Chip.Group`"),
			).toHaveLength(1);

			setMultiple(false);
			flush();
			setMultiple(true);
			flush();
			expect(
				warnings(warn, "Changing `multiple` on `Chip.Group`"),
			).toHaveLength(1);
		});
	});

	describe("readOnly and onClick behavior", () => {
		it("keeps the selected radio checked and submittable when clicking another chip in a readOnly single Chip.Group", async () => {
			const onChange = vi.fn();
			const { container, getByText } = render(() => (
				<form>
					<Chip.Group
						readOnly
						name="choice"
						defaultValue="a"
						onChange={onChange}
						aria-label="Choice"
					>
						<Chip.Root value="a">Alpha</Chip.Root>
						<Chip.Root value="b">Beta</Chip.Root>
					</Chip.Group>
				</form>
			));
			flush();

			const inputs = Array.from(
				container.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
			);
			expect(inputs[0]!.checked).toBe(true);
			expect(inputs[1]!.checked).toBe(false);

			fireEvent.click(getByText("Beta"));
			await Promise.resolve();
			flush();

			expect(onChange).not.toHaveBeenCalled();
			expect(inputs[0]!.checked).toBe(true);
			expect(inputs[1]!.checked).toBe(false);

			const form = container.querySelector("form")!;
			expect(new FormData(form).get("choice")).toBe("a");
		});

		it("calls onClick exactly once when clicking a standalone checkable chip", () => {
			const onClick = vi.fn();
			const onChange = vi.fn();
			const { getByText, getByRole } = render(() => (
				<Chip.Root onChange={onChange} onClick={onClick}>
					<span>Tag</span>
				</Chip.Root>
			));
			flush();

			fireEvent.click(getByText("Tag"));
			expect(onClick).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenCalledTimes(1);

			// Direct click on the input also fires onClick once.
			fireEvent.click(getByRole("checkbox"));
			expect(onClick).toHaveBeenCalledTimes(2);
		});

		it("calls onClick exactly once when clicking a chip in single and multiple Chip.Group", () => {
			const singleClick = vi.fn();
			const multiClick = vi.fn();
			const { getByText } = render(() => (
				<>
					<Chip.Group aria-label="Single">
						<Chip.Root value="a" onClick={singleClick}>
							<span>Single A</span>
						</Chip.Root>
					</Chip.Group>
					<Chip.Group multiple aria-label="Multiple">
						<Chip.Root value="x" onClick={multiClick}>
							<span>Multi X</span>
						</Chip.Root>
					</Chip.Group>
				</>
			));
			flush();

			fireEvent.click(getByText("Single A"));
			expect(singleClick).toHaveBeenCalledTimes(1);

			fireEvent.click(getByText("Multi X"));
			expect(multiClick).toHaveBeenCalledTimes(1);
		});
	});
});
