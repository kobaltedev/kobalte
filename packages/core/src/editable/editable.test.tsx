import { installPointerEvent } from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import { InheritedFormStateContext } from "../form-control/inherited-form-state-context.ts";
import type { EditableRootOptions } from "./index.tsx";
import * as Editable from "./index.tsx";

function renderEditable(props: EditableRootOptions = {}) {
	return render(() => (
		<div>
			<Editable.Root defaultValue="Hello" data-testid="root" {...props}>
				<Editable.Label>Title</Editable.Label>
				<Editable.Area data-testid="area">
					<Editable.Preview data-testid="preview" />
					<Editable.Input />
				</Editable.Area>
				<Editable.EditTrigger>Edit</Editable.EditTrigger>
				<Editable.SubmitTrigger>Save</Editable.SubmitTrigger>
				<Editable.CancelTrigger>Cancel</Editable.CancelTrigger>
			</Editable.Root>
			<button type="button">Outside</button>
		</div>
	));
}

function getInput(container: HTMLElement) {
	return container.querySelector("input") as HTMLInputElement;
}

describe("Editable", () => {
	installPointerEvent();

	it("shows the preview and hides the input while not editing", () => {
		const { container, getByTestId, getByText } = renderEditable();

		const preview = getByTestId("preview");
		const input = getInput(container);

		expect(preview).toHaveTextContent("Hello");
		expect(preview).not.toHaveAttribute("hidden");
		expect(input).toHaveAttribute("hidden");
		expect(input.value).toBe("Hello");
		expect(getByTestId("root")).not.toHaveAttribute("data-editing");

		expect(getByText("Edit")).not.toHaveAttribute("hidden");
		expect(getByText("Save")).toHaveAttribute("hidden");
		expect(getByText("Cancel")).toHaveAttribute("hidden");
	});

	it("shows the placeholder when the value is empty", () => {
		const { container, getByTestId } = renderEditable({
			defaultValue: "",
			placeholder: "Enter a title",
		});

		const preview = getByTestId("preview");

		expect(preview).toHaveTextContent("Enter a title");
		expect(preview).toHaveAttribute("data-placeholder-shown");
		expect(getByTestId("root")).toHaveAttribute("data-placeholder-shown");
		expect(getInput(container)).toHaveAttribute("placeholder", "Enter a title");
	});

	it("associates the label with the input", () => {
		const { container, getByText } = renderEditable();

		const label = getByText("Title");
		const input = getInput(container);

		expect(label).toHaveAttribute("for", input.id);
		expect(input).toHaveAttribute("aria-labelledby", label.id);
	});

	describe("activation modes", () => {
		it("enters edit mode when the preview is focused by default", async () => {
			const { container, getByTestId, getByText } = renderEditable();

			const preview = getByTestId("preview");
			const input = getInput(container);

			expect(preview).toHaveAttribute("tabindex", "0");

			await userEvent.tab();
			flush();

			expect(getByTestId("root")).toHaveAttribute("data-editing");
			expect(getByTestId("area")).toHaveAttribute("data-editing");
			expect(preview).toHaveAttribute("hidden");
			expect(input).not.toHaveAttribute("hidden");
			expect(document.activeElement).toBe(input);
			expect(input.selectionStart).toBe(0);
			expect(input.selectionEnd).toBe(5);

			expect(getByText("Edit")).toHaveAttribute("hidden");
			expect(getByText("Save")).not.toHaveAttribute("hidden");
			expect(getByText("Cancel")).not.toHaveAttribute("hidden");
		});

		it("doesn't select the text when 'selectOnFocus' is false", async () => {
			const { container } = renderEditable({ selectOnFocus: false });

			await userEvent.tab();
			flush();

			const input = getInput(container);
			expect(document.activeElement).toBe(input);
			expect(input.selectionStart).toBe(input.selectionEnd);
		});

		it("enters edit mode on click when activationMode is 'click'", async () => {
			const { container, getByTestId } = renderEditable({
				activationMode: "click",
			});

			const preview = getByTestId("preview");
			expect(preview).toHaveAttribute("tabindex", "0");

			preview.focus();
			flush();
			expect(getByTestId("root")).not.toHaveAttribute("data-editing");

			await userEvent.click(preview);
			flush();

			expect(getByTestId("root")).toHaveAttribute("data-editing");
			expect(document.activeElement).toBe(getInput(container));
		});

		it("enters edit mode on double click when activationMode is 'dblclick'", async () => {
			const { getByTestId } = renderEditable({ activationMode: "dblclick" });

			const preview = getByTestId("preview");

			fireEvent.click(preview);
			flush();
			expect(getByTestId("root")).not.toHaveAttribute("data-editing");

			await userEvent.dblClick(preview);
			flush();

			expect(getByTestId("root")).toHaveAttribute("data-editing");
		});

		it("only enters edit mode through the edit trigger when activationMode is 'none'", async () => {
			const { container, getByTestId, getByText } = renderEditable({
				activationMode: "none",
			});

			const preview = getByTestId("preview");

			preview.focus();
			fireEvent.click(preview);
			fireEvent.dblClick(preview);
			flush();
			expect(getByTestId("root")).not.toHaveAttribute("data-editing");

			await userEvent.click(getByText("Edit"));
			flush();

			expect(getByTestId("root")).toHaveAttribute("data-editing");
			expect(document.activeElement).toBe(getInput(container));
		});
	});

	describe("preview keyboard access", () => {
		it("has a button role labelled by the label when focusable", () => {
			const { getByTestId, getByText } = renderEditable({
				activationMode: "click",
			});

			const preview = getByTestId("preview");

			expect(preview).toHaveAttribute("role", "button");
			expect(preview).toHaveAttribute(
				"aria-labelledby",
				`${getByText("Title").id} ${preview.id}`,
			);
		});

		it("has no role when activationMode is 'none'", () => {
			const { getByTestId } = renderEditable({ activationMode: "none" });

			expect(getByTestId("preview")).not.toHaveAttribute("role");
		});

		it("re-enters edit mode with Enter after cancelling in 'focus' mode", async () => {
			const { container, getByTestId } = renderEditable();

			await userEvent.tab();
			flush();
			await userEvent.keyboard("{Escape}");
			flush();

			expect(document.activeElement).toBe(getByTestId("preview"));
			expect(getByTestId("root")).not.toHaveAttribute("data-editing");

			await userEvent.keyboard("{Enter}");
			flush();

			expect(getByTestId("root")).toHaveAttribute("data-editing");
			expect(document.activeElement).toBe(getInput(container));
		});

		it.each(["click", "dblclick"] as const)(
			"enters edit mode with Enter or Space in '%s' mode",
			async (activationMode) => {
				const { container, getByTestId } = renderEditable({ activationMode });

				const preview = getByTestId("preview");
				preview.focus();

				fireEvent.keyDown(preview, { key: "Enter" });
				flush();

				expect(getByTestId("root")).toHaveAttribute("data-editing");
				expect(document.activeElement).toBe(getInput(container));

				await userEvent.keyboard("{Escape}");
				flush();

				expect(document.activeElement).toBe(preview);

				fireEvent.keyDown(preview, { key: " " });
				flush();

				expect(getByTestId("root")).toHaveAttribute("data-editing");
			},
		);

		it.each(["click", "dblclick"] as const)(
			"is reachable with Tab and enters edit mode with Enter in '%s' mode",
			async (activationMode) => {
				const { container, getByTestId } = renderEditable({ activationMode });

				const preview = getByTestId("preview");

				await userEvent.tab();
				flush();

				expect(document.activeElement).toBe(preview);
				// Focusing it doesn't start editing in these modes.
				expect(getByTestId("root")).not.toHaveAttribute("data-editing");

				await userEvent.keyboard("{Enter}");
				flush();

				expect(getByTestId("root")).toHaveAttribute("data-editing");
				expect(document.activeElement).toBe(getInput(container));
			},
		);

		it("isn't a tab stop when activationMode is 'none'", () => {
			const { getByTestId } = renderEditable({ activationMode: "none" });

			expect(getByTestId("preview")).toHaveAttribute("tabindex", "-1");
		});

		it("is described by the description and error message, and exposes the invalid state", () => {
			const { getByTestId, getByText } = render(() => (
				<Editable.Root
					defaultValue="Hello"
					activationMode="click"
					validationState="invalid"
				>
					<Editable.Label>Title</Editable.Label>
					<Editable.Preview data-testid="preview" aria-describedby="extra" />
					<Editable.Input />
					<Editable.Description>Help</Editable.Description>
					<Editable.ErrorMessage>Required</Editable.ErrorMessage>
				</Editable.Root>
			));

			const preview = getByTestId("preview");

			expect(preview).toHaveAttribute(
				"aria-describedby",
				`${getByText("Help").id} ${getByText("Required").id} extra`,
			);
			expect(preview).toHaveAttribute("aria-invalid", "true");
		});

		it("isn't described when activationMode is 'none'", () => {
			const { getByTestId } = render(() => (
				<Editable.Root defaultValue="Hello" activationMode="none">
					<Editable.Preview data-testid="preview" />
					<Editable.Input />
					<Editable.Description>Help</Editable.Description>
				</Editable.Root>
			));

			expect(getByTestId("preview")).not.toHaveAttribute("aria-describedby");
		});

		it("doesn't enter edit mode with Enter when activationMode is 'none'", () => {
			const { getByTestId } = renderEditable({ activationMode: "none" });

			const preview = getByTestId("preview");
			fireEvent.keyDown(preview, { key: "Enter" });
			flush();

			expect(getByTestId("root")).not.toHaveAttribute("data-editing");
		});
	});

	describe("submitting and cancelling", () => {
		it("submits on Enter and returns focus to the preview", async () => {
			const onSubmit = vi.fn();
			const onChange = vi.fn();
			const { container, getByTestId } = renderEditable({
				onSubmit,
				onChange,
			});

			await userEvent.tab();
			flush();

			const input = getInput(container);
			await userEvent.clear(input);
			await userEvent.type(input, "World");
			flush();

			expect(onChange).toHaveBeenLastCalledWith("World");
			expect(onSubmit).not.toHaveBeenCalled();

			await userEvent.keyboard("{Enter}");
			flush();

			expect(onSubmit).toHaveBeenCalledTimes(1);
			expect(onSubmit).toHaveBeenCalledWith("World");

			const preview = getByTestId("preview");
			expect(getByTestId("root")).not.toHaveAttribute("data-editing");
			expect(preview).toHaveTextContent("World");
			// Focus is back on the preview without re-entering edit mode.
			expect(document.activeElement).toBe(preview);
		});

		it("reverts the value on Escape", async () => {
			const onCancel = vi.fn();
			const onSubmit = vi.fn();
			const { container, getByTestId } = renderEditable({
				onCancel,
				onSubmit,
			});

			await userEvent.tab();
			flush();

			const input = getInput(container);
			await userEvent.type(input, "World");
			flush();
			expect(input.value).toBe("HelloWorld");

			await userEvent.keyboard("{Escape}");
			flush();

			expect(onCancel).toHaveBeenCalledWith("Hello");
			expect(onSubmit).not.toHaveBeenCalled();
			expect(getByTestId("preview")).toHaveTextContent("Hello");
			expect(input.value).toBe("Hello");
			expect(document.activeElement).toBe(getByTestId("preview"));
		});

		it("doesn't submit on Enter when submitMode is 'blur'", async () => {
			const onSubmit = vi.fn();
			const { getByTestId } = renderEditable({
				submitMode: "blur",
				onSubmit,
			});

			await userEvent.tab();
			flush();
			await userEvent.keyboard("{Enter}");
			flush();

			expect(onSubmit).not.toHaveBeenCalled();
			expect(getByTestId("root")).toHaveAttribute("data-editing");
		});

		it("submits when focus leaves the editable with submitMode 'both'", async () => {
			const onSubmit = vi.fn();
			const { container, getByTestId, getByText } = renderEditable({
				onSubmit,
			});

			await userEvent.tab();
			flush();
			await userEvent.type(getInput(container), "!");
			flush();

			await userEvent.click(getByText("Outside"));
			flush();

			expect(onSubmit).toHaveBeenCalledWith("Hello!");
			expect(getByTestId("root")).not.toHaveAttribute("data-editing");
			// Focus isn't pulled back into the editable.
			expect(document.activeElement).toBe(getByText("Outside"));
		});

		it("cancels when focus leaves the editable with submitMode 'enter'", async () => {
			const onSubmit = vi.fn();
			const onCancel = vi.fn();
			const { container, getByTestId, getByText } = renderEditable({
				submitMode: "enter",
				onSubmit,
				onCancel,
			});

			await userEvent.tab();
			flush();
			await userEvent.type(getInput(container), "!");
			flush();

			await userEvent.click(getByText("Outside"));
			flush();

			expect(onSubmit).not.toHaveBeenCalled();
			expect(onCancel).toHaveBeenCalledWith("Hello");
			expect(getByTestId("preview")).toHaveTextContent("Hello");
		});

		it("doesn't submit when focus moves to a trigger inside the editable", async () => {
			const onSubmit = vi.fn();
			const { getByTestId, getByText } = renderEditable({ onSubmit });

			await userEvent.tab();
			flush();

			// Input -> Save trigger.
			await userEvent.tab();
			flush();

			expect(document.activeElement).toBe(getByText("Save"));
			expect(onSubmit).not.toHaveBeenCalled();
			expect(getByTestId("root")).toHaveAttribute("data-editing");

			// Save -> Cancel -> Outside: focus leaves the editable.
			await userEvent.tab();
			await userEvent.tab();
			flush();

			expect(document.activeElement).toBe(getByText("Outside"));
			expect(onSubmit).toHaveBeenCalledTimes(1);
		});

		it("submits with the submit trigger", async () => {
			const onSubmit = vi.fn();
			const { container, getByTestId, getByText } = renderEditable({
				submitMode: "none",
				onSubmit,
			});

			await userEvent.tab();
			flush();
			await userEvent.type(getInput(container), "!");
			flush();

			await userEvent.keyboard("{Enter}");
			flush();
			expect(onSubmit).not.toHaveBeenCalled();

			await userEvent.click(getByText("Save"));
			flush();

			expect(onSubmit).toHaveBeenCalledWith("Hello!");
			expect(getByTestId("preview")).toHaveTextContent("Hello!");
		});

		it("reverts with the cancel trigger", async () => {
			const onCancel = vi.fn();
			const { container, getByTestId, getByText } = renderEditable({
				onCancel,
			});

			await userEvent.tab();
			flush();
			await userEvent.type(getInput(container), "!");
			flush();

			await userEvent.click(getByText("Cancel"));
			flush();

			expect(onCancel).toHaveBeenCalledWith("Hello");
			expect(getByTestId("preview")).toHaveTextContent("Hello");
		});

		it("returns focus to the edit trigger when editing started from it", async () => {
			const { getByText } = renderEditable({ activationMode: "none" });

			const editTrigger = getByText("Edit");

			await userEvent.click(editTrigger);
			flush();
			await userEvent.keyboard("{Enter}");
			flush();

			expect(document.activeElement).toBe(editTrigger);
		});
	});

	describe("state", () => {
		it("supports a controlled value", async () => {
			const onChange = vi.fn();
			const { container, getByTestId } = renderEditable({
				value: "Fixed",
				onChange,
			});

			await userEvent.tab();
			flush();
			await userEvent.type(getInput(container), "!");
			flush();

			expect(onChange).toHaveBeenCalledWith("Fixed!");
			expect(getInput(container).value).toBe("Fixed");
			expect(getByTestId("preview")).toHaveTextContent("Fixed");
		});

		it("supports a controlled edit state", async () => {
			const onEditChange = vi.fn();
			const [edit, setEdit] = createSignal(false);

			const { container, getByTestId } = render(() => (
				<Editable.Root
					defaultValue="Hello"
					edit={edit()}
					onEditChange={(value) => {
						onEditChange(value);
						setEdit(value);
					}}
					data-testid="root"
				>
					<Editable.Preview />
					<Editable.Input />
				</Editable.Root>
			));

			expect(getByTestId("root")).not.toHaveAttribute("data-editing");

			setEdit(true);
			flush();

			expect(getByTestId("root")).toHaveAttribute("data-editing");
			expect(document.activeElement).toBe(getInput(container));

			await userEvent.keyboard("{Escape}");
			flush();

			expect(onEditChange).toHaveBeenCalledWith(false);
			expect(getByTestId("root")).not.toHaveAttribute("data-editing");
		});

		it("starts in edit mode with 'defaultEdit'", () => {
			const { container, getByTestId } = renderEditable({ defaultEdit: true });

			expect(getByTestId("root")).toHaveAttribute("data-editing");
			expect(getInput(container)).not.toHaveAttribute("hidden");
		});

		it("can't be edited when disabled", async () => {
			const { container, getByTestId, getByText } = renderEditable({
				disabled: true,
			});

			const preview = getByTestId("preview");
			expect(preview).not.toHaveAttribute("tabindex");
			expect(getInput(container)).toBeDisabled();
			expect(getByText("Edit")).toBeDisabled();

			preview.focus();
			fireEvent.click(getByText("Edit"));
			flush();

			expect(getByTestId("root")).not.toHaveAttribute("data-editing");
			expect(getByTestId("root")).toHaveAttribute("data-disabled");
		});

		it("can't be edited when read only", async () => {
			const { getByTestId, getByText } = renderEditable({ readOnly: true });

			await userEvent.click(getByText("Edit"));
			flush();

			expect(getByTestId("root")).not.toHaveAttribute("data-editing");
		});

		it("leaves edit mode when disabled while editing", async () => {
			const onEditChange = vi.fn();
			const onCancel = vi.fn();
			const [disabled, setDisabled] = createSignal(false);

			const { container, getByTestId } = render(() => (
				<div>
					<Editable.Root
						defaultValue="Hello"
						disabled={disabled()}
						submitMode="none"
						onEditChange={onEditChange}
						onCancel={onCancel}
						data-testid="root"
					>
						<Editable.Preview />
						<Editable.Input />
					</Editable.Root>
					<button type="button">Outside</button>
				</div>
			));

			await userEvent.tab();
			flush();
			await userEvent.type(getInput(container), "!");
			flush();

			expect(getByTestId("root")).toHaveAttribute("data-editing");

			setDisabled(true);
			flush();

			expect(getByTestId("root")).not.toHaveAttribute("data-editing");
			expect(onEditChange).toHaveBeenLastCalledWith(false);
			expect(onCancel).toHaveBeenCalledWith("Hello");
			expect(getInput(container).value).toBe("Hello");

			const outside = container.querySelector(
				"button:not([disabled])",
			) as HTMLElement;
			outside.focus();

			setDisabled(false);
			flush();

			// Re-enabling doesn't re-enter edit mode or steal focus.
			expect(getByTestId("root")).not.toHaveAttribute("data-editing");
			expect(document.activeElement).toBe(outside);
		});

		it.each([
			["disabled", { disabled: true, defaultEdit: true }],
			["read only", { readOnly: true, defaultEdit: true }],
			[
				"read only with a controlled edit state",
				{ readOnly: true, edit: true },
			],
		] as const)("keeps the value when mounted %s in edit mode", (_, props) => {
			const onChange = vi.fn();
			const onCancel = vi.fn();

			const { container, getByTestId } = renderEditable({
				...props,
				name: "title",
				onChange,
				onCancel,
			});
			flush();

			expect(getByTestId("preview")).toHaveTextContent("Hello");
			expect(getInput(container).value).toBe("Hello");
			expect(onChange).not.toHaveBeenCalled();
			expect(onCancel).not.toHaveBeenCalled();
		});

		it("inherits the disabled state of a parent form scope", () => {
			const { container, getByTestId } = render(() => (
				<InheritedFormStateContext value={{ isDisabled: () => true }}>
					<Editable.Root defaultValue="Hello" data-testid="root">
						<Editable.Preview />
						<Editable.Input />
						<Editable.EditTrigger>Edit</Editable.EditTrigger>
					</Editable.Root>
				</InheritedFormStateContext>
			));

			expect(getByTestId("root")).toHaveAttribute("data-disabled");
			expect(getInput(container)).toBeDisabled();

			fireEvent.click(container.querySelector("button") as HTMLElement);
			flush();

			expect(getByTestId("root")).not.toHaveAttribute("data-editing");
		});
	});

	describe("forms", () => {
		it("submits the value with the owning form", async () => {
			let formData: FormData | undefined;

			const { container, getByTestId } = render(() => (
				<form
					data-testid="form"
					onSubmit={(e) => {
						e.preventDefault();
						formData = new FormData(e.currentTarget);
					}}
				>
					<Editable.Root name="title" defaultValue="Hello">
						<Editable.Preview />
						<Editable.Input />
					</Editable.Root>
				</form>
			));

			await userEvent.tab();
			flush();
			await userEvent.type(getInput(container), "!");
			await userEvent.keyboard("{Enter}");
			flush();

			// Pressing Enter to submit the editable doesn't submit the form.
			expect(formData).toBeUndefined();

			fireEvent.submit(getByTestId("form"));

			expect(formData?.get("title")).toBe("Hello!");
		});

		it("enters edit mode and focuses the input when a required empty value blocks form submission", () => {
			const onSubmit = vi.fn((e: SubmitEvent) => e.preventDefault());

			const { container, getByTestId } = render(() => (
				<form data-testid="form" onSubmit={onSubmit}>
					<Editable.Root
						name="title"
						defaultValue=""
						required
						data-testid="root"
					>
						<Editable.Preview />
						<Editable.Input />
					</Editable.Root>
				</form>
			));

			const input = getInput(container);
			expect(input).toHaveAttribute("hidden");

			(getByTestId("form") as HTMLFormElement).requestSubmit();
			flush();

			expect(onSubmit).not.toHaveBeenCalled();
			expect(getByTestId("root")).toHaveAttribute("data-editing");
			expect(input).not.toHaveAttribute("hidden");
			expect(document.activeElement).toBe(input);
		});

		it("restores the default value when the form is reset", async () => {
			const { container, getByTestId } = render(() => (
				<form data-testid="form">
					<Editable.Root defaultValue="Hello">
						<Editable.Preview data-testid="preview" />
						<Editable.Input />
					</Editable.Root>
				</form>
			));

			await userEvent.tab();
			flush();
			await userEvent.type(getInput(container), "!");
			await userEvent.keyboard("{Enter}");
			flush();

			expect(getByTestId("preview")).toHaveTextContent("Hello!");

			(getByTestId("form") as HTMLFormElement).reset();
			flush();

			expect(getByTestId("preview")).toHaveTextContent("Hello");
			expect(getInput(container).value).toBe("Hello");
		});

		it("keeps the input value in sync when the form is reset without editing", () => {
			const { container, getByTestId } = render(() => (
				<form data-testid="form">
					<Editable.Root name="title" defaultValue="Hello">
						<Editable.Preview data-testid="preview" />
						<Editable.Input />
					</Editable.Root>
				</form>
			));

			const form = getByTestId("form") as HTMLFormElement;

			form.reset();
			flush();

			expect(getByTestId("preview")).toHaveTextContent("Hello");
			expect(getInput(container).value).toBe("Hello");
			expect(new FormData(form).get("title")).toBe("Hello");
		});

		it("keeps the input value in sync when the form is reset after editing back to the default", async () => {
			const { container, getByTestId } = render(() => (
				<form data-testid="form">
					<Editable.Root name="title" defaultValue="Hello">
						<Editable.Preview data-testid="preview" />
						<Editable.Input />
					</Editable.Root>
				</form>
			));

			await userEvent.tab();
			flush();
			await userEvent.type(getInput(container), "!{Backspace}");
			await userEvent.keyboard("{Enter}");
			flush();

			const form = getByTestId("form") as HTMLFormElement;

			form.reset();
			flush();

			expect(getInput(container).value).toBe("Hello");
			expect(new FormData(form).get("title")).toBe("Hello");
		});
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<Editable.Root
					defaultValue="Hello"
					validationState="invalid"
					{...extra}
				>
					<Editable.Label {...extra}>Title</Editable.Label>
					<Editable.Area {...extra}>
						<Editable.Preview {...extra} />
						<Editable.Input {...extra} />
					</Editable.Area>
					<Editable.EditTrigger {...extra}>Edit</Editable.EditTrigger>
					<Editable.SubmitTrigger {...extra}>Save</Editable.SubmitTrigger>
					<Editable.CancelTrigger {...extra}>Cancel</Editable.CancelTrigger>
					<Editable.Description {...extra}>Description</Editable.Description>
					<Editable.ErrorMessage {...extra}>Error</Editable.ErrorMessage>
				</Editable.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(10);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	it("ignores Enter and Escape during IME composition in input and preview", () => {
		const onSubmit = vi.fn();
		const onCancel = vi.fn();

		const { getByTestId } = render(() => (
			<Editable.Root
				defaultValue="Kobalte"
				activationMode="click"
				onSubmit={onSubmit}
				onCancel={onCancel}
			>
				<Editable.Area>
					<Editable.Preview data-testid="preview" />
					<Editable.Input data-testid="input" />
				</Editable.Area>
			</Editable.Root>
		));
		flush();

		const preview = getByTestId("preview");
		const input = getByTestId("input") as HTMLInputElement;

		// Composing Enter/Space on preview should not enter edit mode.
		fireEvent.keyDown(preview, { key: "Enter", isComposing: true });
		fireEvent.keyDown(preview, { key: " ", isComposing: true });
		flush();
		expect(input).toHaveAttribute("hidden");

		// Enter edit mode normally, then test composing Enter/Escape in input.
		fireEvent.click(preview);
		flush();
		expect(input).not.toHaveAttribute("hidden");

		fireEvent.keyDown(input, { key: "Enter", isComposing: true });
		fireEvent.keyDown(input, { key: "Escape", isComposing: true });
		flush();

		expect(onSubmit).not.toHaveBeenCalled();
		expect(onCancel).not.toHaveBeenCalled();
		expect(input).not.toHaveAttribute("hidden");
	});
});
