import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import { Form, useFormContext } from "../form/index.tsx";
import type { FieldValidityState } from "./index.tsx";
import * as Field from "./index.tsx";

describe("Field", () => {
	it("renders a root container with an input control and no unnamed group role", () => {
		const { getByTestId } = render(() => (
			<Field.Root data-testid="root">
				<Field.Control data-testid="control" />
			</Field.Root>
		));

		const root = getByTestId("root");
		const control = getByTestId("control");

		expect(root.tagName).toBe("DIV");
		expect(root).not.toHaveAttribute("role");
		expect(control.tagName).toBe("INPUT");
		expect(root.id).toMatch(/^field-/);
		expect(control.id).toBe(`${root.id}-input`);
	});

	it("uses a custom root id to generate the part ids", () => {
		const { getByTestId, getByText } = render(() => (
			<Field.Root id="email">
				<Field.Label>Email</Field.Label>
				<Field.Control data-testid="control" />
				<Field.Description>We never share it.</Field.Description>
			</Field.Root>
		));

		expect(getByTestId("control").id).toBe("email-input");
		expect(getByText("Email").id).toBe("email-label");
		expect(getByText("We never share it.").id).toBe("email-description");
	});

	it("keeps a custom control id", () => {
		const { getByTestId, getByText } = render(() => (
			<Field.Root>
				<Field.Label>Email</Field.Label>
				<Field.Control id="custom" data-testid="control" />
			</Field.Root>
		));

		expect(getByTestId("control").id).toBe("custom");
		expect(getByText("Email")).toHaveAttribute("for", "custom");
	});

	it("labels the control", () => {
		const { getByLabelText, getByText } = render(() => (
			<Field.Root>
				<Field.Label>Email</Field.Label>
				<Field.Control />
			</Field.Root>
		));

		const control = getByLabelText("Email");
		const label = getByText("Email");

		expect(label.tagName).toBe("LABEL");
		expect(label).toHaveAttribute("for", control.id);
		expect(control).toHaveAttribute("aria-labelledby", label.id);
	});

	it("combines aria-labelledby with the label", () => {
		const { getByTestId, getByText } = render(() => (
			<Field.Root>
				<Field.Label>Email</Field.Label>
				<Field.Control aria-labelledby="extra" data-testid="control" />
			</Field.Root>
		));

		expect(getByTestId("control")).toHaveAttribute(
			"aria-labelledby",
			`extra ${getByText("Email").id}`,
		);
	});

	it("describes the control with the description", () => {
		const { getByTestId, getByText } = render(() => (
			<Field.Root>
				<Field.Control data-testid="control" />
				<Field.Description>We never share it.</Field.Description>
			</Field.Root>
		));

		expect(getByTestId("control")).toHaveAttribute(
			"aria-describedby",
			getByText("We never share it.").id,
		);
	});

	it("describes an invalid control with the description and error message", () => {
		const { getByTestId, getByText } = render(() => (
			<Field.Root validationState="invalid" data-testid="root">
				<Field.Control data-testid="control" aria-describedby="extra" />
				<Field.Description>We never share it.</Field.Description>
				<Field.ErrorMessage>An email is required.</Field.ErrorMessage>
			</Field.Root>
		));

		const control = getByTestId("control");
		const description = getByText("We never share it.");
		const errorMessage = getByText("An email is required.");

		expect(control).toHaveAttribute("aria-invalid", "true");
		expect(control).toHaveAttribute("data-invalid");
		expect(getByTestId("root")).toHaveAttribute("data-invalid");
		expect(control).toHaveAttribute(
			"aria-describedby",
			`${description.id} ${errorMessage.id} extra`,
		);
	});

	it("hides the error message while valid", () => {
		const [state, setState] = createSignal<"valid" | "invalid">("valid");

		const { getByTestId, queryByText } = render(() => (
			<Field.Root validationState={state()}>
				<Field.Control data-testid="control" />
				<Field.ErrorMessage>An email is required.</Field.ErrorMessage>
			</Field.Root>
		));

		expect(queryByText("An email is required.")).toBeNull();
		expect(getByTestId("control")).not.toHaveAttribute("aria-invalid");
		expect(getByTestId("control")).toHaveAttribute("data-valid");

		setState("invalid");
		flush();

		expect(queryByText("An email is required.")).not.toBeNull();
		expect(getByTestId("control")).toHaveAttribute("aria-invalid", "true");
	});

	it("forwards required, disabled and readOnly to the control", () => {
		const { getByTestId } = render(() => (
			<Field.Root required disabled readOnly data-testid="root">
				<Field.Control data-testid="control" />
			</Field.Root>
		));

		const control = getByTestId("control");
		const root = getByTestId("root");

		expect(control).toBeRequired();
		expect(control).toBeDisabled();
		expect(control).toHaveAttribute("readonly");
		expect(control).toHaveAttribute("aria-required", "true");
		expect(control).toHaveAttribute("aria-disabled", "true");
		expect(control).toHaveAttribute("aria-readonly", "true");
		expect(root).toHaveAttribute("data-required");
		expect(root).toHaveAttribute("data-disabled");
		expect(root).toHaveAttribute("data-readonly");
	});

	it("updates disabled reactively", () => {
		const [disabled, setDisabled] = createSignal(false);

		const { getByTestId } = render(() => (
			<Field.Root disabled={disabled()}>
				<Field.Control data-testid="control" />
			</Field.Root>
		));

		expect(getByTestId("control")).not.toBeDisabled();

		setDisabled(true);
		flush();

		expect(getByTestId("control")).toBeDisabled();
	});

	it("renders another element with the as prop", () => {
		const { getByLabelText } = render(() => (
			<Field.Root>
				<Field.Label>Bio</Field.Label>
				<Field.Control as="textarea" />
			</Field.Root>
		));

		expect(getByLabelText("Bio").tagName).toBe("TEXTAREA");
	});

	it("submits the control value under the field name", () => {
		let form: HTMLFormElement | undefined;

		render(() => (
			<form ref={form}>
				<Field.Root name="email">
					<Field.Control value="me@example.com" />
				</Field.Root>
			</form>
		));

		expect(new FormData(form).get("email")).toBe("me@example.com");
	});

	it("does not submit a disabled control", () => {
		let form: HTMLFormElement | undefined;

		render(() => (
			<form ref={form}>
				<Field.Root name="email" disabled>
					<Field.Control value="me@example.com" />
				</Field.Root>
			</form>
		));

		expect(new FormData(form).get("email")).toBeNull();
	});
});

