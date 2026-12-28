import { installPointerEvent } from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createSignal, flush, OBSERVE } from "solid-js";
import { attribution } from "solid-js/attribution";
import { vi } from "vitest";

import * as PasswordInput from "../password-input/index.tsx";
import * as TextField from ".";

describe("TextField", () => {
	installPointerEvent();

	it("can have a default value", async () => {
		const onChangeSpy = vi.fn();

		const { getByRole } = render(() => (
			<TextField.Root defaultValue="cat" onChange={onChangeSpy}>
				<TextField.Label>Favorite Pet</TextField.Label>
				<TextField.Input />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(onChangeSpy).not.toHaveBeenCalled();
		expect(input.value).toBe("cat");

		await userEvent.type(input, "s");

		expect(onChangeSpy).toHaveBeenCalledWith("cats");
		expect(input.value).toBe("cats");
	});

	it("value can be controlled", async () => {
		const onChangeSpy = vi.fn();
		const { getByRole } = render(() => (
			<TextField.Root value="cat" onChange={onChangeSpy}>
				<TextField.Label>Favorite Pet</TextField.Label>
				<TextField.Input />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(onChangeSpy).not.toHaveBeenCalled();
		expect(input.value).toBe("cat");

		await userEvent.type(input, "s");

		expect(onChangeSpy).toHaveBeenCalledWith("cats");

		// "cat" because `value` is controlled.
		expect(input.value).toBe("cat");
	});

	it.each([
		["number", "spinbutton", "5", "56"],
		["email", "textbox", "a@b.com", "ab@b.com"],
	])("syncs a controlled %s input", (type, role, value, editedValue) => {
		const [count, setCount] = createSignal(0);
		const { getByRole } = render(() => (
			<>
				<TextField.Root value={value}>
					<TextField.Input type={type} />
				</TextField.Root>
				<output>{count()}</output>
			</>
		));

		const input = getByRole(role) as HTMLInputElement;
		const status = getByRole("status");
		expect(input.value).toBe(value);
		expect(input.selectionStart).toBeNull();
		expect(status).toHaveTextContent("0");

		fireEvent.input(input, { target: { value: editedValue } });
		flush();
		expect(input.value).toBe(value);

		setCount(1);
		flush();
		expect(status).toHaveTextContent("1");
	});

	it("keeps reactivity running when a controlled number input sanitizes its value", () => {
		const [value, setValue] = createSignal("5");
		const [count, setCount] = createSignal(0);
		const { getByRole } = render(() => (
			<>
				<TextField.Root value={value()}>
					<TextField.Input type="number" />
				</TextField.Root>
				<output>{count()}</output>
			</>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const status = getByRole("status");
		expect(input.value).toBe("5");
		expect(status).toHaveTextContent("0");

		setValue("12abc");
		flush();
		expect(input.value).toBe("");

		setCount(1);
		flush();
		expect(status).toHaveTextContent("1");
	});

	it("restores the caret when a controlled text input rejects an edit", () => {
		const { getByRole } = render(() => (
			<TextField.Root value="cat">
				<TextField.Input />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		input.value = "cxt";
		input.setSelectionRange(2, 2);
		fireEvent.input(input);
		flush();

		expect(input.value).toBe("cat");
		expect(input.selectionStart).toBe(2);
		expect(input.selectionEnd).toBe(2);
	});

	it("name can be controlled", async () => {
		const { getByRole } = render(() => (
			<TextField.Root name="favorite-pet">
				<TextField.Label>Favorite Pet</TextField.Label>
				<TextField.Input />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(input).toHaveAttribute("name", "favorite-pet");
	});

	it("supports visible label", async () => {
		const { getByRole, getByText } = render(() => (
			<TextField.Root>
				<TextField.Label>Favorite Pet</TextField.Label>
				<TextField.Input />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		const label = getByText("Favorite Pet");

		expect(input).toHaveAttribute("aria-labelledby", label.id);
		expect(label).toBeInstanceOf(HTMLLabelElement);
		expect(label).toHaveAttribute("for", input.id);
	});

	it("supports 'aria-labelledby'", async () => {
		const { getByRole } = render(() => (
			<TextField.Root>
				<TextField.Input aria-labelledby="foo" />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(input).toHaveAttribute("aria-labelledby", "foo");
	});

	it("should combine 'aria-labelledby' if visible label is also provided", async () => {
		const { getByRole, getByText } = render(() => (
			<TextField.Root>
				<TextField.Label>Favorite Pet</TextField.Label>
				<TextField.Input aria-labelledby="foo" />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		const label = getByText("Favorite Pet");

		expect(input).toHaveAttribute("aria-labelledby", `foo ${label.id}`);
	});

	it("supports 'aria-label'", async () => {
		const { getByRole } = render(() => (
			<TextField.Root>
				<TextField.Input aria-label="My Favorite Pet" />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(input).toHaveAttribute("aria-label", "My Favorite Pet");
	});

	it("should combine 'aria-labelledby' if visible label and 'aria-label' is also provided", async () => {
		const { getByRole, getByText } = render(() => (
			<TextField.Root>
				<TextField.Label>Favorite Pet</TextField.Label>
				<TextField.Input aria-label="bar" aria-labelledby="foo" />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		const label = getByText("Favorite Pet");

		expect(input).toHaveAttribute(
			"aria-labelledby",
			`foo ${label.id} ${input.id}`,
		);
	});

	it("supports visible description", async () => {
		const { getByRole, getByText } = render(() => (
			<TextField.Root>
				<TextField.Input />
				<TextField.Description>Description</TextField.Description>
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		const description = getByText("Description");

		expect(description.id).toBeDefined();
		expect(input.id).toBeDefined();
		expect(input).toHaveAttribute("aria-describedby", description.id);

		// check that generated ids are unique
		expect(description.id).not.toBe(input.id);
	});

	it("supports 'aria-describedby'", async () => {
		const { getByRole } = render(() => (
			<TextField.Root>
				<TextField.Input aria-describedby="foo" />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(input).toHaveAttribute("aria-describedby", "foo");
	});

	it("should combine 'aria-describedby' if visible description", async () => {
		const { getByRole, getByText } = render(() => (
			<TextField.Root>
				<TextField.Input aria-describedby="foo" />
				<TextField.Description>Description</TextField.Description>
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		const description = getByText("Description");

		expect(input).toHaveAttribute("aria-describedby", `${description.id} foo`);
	});

	it("supports visible error message when invalid", async () => {
		const { getByRole, getByText } = render(() => (
			<TextField.Root validationState="invalid">
				<TextField.Input />
				<TextField.ErrorMessage>ErrorMessage</TextField.ErrorMessage>
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		const errorMessage = getByText("ErrorMessage");

		expect(errorMessage.id).toBeDefined();
		expect(input.id).toBeDefined();
		expect(input).toHaveAttribute("aria-describedby", errorMessage.id);

		// check that generated ids are unique
		expect(errorMessage.id).not.toBe(input.id);
	});

	it("references the error message with 'aria-errormessage' when invalid", () => {
		const { getByRole, getByText } = render(() => (
			<TextField.Root validationState="invalid">
				<TextField.Input />
				<TextField.ErrorMessage>ErrorMessage</TextField.ErrorMessage>
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		const errorMessage = getByText("ErrorMessage");

		expect(input).toHaveAttribute("aria-errormessage", errorMessage.id);
	});

	it("should not have 'aria-errormessage' when not invalid", () => {
		const { getByRole } = render(() => (
			<TextField.Root>
				<TextField.Input />
				<TextField.ErrorMessage>ErrorMessage</TextField.ErrorMessage>
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(input).not.toHaveAttribute("aria-errormessage");
	});

	it("keeps an explicit 'aria-errormessage' when invalid", () => {
		const { getByRole } = render(() => (
			<TextField.Root validationState="invalid">
				<TextField.Input aria-errormessage="foo" />
				<TextField.ErrorMessage>ErrorMessage</TextField.ErrorMessage>
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(input).toHaveAttribute("aria-errormessage", "foo");
	});

	it("should not be described by error message when not invalid", async () => {
		const { getByRole } = render(() => (
			<TextField.Root>
				<TextField.Input />
				<TextField.ErrorMessage>ErrorMessage</TextField.ErrorMessage>
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(input).not.toHaveAttribute("aria-describedby");
	});

	it("should combine 'aria-describedby' if visible error message when invalid", () => {
		const { getByRole, getByText } = render(() => (
			<TextField.Root validationState="invalid">
				<TextField.Input aria-describedby="foo" />
				<TextField.ErrorMessage>ErrorMessage</TextField.ErrorMessage>
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		const errorMessage = getByText("ErrorMessage");

		expect(input).toHaveAttribute("aria-describedby", `${errorMessage.id} foo`);
	});

	it("should combine 'aria-describedby' if visible description and error message when invalid", () => {
		const { getByRole, getByText } = render(() => (
			<TextField.Root validationState="invalid">
				<TextField.Input aria-describedby="foo" />
				<TextField.Description>Description</TextField.Description>
				<TextField.ErrorMessage>ErrorMessage</TextField.ErrorMessage>
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		const description = getByText("Description");
		const errorMessage = getByText("ErrorMessage");

		expect(input).toHaveAttribute(
			"aria-describedby",
			`${description.id} ${errorMessage.id} foo`,
		);
	});

	it("should not have form control 'data-*' attributes by default", () => {
		const { getByRole, getByTestId } = render(() => (
			<TextField.Root data-testid="textfield">
				<TextField.Input />
			</TextField.Root>
		));

		const textField = getByTestId("textfield");
		const input = getByRole("textbox") as HTMLInputElement;

		for (const el of [textField, input]) {
			expect(el).not.toHaveAttribute("data-valid");
			expect(el).not.toHaveAttribute("data-invalid");
			expect(el).not.toHaveAttribute("data-required");
			expect(el).not.toHaveAttribute("data-disabled");
			expect(el).not.toHaveAttribute("data-readonly");
		}
	});

	it("should have 'data-valid' attribute when valid", () => {
		const { getByRole, getByTestId } = render(() => (
			<TextField.Root data-testid="textfield" validationState="valid">
				<TextField.Input />
			</TextField.Root>
		));

		const textField = getByTestId("textfield");
		const input = getByRole("textbox") as HTMLInputElement;

		for (const el of [textField, input]) {
			expect(el).toHaveAttribute("data-valid");
		}
	});

	it("should have 'data-invalid' attribute when invalid", () => {
		const { getByRole, getByTestId } = render(() => (
			<TextField.Root data-testid="textfield" validationState="invalid">
				<TextField.Input />
			</TextField.Root>
		));

		const textField = getByTestId("textfield");
		const input = getByRole("textbox") as HTMLInputElement;

		for (const el of [textField, input]) {
			expect(el).toHaveAttribute("data-invalid");
		}
	});

	it("should have 'data-required' attribute when required", () => {
		const { getByRole, getByTestId } = render(() => (
			<TextField.Root data-testid="textfield" required>
				<TextField.Input />
			</TextField.Root>
		));

		const textField = getByTestId("textfield");
		const input = getByRole("textbox") as HTMLInputElement;

		for (const el of [textField, input]) {
			expect(el).toHaveAttribute("data-required");
		}
	});

	it("should have 'data-disabled' attribute when disabled", () => {
		const { getByRole, getByTestId } = render(() => (
			<TextField.Root data-testid="textfield" disabled>
				<TextField.Input />
			</TextField.Root>
		));

		const textField = getByTestId("textfield");
		const input = getByRole("textbox") as HTMLInputElement;

		for (const el of [textField, input]) {
			expect(el).toHaveAttribute("data-disabled");
		}
	});

	it("should have 'data-readonly' attribute when readonly", () => {
		const { getByRole, getByTestId } = render(() => (
			<TextField.Root data-testid="textfield" readOnly>
				<TextField.Input />
			</TextField.Root>
		));

		const textField = getByTestId("textfield");
		const input = getByRole("textbox") as HTMLInputElement;

		for (const el of [textField, input]) {
			expect(el).toHaveAttribute("data-readonly");
		}
	});

	it("sets 'aria-invalid' on input when 'validationState=invalid'", () => {
		const { getByRole } = render(() => (
			<TextField.Root validationState="invalid">
				<TextField.Input />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(input).toHaveAttribute("aria-invalid", "true");
	});

	it("input should not have 'required', 'disabled' or 'readonly' attributes by default", () => {
		const { getByRole } = render(() => (
			<TextField.Root>
				<TextField.Input />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(input).not.toHaveAttribute("required");
		expect(input).not.toHaveAttribute("disabled");
		expect(input).not.toHaveAttribute("readonly");
	});

	it("sets 'required' and 'aria-required' on input when 'isRequired' is true", () => {
		const { getByRole } = render(() => (
			<TextField.Root required>
				<TextField.Input />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(input).toHaveAttribute("required");
		expect(input).toHaveAttribute("aria-required", "true");
	});

	it("sets 'disabled' and 'aria-disabled' on input when 'isDisabled' is true", () => {
		const { getByRole } = render(() => (
			<TextField.Root disabled>
				<TextField.Input />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(input).toHaveAttribute("disabled");
		expect(input).toHaveAttribute("aria-disabled", "true");
	});

	it("sets 'readonly' and 'aria-readonly' on input when 'isReadOnly' is true", () => {
		const { getByRole } = render(() => (
			<TextField.Root readOnly>
				<TextField.Input />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;

		expect(input).toHaveAttribute("readonly");
		expect(input).toHaveAttribute("aria-readonly", "true");
	});

	it("should have 'aria-multiline' set to false on textarea when 'submitOnEnter' is true", () => {
		const { getByRole } = render(() => (
			<TextField.Root>
				<TextField.TextArea submitOnEnter />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		expect(input).toHaveAttribute("aria-multiline", "false");
	});

	it("should not have 'aria-multiline' on textarea when 'submitOnEnter' is false", () => {
		const { getByRole } = render(() => (
			<TextField.Root>
				<TextField.TextArea />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		expect(input).not.toHaveAttribute("aria-multiline");
	});

	it("form is submitted when 'submitOnEnter' is true and user presses the enter key", async () => {
		const onSubmit = vi.fn();
		const { getByRole } = render(() => (
			<form onSubmit={onSubmit}>
				<TextField.Root>
					<TextField.TextArea submitOnEnter />
				</TextField.Root>
			</form>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		await userEvent.type(input, "abc{enter}");
		expect(onSubmit).toHaveBeenCalledTimes(1);
	});

	it("form is not submitted when 'submitOnEnter' is true and the user presses shift + enter at the same time", async () => {
		const onSubmit = vi.fn();

		const { getByRole } = render(() => (
			<form onSubmit={onSubmit}>
				<TextField.Root>
					<TextField.TextArea submitOnEnter />
				</TextField.Root>
			</form>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		await userEvent.type(input, "{Shift>}enter{/Shift}");
		expect(onSubmit).not.toHaveBeenCalled();
	});

	it("form is not submitted when 'submitOnEnter' is not set and user presses the enter key", async () => {
		const onSubmit = vi.fn();

		const { getByRole } = render(() => (
			<form onSubmit={onSubmit}>
				<TextField.Root>
					<TextField.TextArea />
				</TextField.Root>
			</form>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		await userEvent.type(input, "{enter}");
		expect(onSubmit).not.toHaveBeenCalled();
	});

	it("does not revert a keystroke within the same task", () => {
		const { getByTestId } = render(() => (
			<TextField.Root>
				<TextField.Label>Email</TextField.Label>
				<TextField.Input data-testid="email-input" />
			</TextField.Root>
		));

		const input = getByTestId("email-input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "a" } });

		// A same-task read sees the new text instead of the previous "".
		expect(input.value).toBe("a");

		fireEvent.input(input, { target: { value: "ab" } });

		expect(input.value).toBe("ab");
	});

	it("keeps an append when the field has a seed value", () => {
		const { getByTestId } = render(() => (
			<TextField.Root defaultValue="seed">
				<TextField.Label>Email</TextField.Label>
				<TextField.Input data-testid="email-input" />
			</TextField.Root>
		));

		const input = getByTestId("email-input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "seedX" } });

		// The append is visible for the rest of the task, not "seed".
		expect(input.value).toBe("seedX");
	});

	it("reverts a refused controlled change after the task", () => {
		const onChangeSpy = vi.fn();

		const { getByTestId } = render(() => (
			<TextField.Root value="cat" onChange={onChangeSpy}>
				<TextField.Label>Email</TextField.Label>
				<TextField.Input data-testid="email-input" />
			</TextField.Root>
		));

		const input = getByTestId("email-input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "cats" } });

		// Still WHILE nothing re-rendered, the keystroke is the source of truth…
		expect(input.value).toBe("cats");
		expect(onChangeSpy).toHaveBeenCalledWith("cats");

		// …and the existing value binding normalizes it back to the controlled
		// value once the batch completes.
		flush();
		expect(input.value).toBe("cat");
	});

	it("follows a programmatic value when controlled value starts as undefined", () => {
		const [value, setValue] = createSignal<string | undefined>(undefined);

		const { getByRole } = render(() => (
			<TextField.Root value={value()} onChange={setValue}>
				<TextField.Label>Name</TextField.Label>
				<TextField.Input />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		expect(input.value).toBe("");

		setValue("b");
		flush();
		expect(input.value).toBe("b");
	});

	it("clears input when controlled value is set to undefined", () => {
		const [value, setValue] = createSignal<string | undefined>("cat");

		const { getByRole } = render(() => (
			<TextField.Root value={value()} onChange={setValue}>
				<TextField.Label>Name</TextField.Label>
				<TextField.Input />
			</TextField.Root>
		));

		const input = getByRole("textbox") as HTMLInputElement;
		expect(input.value).toBe("cat");

		setValue(undefined);
		flush();
		expect(input.value).toBe("");
	});

	it("does not log STRICT_READ_UNTRACKED for controlled value or reactive validationState", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const [value, setValue] = createSignal<string | undefined>("a");
		const [invalid, setInvalid] = createSignal(false);

		const { getByRole, getByLabelText } = render(() => (
			<TextField.Root
				value={value()}
				onChange={setValue}
				validationState={invalid() ? "invalid" : "valid"}
			>
				<TextField.Label>Name</TextField.Label>
				<TextField.Input />
				<TextField.ErrorMessage>Required</TextField.ErrorMessage>
			</TextField.Root>
		));

		setInvalid(true);
		flush();

		const alert = getByRole("alert");
		expect(getByLabelText("Name").getAttribute("aria-describedby")).toContain(
			alert.id,
		);

		const strict = warn.mock.calls
			.map((c) => c.join(" "))
			.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

		expect(strict).toEqual([]);
		warn.mockRestore();
	});

	it("does not log STRICT_READ_UNTRACKED when props are spread from a function", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		const { getByTestId } = render(() => (
			<TextField.Root>
				<TextField.Input data-testid="input" {...extra} />
				<TextField.TextArea data-testid="textarea" {...extra} />
			</TextField.Root>
		));

		flush();

		expect(getByTestId("input").hasAttribute("data-extra")).toBe(true);
		expect(getByTestId("textarea").hasAttribute("data-extra")).toBe(true);

		const strict = warn.mock.calls
			.map((c) => c.join(" "))
			.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

		expect(strict).toEqual([]);
		warn.mockRestore();
	});

	it("falls back to default ids when 'id' is undefined", () => {
		const { getByTestId, getByRole, getByText } = render(() => (
			<TextField.Root
				id={undefined}
				data-testid="textfield"
				validationState="invalid"
			>
				<TextField.Label id={undefined}>Favorite Pet</TextField.Label>
				<TextField.Input id={undefined} />
				<TextField.Description id={undefined}>
					Description
				</TextField.Description>
				<TextField.ErrorMessage id={undefined}>
					ErrorMessage
				</TextField.ErrorMessage>
			</TextField.Root>
		));

		const root = getByTestId("textfield");
		const label = getByText("Favorite Pet");
		const input = getByRole("textbox");
		const description = getByText("Description");
		const error = getByText("ErrorMessage");

		expect(root.id).toMatch(/^textfield-/);
		expect(label.id).toBe(`${root.id}-label`);
		expect(input.id).toBe(`${root.id}-input`);
		expect(description.id).toBe(`${root.id}-description`);
		expect(error.id).toBe(`${root.id}-error-message`);
		expect(label).toHaveAttribute("for", input.id);
		expect(input).toHaveAttribute("aria-labelledby", label.id);
		expect(input).toHaveAttribute(
			"aria-describedby",
			`${description.id} ${error.id}`,
		);
	});

	it("falls back to default id on TextArea when 'id' is undefined", () => {
		const { getByTestId, getByRole } = render(() => (
			<TextField.Root id={undefined} data-testid="textfield">
				<TextField.TextArea id={undefined} />
			</TextField.Root>
		));

		const root = getByTestId("textfield");
		const textarea = getByRole("textbox");

		expect(root.id).toMatch(/^textfield-/);
		expect(textarea.id).toBe(`${root.id}-textarea`);
	});
});

describe("TextField error message", () => {
	// Relay diagnostics come from Solid's attribution engine.
	let release: (() => void) | undefined;

	afterEach(() => {
		release?.();
		release = undefined;
	});

	it("updates aria-describedby in the same flush as the validation state", () => {
		release = attribution.enable({ log: false });
		const capture = OBSERVE!.diagnostics.capture();
		const [invalid, setInvalid] = createSignal(false);

		const { getByLabelText, queryByRole } = render(() => (
			<TextField.Root validationState={invalid() ? "invalid" : "valid"}>
				<TextField.Label>Name</TextField.Label>
				<TextField.Input />
				<TextField.ErrorMessage>Required</TextField.ErrorMessage>
			</TextField.Root>
		));
		flush();

		const input = getByLabelText("Name");

		for (const value of [true, false, true]) {
			setInvalid(value);
			flush();

			const alert = queryByRole("alert");
			expect(input.getAttribute("aria-invalid")).toBe(value ? "true" : null);
			expect(input.getAttribute("aria-describedby") ?? undefined).toBe(
				alert?.id,
			);
		}

		// The DOM settles by the end of each flush with or without the fix, so
		// the assertions above can't catch the regression. Only the relay
		// diagnostic below does.
		const relays = capture
			.stop()
			.filter((event) => event.code === "EFFECT_RELAY_TEAR")
			.map((event) => event.message);

		expect(relays).toEqual([]);
	});

	it("references a force mounted error message only while invalid", () => {
		const [invalid, setInvalid] = createSignal(false);

		const { getByLabelText, getByText } = render(() => (
			<TextField.Root validationState={invalid() ? "invalid" : "valid"}>
				<TextField.Label>Name</TextField.Label>
				<TextField.Input />
				<TextField.ErrorMessage forceMount>Required</TextField.ErrorMessage>
			</TextField.Root>
		));
		flush();

		const input = getByLabelText("Name");
		const errorMessage = getByText("Required");

		expect(input).not.toHaveAttribute("aria-describedby");

		setInvalid(true);
		flush();
		expect(input).toHaveAttribute("aria-describedby", errorMessage.id);

		setInvalid(false);
		flush();
		expect(input).not.toHaveAttribute("aria-describedby");
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<TextField.Root validationState="invalid" {...extra}>
					<TextField.Label {...extra}>Name</TextField.Label>
					<TextField.Input {...extra} />
					<TextField.TextArea {...extra} />
					<TextField.Description {...extra}>Description</TextField.Description>
					<TextField.ErrorMessage {...extra}>Error</TextField.ErrorMessage>
				</TextField.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(6);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});

describe("TextField input value (#806)", () => {
	const WARNING = "overwritten by the root";
	const warnings = (warn: { mock: { calls: unknown[][] } }) =>
		warn.mock.calls.map((c) => c.join(" ")).filter((m) => m.includes(WARNING));

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("warns when a value is passed to TextField.Input, which renders empty", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const { getByRole } = render(() => (
			<TextField.Root>
				<TextField.Label>Name</TextField.Label>
				<TextField.Input value="prefilled" />
			</TextField.Root>
		));
		flush();

		expect(getByRole("textbox")).toHaveValue("");
		expect(warnings(warn)).toHaveLength(1);
	});

	it("warns when a value is passed to TextField.TextArea", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		render(() => (
			<TextField.Root>
				<TextField.TextArea value="prefilled" />
			</TextField.Root>
		));
		flush();

		expect(warnings(warn)).toHaveLength(1);
	});

	it("warns when a defaultValue is passed to TextField.Input", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		render(() => (
			<TextField.Root>
				<TextField.Input defaultValue="prefilled" />
			</TextField.Root>
		));
		flush();

		expect(warnings(warn)).toHaveLength(1);
	});

	it("warns once when a value reaches the input after mount", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const [value, setValue] = createSignal<string | undefined>(undefined);
		render(() => (
			<TextField.Root>
				<TextField.Input value={value()} />
			</TextField.Root>
		));
		flush();
		expect(warnings(warn)).toHaveLength(0);

		setValue("loaded");
		flush();
		expect(warnings(warn)).toHaveLength(1);

		setValue("changed");
		flush();
		expect(warnings(warn)).toHaveLength(1);
	});

	it("warns when a value is passed to PasswordInput.Input", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		render(() => (
			<PasswordInput.Root>
				<PasswordInput.Input value="secret" />
			</PasswordInput.Root>
		));
		flush();

		expect(warnings(warn)).toHaveLength(1);
	});

	it("does not warn when the value is set on the root", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const { getByRole } = render(() => (
			<TextField.Root value="prefilled">
				<TextField.Input />
			</TextField.Root>
		));
		flush();

		expect(getByRole("textbox")).toHaveValue("prefilled");
		expect(warnings(warn)).toHaveLength(0);
	});

	it("does not log strict-read diagnostics for a reactive value", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const [value, setValue] = createSignal<string | undefined>(undefined);
		render(() => (
			<TextField.Root>
				<TextField.Input value={value()} />
			</TextField.Root>
		));
		flush();
		setValue("loaded");
		flush();

		const messages = warn.mock.calls.map((c) => c.join(" "));
		expect(messages.filter((m) => m.includes("STRICT_READ"))).toHaveLength(0);
	});
});
