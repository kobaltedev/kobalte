import { render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";

import * as Field from "./index.tsx";

describe("Field", () => {
	it("renders a group with an input control", () => {
		const { getByRole, getByTestId } = render(() => (
			<Field.Root>
				<Field.Control data-testid="control" />
			</Field.Root>
		));

		const root = getByRole("group");
		const control = getByTestId("control");

		expect(root.tagName).toBe("DIV");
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
		const { getByTestId, getByText, getByRole } = render(() => (
			<Field.Root validationState="invalid">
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
		expect(getByRole("group")).toHaveAttribute("data-invalid");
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
		const { getByTestId, getByRole } = render(() => (
			<Field.Root required disabled readOnly>
				<Field.Control data-testid="control" />
			</Field.Root>
		));

		const control = getByTestId("control");
		const root = getByRole("group");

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