describe("Field native constraint messages", () => {
	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	function validate(el: HTMLElement) {
		(el as HTMLInputElement).checkValidity();
		flush();
	}

	it("shows a matched message only after validation, with the browser message", () => {
		const { getByTestId, queryByRole } = render(() => (
			<form>
				<Field.Root required>
					<Field.Control data-testid="control" />
					<Field.ErrorMessage match="valueMissing" />
				</Field.Root>
			</form>
		));
		flush();

		const control = getByTestId("control") as HTMLInputElement;

		expect(queryByRole("alert")).toBeNull();
		expect(control).not.toHaveAttribute("aria-invalid");

		validate(control);

		const message = queryByRole("alert")!;
		expect(message).not.toBeNull();
		expect(message).toHaveTextContent(control.validationMessage);
		expect(control.validationMessage).not.toBe("");
		expect(control).toHaveAttribute("aria-invalid", "true");
		expect(control.getAttribute("aria-describedby")).toContain(message.id);
	});

	it("shows a matched message after a Form submit", async () => {
		const { getByTestId, getByText, container } = render(() => (
			<Form>
				<Field.Root name="email" required>
					<Field.Control data-testid="control" />
					<Field.ErrorMessage match="valueMissing">
						Required.
					</Field.ErrorMessage>
				</Field.Root>
			</Form>
		));
		flush();

		container.querySelector("form")!.requestSubmit();
		flush();
		await Promise.resolve();
		flush();

		expect(getByText("Required.")).toHaveAttribute("role", "alert");
		expect(document.activeElement).toBe(getByTestId("control"));
	});

	it("selects the message of the failing constraint", () => {
		const { getByTestId, queryByText } = render(() => (
			<form>
				<Field.Root>
					<Field.Control type="email" minlength={10} data-testid="control" />
					<Field.ErrorMessage match="typeMismatch">
						Not an email.
					</Field.ErrorMessage>
					<Field.ErrorMessage match="tooShort">Too short.</Field.ErrorMessage>
				</Field.Root>
			</form>
		));
		flush();

		const control = getByTestId("control") as HTMLInputElement;

		fireEvent.input(control, { target: { value: "nope" } });
		validate(control);

		expect(queryByText("Not an email.")).not.toBeNull();
		expect(queryByText("Too short.")).toBeNull();
	});

	it("runs a custom matcher as a constraint", () => {
		const { getByTestId, queryByText } = render(() => (
			<form>
				<Field.Root>
					<Field.Control data-testid="control" />
					<Field.ErrorMessage match={(value) => value === "admin"}>
						Reserved name.
					</Field.ErrorMessage>
				</Field.Root>
			</form>
		));
		flush();

		const control = getByTestId("control") as HTMLInputElement;

		expect(control.validity.customError).toBe(false);

		fireEvent.input(control, { target: { value: "admin" } });
		flush();

		expect(control.validity.customError).toBe(true);
		expect(queryByText("Reserved name.")).toBeNull();

		validate(control);

		expect(queryByText("Reserved name.")).not.toBeNull();
		expect(control).toHaveAttribute("aria-invalid", "true");

		fireEvent.input(control, { target: { value: "alice" } });
		flush();

		expect(control.validity.customError).toBe(false);
		expect(queryByText("Reserved name.")).toBeNull();
		expect(control).not.toHaveAttribute("aria-invalid");
	});

	it("warns when a custom matcher has no children", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

		render(() => (
			<Field.Root>
				<Field.Control />
				<Field.ErrorMessage match={() => false} />
			</Field.Root>
		));

		expect(warn).toHaveBeenCalledWith(
			expect.stringContaining("needs children"),
		);
	});

	it("describes the control with every matched message", () => {
		const { getByTestId, getByText } = render(() => (
			<form>
				<Field.Root>
					<Field.Control type="email" minlength={10} data-testid="control" />
					<Field.ErrorMessage match="typeMismatch">
						Not an email.
					</Field.ErrorMessage>
					<Field.ErrorMessage match="tooShort">Too short.</Field.ErrorMessage>
					<Field.ErrorMessage match={(value) => value.startsWith("x")}>
						No x.
					</Field.ErrorMessage>
				</Field.Root>
			</form>
		));
		flush();

		const control = getByTestId("control") as HTMLInputElement;

		fireEvent.input(control, { target: { value: "xyz" } });
		validate(control);

		const describedBy = control.getAttribute("aria-describedby")!.split(" ");

		expect(describedBy).toContain(getByText("Not an email.").id);
		expect(describedBy).toContain(getByText("No x.").id);
	});

	it("passes the validity to Field.Validity", () => {
		const states: Array<FieldValidityState["validity"]> = [];
		let state!: FieldValidityState;

		const { getByTestId } = render(() => (
			<form>
				<Field.Root required>
					<Field.Control data-testid="control" />
					<Field.Validity>
						{(s) => {
							state = s;
							return (
								<span data-testid="valid">{String(s.validity?.valid)}</span>
							);
						}}
					</Field.Validity>
				</Field.Root>
			</form>
		));
		flush();

		states.push(state.validity);
		expect(state.validity).toBeUndefined();
		expect(getByTestId("valid")).toHaveTextContent("undefined");

		validate(getByTestId("control"));

		expect(state.validity?.valueMissing).toBe(true);
		expect(state.validity?.valid).toBe(false);
		expect(state.validationMessage).not.toBe("");
		expect(state.validationState).toBe("invalid");
		expect(state.errors).toEqual([]);
		expect(getByTestId("valid")).toHaveTextContent("false");
	});

	it("leaves a plain field unchanged after an invalid event", () => {
		const { getByTestId } = render(() => (
			<form>
				<Field.Root required data-testid="root">
					<Field.Control data-testid="control" />
					<Field.ErrorMessage>Required.</Field.ErrorMessage>
				</Field.Root>
			</form>
		));
		flush();

		const control = getByTestId("control");
		const invalid = vi.fn();
		control.addEventListener("invalid", invalid);

		validate(control);

		expect(invalid.mock.calls[0][0].defaultPrevented).toBe(false);
		expect(control).not.toHaveAttribute("data-invalid");
		expect(control).not.toHaveAttribute("aria-invalid");
		expect(getByTestId("root")).not.toHaveAttribute("data-invalid");
	});

	it("clears the validity on reset", () => {
		vi.useFakeTimers();

		let form!: HTMLFormElement;

		const { getByTestId, queryByRole } = render(() => (
			<form ref={form}>
				<Field.Root required>
					<Field.Control data-testid="control" />
					<Field.ErrorMessage match="valueMissing">
						Required.
					</Field.ErrorMessage>
				</Field.Root>
			</form>
		));
		flush();

		const control = getByTestId("control");

		validate(control);
		expect(queryByRole("alert")).not.toBeNull();

		form.reset();
		flush();
		vi.runAllTimers();
		flush();

		expect(queryByRole("alert")).toBeNull();
		expect(control).not.toHaveAttribute("aria-invalid");
	});

	it("re-runs a custom matcher when another field of the form changes", async () => {
		const onSubmit = vi.fn((e: SubmitEvent) => e.preventDefault());

		const { getByTestId, queryByText, container } = render(() => (
			<Form onSubmit={onSubmit}>
				<Field.Root name="password">
					<Field.Control data-testid="password" />
				</Field.Root>
				<Field.Root name="confirm">
					<Field.Control data-testid="confirm" />
					<Field.ErrorMessage match={(v, fd) => v !== fd?.get("password")}>
						Mismatch
					</Field.ErrorMessage>
				</Field.Root>
			</Form>
		));
		flush();

		const password = getByTestId("password") as HTMLInputElement;
		const confirm = getByTestId("confirm") as HTMLInputElement;

		fireEvent.input(confirm, { target: { value: "abc" } });
		fireEvent.input(password, { target: { value: "abc" } });
		flush();

		expect(confirm.validity.customError).toBe(false);

		container.querySelector("form")!.requestSubmit();
		flush();
		await Promise.resolve();
		flush();

		expect(onSubmit).toHaveBeenCalledTimes(1);
		expect(queryByText("Mismatch")).toBeNull();

		// The reverse: a confirm that matched goes stale when the password changes.
		fireEvent.input(password, { target: { value: "abcd" } });
		flush();

		expect(confirm.validity.customError).toBe(true);
	});

	it("does not leak a placeholder message from a custom matcher", async () => {
		let errors!: () => Record<string, string[]>;
		function ReadForm() {
			errors = useFormContext().errors;
			return null;
		}

		const { getAllByRole, container } = render(() => (
			<Form validationBehavior="aria">
				<ReadForm />
				<Field.Root name="pw">
					<Field.Control data-testid="control" value="x" />
					<Field.ErrorMessage match={(v) => v.length < 3}>
						Too short
					</Field.ErrorMessage>
					<Field.ErrorMessage data-testid="generic" />
				</Field.Root>
			</Form>
		));
		flush();

		container.querySelector("form")!.requestSubmit();
		flush();
		await Promise.resolve();
		flush();

		const texts = getAllByRole("alert").map((el) => el.textContent);
		expect(texts).toContain("Too short");
		expect(texts.join(" ")).not.toContain("Invalid");
		expect(errors()).toEqual({});
	});
});
