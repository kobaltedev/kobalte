import { NumberParser } from "@internationalized/number";
import { captureReactivityDiagnostics } from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createSignal, flush } from "solid-js";
import { expect, vi } from "vitest";
import { I18nProvider } from "../i18n/i18n-provider.tsx";
import * as NumberField from ".";

describe("NumberField", () => {
	it("can have a default value", async () => {
		const onChangeSpy = vi.fn();

		const { getByRole } = render(() => (
			<NumberField.Root defaultValue={4} onChange={onChangeSpy}>
				<NumberField.Label>Favorite Number</NumberField.Label>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(onChangeSpy).not.toHaveBeenCalled();
		expect(input.value).toBe("4");

		await userEvent.type(input, "0");

		expect(onChangeSpy).toHaveBeenCalledWith("40");
		expect(input.value).toBe("40");
	});

	it("value can be controlled", async () => {
		const onChangeSpy = vi.fn();
		const { getByRole } = render(() => (
			<NumberField.Root value={4} onChange={onChangeSpy}>
				<NumberField.Label>Favorite Number</NumberField.Label>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(onChangeSpy).not.toHaveBeenCalled();
		expect(input.value).toBe("4");

		await userEvent.type(input, "0");

		expect(onChangeSpy).toHaveBeenCalledWith("40");

		// "4" because `value` is controlled.
		expect(input.value).toBe("4");
	});

	it("syncs a controlled number input without halting reactivity", () => {
		const [count, setCount] = createSignal(0);
		const { getByRole } = render(() => (
			<>
				<NumberField.Root value="5">
					<NumberField.Input type="number" />
				</NumberField.Root>
				<output>{count()}</output>
			</>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const status = getByRole("status");
		expect(input.value).toBe("5");
		expect(input.selectionStart).toBeNull();
		expect(status).toHaveTextContent("0");

		fireEvent.input(input, { target: { value: "56" } });
		flush();
		expect(input.value).toBe("5");

		setCount(1);
		flush();
		expect(status).toHaveTextContent("1");
	});

	it("restores the caret when a controlled text input rejects an edit", () => {
		const { getByRole } = render(() => (
			<NumberField.Root value="123">
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		expect(input.type).toBe("text");
		input.value = "1423";
		input.setSelectionRange(2, 2);
		fireEvent.input(input);
		flush();

		expect(input.value).toBe("123");
		expect(input.selectionStart).toBe(2);
		expect(input.selectionEnd).toBe(2);
	});

	it("name can be controlled", async () => {
		const { getByTestId } = render(() => (
			<NumberField.Root name="favorite-number">
				<NumberField.Label>Favorite Number</NumberField.Label>
				<NumberField.HiddenInput data-testId="hidden-input" />
			</NumberField.Root>
		));

		const input = getByTestId("hidden-input") as HTMLInputElement;

		expect(input).toHaveAttribute("name", "favorite-number");
	});

	it("supports visible label", async () => {
		const { getByRole, getByText } = render(() => (
			<NumberField.Root>
				<NumberField.Label>Favorite Number</NumberField.Label>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const label = getByText("Favorite Number");

		expect(input).toHaveAttribute("aria-labelledby", label.id);
		expect(label).toBeInstanceOf(HTMLLabelElement);
		expect(label).toHaveAttribute("for", input.id);
	});

	it("supports 'aria-labelledby'", async () => {
		const { getByRole } = render(() => (
			<NumberField.Root>
				<NumberField.Input aria-labelledby="foo" />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(input).toHaveAttribute("aria-labelledby", "foo");
	});

	it("should combine 'aria-labelledby' if visible label is also provided", async () => {
		const { getByRole, getByText } = render(() => (
			<NumberField.Root>
				<NumberField.Label>Favorite Number</NumberField.Label>
				<NumberField.Input aria-labelledby="foo" />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const label = getByText("Favorite Number");

		expect(input).toHaveAttribute("aria-labelledby", `foo ${label.id}`);
	});

	it("supports 'aria-label'", async () => {
		const { getByRole } = render(() => (
			<NumberField.Root>
				<NumberField.Input aria-label="My Favorite Number" />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(input).toHaveAttribute("aria-label", "My Favorite Number");
	});

	it("should combine 'aria-labelledby' if visible label and 'aria-label' is also provided", async () => {
		const { getByRole, getByText } = render(() => (
			<NumberField.Root>
				<NumberField.Label>Favorite Number</NumberField.Label>
				<NumberField.Input aria-label="bar" aria-labelledby="foo" />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const label = getByText("Favorite Number");

		expect(input).toHaveAttribute(
			"aria-labelledby",
			`foo ${label.id} ${input.id}`,
		);
	});

	it("supports visible description", async () => {
		const { getByRole, getByText } = render(() => (
			<NumberField.Root>
				<NumberField.Input />
				<NumberField.Description>Description</NumberField.Description>
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const description = getByText("Description");

		expect(description.id).toBeDefined();
		expect(input.id).toBeDefined();
		expect(input).toHaveAttribute("aria-describedby", description.id);

		// check that generated ids are unique
		expect(description.id).not.toBe(input.id);
	});

	it("supports 'aria-describedby'", async () => {
		const { getByRole } = render(() => (
			<NumberField.Root>
				<NumberField.Input aria-describedby="foo" />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(input).toHaveAttribute("aria-describedby", "foo");
	});

	it("should combine 'aria-describedby' if visible description", async () => {
		const { getByRole, getByText } = render(() => (
			<NumberField.Root>
				<NumberField.Input aria-describedby="foo" />
				<NumberField.Description>Description</NumberField.Description>
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const description = getByText("Description");

		expect(input).toHaveAttribute("aria-describedby", `${description.id} foo`);
	});

	it("supports visible error message when invalid", async () => {
		const { getByRole, getByText } = render(() => (
			<NumberField.Root validationState="invalid">
				<NumberField.Input />
				<NumberField.ErrorMessage>ErrorMessage</NumberField.ErrorMessage>
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const errorMessage = getByText("ErrorMessage");

		expect(errorMessage.id).toBeDefined();
		expect(input.id).toBeDefined();
		expect(input).toHaveAttribute("aria-describedby", errorMessage.id);

		// check that generated ids are unique
		expect(errorMessage.id).not.toBe(input.id);
	});

	it("should not be described by error message when not invalid", async () => {
		const { getByRole } = render(() => (
			<NumberField.Root>
				<NumberField.Input />
				<NumberField.ErrorMessage>ErrorMessage</NumberField.ErrorMessage>
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(input).not.toHaveAttribute("aria-describedby");
	});

	it("should combine 'aria-describedby' if visible error message when invalid", () => {
		const { getByRole, getByText } = render(() => (
			<NumberField.Root validationState="invalid">
				<NumberField.Input aria-describedby="foo" />
				<NumberField.ErrorMessage>ErrorMessage</NumberField.ErrorMessage>
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const errorMessage = getByText("ErrorMessage");

		expect(input).toHaveAttribute("aria-describedby", `${errorMessage.id} foo`);
	});

	it("should combine 'aria-describedby' if visible description and error message when invalid", () => {
		const { getByRole, getByText } = render(() => (
			<NumberField.Root validationState="invalid">
				<NumberField.Input aria-describedby="foo" />
				<NumberField.Description>Description</NumberField.Description>
				<NumberField.ErrorMessage>ErrorMessage</NumberField.ErrorMessage>
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const description = getByText("Description");
		const errorMessage = getByText("ErrorMessage");

		expect(input).toHaveAttribute(
			"aria-describedby",
			`${description.id} ${errorMessage.id} foo`,
		);
	});

	it("should not have form control 'data-*' attributes by default", () => {
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root data-testid="NumberField">
				<NumberField.Input />
			</NumberField.Root>
		));

		const field = getByTestId("NumberField");
		const input = getByRole("spinbutton") as HTMLInputElement;

		for (const el of [field, input]) {
			expect(el).not.toHaveAttribute("data-valid");
			expect(el).not.toHaveAttribute("data-invalid");
			expect(el).not.toHaveAttribute("data-required");
			expect(el).not.toHaveAttribute("data-disabled");
			expect(el).not.toHaveAttribute("data-readonly");
		}
	});

	it("should have 'data-valid' attribute when valid", () => {
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root data-testid="NumberField" validationState="valid">
				<NumberField.Input />
			</NumberField.Root>
		));

		const field = getByTestId("NumberField");
		const input = getByRole("spinbutton") as HTMLInputElement;

		for (const el of [field, input]) {
			expect(el).toHaveAttribute("data-valid");
		}
	});

	it("should have 'data-invalid' attribute when invalid", () => {
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root data-testid="NumberField" validationState="invalid">
				<NumberField.Input />
			</NumberField.Root>
		));

		const field = getByTestId("NumberField");
		const input = getByRole("spinbutton") as HTMLInputElement;

		for (const el of [field, input]) {
			expect(el).toHaveAttribute("data-invalid");
		}
	});

	it("should have 'data-required' attribute when required", () => {
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root data-testid="NumberField" required>
				<NumberField.Input />
			</NumberField.Root>
		));

		const field = getByTestId("NumberField");
		const input = getByRole("spinbutton") as HTMLInputElement;

		for (const el of [field, input]) {
			expect(el).toHaveAttribute("data-required");
		}
	});

	it("should have 'data-disabled' attribute when disabled", () => {
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root data-testid="NumberField" disabled>
				<NumberField.Input />
			</NumberField.Root>
		));

		const field = getByTestId("NumberField");
		const input = getByRole("spinbutton") as HTMLInputElement;

		for (const el of [field, input]) {
			expect(el).toHaveAttribute("data-disabled");
		}
	});

	it("should have 'data-readonly' attribute when readonly", () => {
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root data-testid="NumberField" readOnly>
				<NumberField.Input />
			</NumberField.Root>
		));

		const field = getByTestId("NumberField");
		const input = getByRole("spinbutton") as HTMLInputElement;

		for (const el of [field, input]) {
			expect(el).toHaveAttribute("data-readonly");
		}
	});

	it("sets 'aria-invalid' on input when 'validationState=invalid'", () => {
		const { getByRole } = render(() => (
			<NumberField.Root validationState="invalid">
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(input).toHaveAttribute("aria-invalid", "true");
	});

	it("input should not have 'required', 'disabled' or 'readonly' attributes by default", () => {
		const { getByRole } = render(() => (
			<NumberField.Root>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(input).not.toHaveAttribute("required");
		expect(input).not.toHaveAttribute("disabled");
		expect(input).not.toHaveAttribute("readonly");
	});

	it("sets 'required' and 'aria-required' on input when 'isRequired' is true", () => {
		const { getByRole } = render(() => (
			<NumberField.Root required>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(input).toHaveAttribute("required");
		expect(input).toHaveAttribute("aria-required", "true");
	});

	it("sets 'disabled' and 'aria-disabled' on input when 'isDisabled' is true", () => {
		const { getByRole } = render(() => (
			<NumberField.Root disabled>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(input).toHaveAttribute("disabled");
		expect(input).toHaveAttribute("aria-disabled", "true");
	});

	it("sets 'readonly' and 'aria-readonly' on input when 'isReadOnly' is true", () => {
		const { getByRole } = render(() => (
			<NumberField.Root readOnly>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(input).toHaveAttribute("readonly");
		expect(input).toHaveAttribute("aria-readonly", "true");
	});

	it("does not change value via triggers or wheel when readOnly", () => {
		const onChange = vi.fn();
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root defaultValue={5} readOnly onChange={onChange}>
				<NumberField.Input />
				<NumberField.IncrementTrigger data-testid="inc" />
				<NumberField.DecrementTrigger data-testid="dec" />
			</NumberField.Root>
		));
		flush();
		const input = getByRole("spinbutton") as HTMLInputElement;
		const inc = getByTestId("inc");
		const dec = getByTestId("dec");
		expect(inc).toBeDisabled();
		expect(dec).toBeDisabled();
		fireEvent.click(inc);
		fireEvent.click(dec);
		input.focus();
		const wheel = new WheelEvent("wheel", { deltaY: -1, cancelable: true });
		input.dispatchEvent(wheel);
		flush();
		expect(wheel.defaultPrevented).toBe(false);
		expect(input.value).toBe("5");
		expect(onChange).not.toHaveBeenCalled();
	});

	it("does not change value via non-button triggers when disabled", () => {
		const onChange = vi.fn();
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root defaultValue={5} disabled onChange={onChange}>
				<NumberField.Input />
				<NumberField.IncrementTrigger as="div" data-testid="inc" />
				<NumberField.DecrementTrigger as="div" data-testid="dec" />
			</NumberField.Root>
		));
		flush();
		for (const id of ["inc", "dec"]) {
			fireEvent.click(getByTestId(id));
			flush();
			expect(getByRole("spinbutton")).toHaveValue("5");
		}
		expect(onChange).not.toHaveBeenCalled();
	});

	it("syncs input and hidden input", async () => {
		const { getByTestId } = render(() => (
			<NumberField.Root defaultValue={4}>
				<NumberField.Input data-testId="visible-input" />
				<NumberField.HiddenInput data-testId="hidden-input" />
			</NumberField.Root>
		));

		const input = getByTestId("visible-input") as HTMLInputElement;
		const hiddenInput = getByTestId("hidden-input") as HTMLInputElement;

		expect(input.value).toBe("4");
		expect(hiddenInput.value).toBe("4");

		await userEvent.type(input, "0");

		expect(input.value).toBe("40");
		expect(hiddenInput.value).toBe("40");
	});

	it("increments by `step` on Arrow Up", async () => {
		const { getByRole } = render(() => (
			<NumberField.Root step={4} defaultValue={0}>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		input.focus();

		fireEvent.keyDown(input, { key: "ArrowUp" });
		fireEvent.keyUp(input, { key: "ArrowUp" });
		await Promise.resolve();

		expect(input.value).toBe("4");

		fireEvent.keyDown(input, { key: "ArrowUp" });
		fireEvent.keyUp(input, { key: "ArrowUp" });
		await Promise.resolve();

		expect(input.value).toBe("8");
	});

	it("decrements by `step` on Arrow Down", async () => {
		const { getByRole } = render(() => (
			<NumberField.Root step={4} defaultValue={8}>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		input.focus();

		fireEvent.keyDown(input, { key: "ArrowDown" });
		fireEvent.keyUp(input, { key: "ArrowDown" });
		await Promise.resolve();

		expect(input.value).toBe("4");

		fireEvent.keyDown(input, { key: "ArrowDown" });
		fireEvent.keyUp(input, { key: "ArrowDown" });
		await Promise.resolve();

		expect(input.value).toBe("0");
	});

	it("increments by `largeStep` on Page Up", async () => {
		const { getByRole } = render(() => (
			<NumberField.Root step={4} defaultValue={0}>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		input.focus();

		fireEvent.keyDown(input, { key: "PageUp" });
		fireEvent.keyUp(input, { key: "PageUp" });
		await Promise.resolve();

		expect(input.value).toBe("40");

		fireEvent.keyDown(input, { key: "PageUp" });
		fireEvent.keyUp(input, { key: "PageUp" });
		await Promise.resolve();

		expect(input.value).toBe("80");
	});

	it("decrements by `largeStep` on Page Down", async () => {
		const { getByRole } = render(() => (
			<NumberField.Root step={4} defaultValue={80}>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		input.focus();

		fireEvent.keyDown(input, { key: "PageDown" });
		fireEvent.keyUp(input, { key: "PageDown" });
		await Promise.resolve();

		expect(input.value).toBe("40");

		fireEvent.keyDown(input, { key: "PageDown" });
		fireEvent.keyUp(input, { key: "PageDown" });
		await Promise.resolve();

		expect(input.value).toBe("0");
	});

	it("max on End", async () => {
		const { getByRole } = render(() => (
			<NumberField.Root maxValue={100}>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		input.focus();

		fireEvent.keyDown(input, { key: "End" });
		fireEvent.keyUp(input, { key: "End" });
		await Promise.resolve();

		expect(input.value).toBe("100");
	});

	it("min on Home", async () => {
		const { getByRole } = render(() => (
			<NumberField.Root minValue={-100}>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		input.focus();

		fireEvent.keyDown(input, { key: "Home" });
		fireEvent.keyUp(input, { key: "Home" });
		await Promise.resolve();

		expect(input.value).toBe("-100");
	});

	it("format on mount", async () => {
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root defaultValue={1000}>
				<NumberField.Input />
				<NumberField.HiddenInput data-testId="hidden-input" />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const hiddenInput = getByTestId("hidden-input") as HTMLInputElement;

		expect(input.value).toBe("1,000");
		expect(hiddenInput.value).toBe("1000");
	});

	it("format on change", async () => {
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root defaultValue={1000}>
				<NumberField.Input />
				<NumberField.HiddenInput data-testId="hidden-input" />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const hiddenInput = getByTestId("hidden-input") as HTMLInputElement;

		input.focus();

		fireEvent.keyDown(input, { key: "ArrowUp" });
		fireEvent.keyUp(input, { key: "ArrowUp" });
		await Promise.resolve();

		expect(input.value).toBe("1,001");
		expect(hiddenInput.value).toBe("1001");
	});

	it("raw value on change", async () => {
		const spy = vi.fn();

		const { getByRole } = render(() => (
			<NumberField.Root defaultValue={1000} onRawValueChange={spy}>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		input.focus();

		fireEvent.keyDown(input, { key: "ArrowUp" });
		fireEvent.keyUp(input, { key: "ArrowUp" });
		await Promise.resolve();

		expect(spy).toHaveBeenCalledWith(1001);
	});

	it("increments on increment trigger", async () => {
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root step={4} defaultValue={0}>
				<NumberField.Input />
				<NumberField.IncrementTrigger data-testId="trigger" />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const trigger = getByTestId("trigger") as HTMLButtonElement;

		expect(input.value).toBe("0");

		trigger.click();
		await Promise.resolve();

		expect(input.value).toBe("4");
	});

	it("decrements on decrement trigger", async () => {
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root step={4} defaultValue={4}>
				<NumberField.Input />
				<NumberField.DecrementTrigger data-testId="trigger" />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const trigger = getByTestId("trigger") as HTMLButtonElement;

		expect(input.value).toBe("4");

		trigger.click();
		await Promise.resolve();

		expect(input.value).toBe("0");
	});

	it("focuses input on trigger", async () => {
		const { getByRole, getByTestId } = render(() => (
			<NumberField.Root>
				<NumberField.Input />
				<NumberField.IncrementTrigger data-testId="trigger" />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const trigger = getByTestId("trigger") as HTMLButtonElement;

		trigger.click();

		expect(document.activeElement).toBe(input);
	});

	it("formats decimal value correctly for locale", async () => {
		const { getByRole } = render(() => (
			<I18nProvider locale="de">
				<NumberField.Root value={1.1}>
					<NumberField.Input />
				</NumberField.Root>
			</I18nProvider>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(input.value).toBe("1,1");
	});

	it("formats decimal rawValue correctly for locale", async () => {
		const { getByRole } = render(() => (
			<I18nProvider locale="de">
				<NumberField.Root rawValue={1.1}>
					<NumberField.Input />
				</NumberField.Root>
			</I18nProvider>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		expect(input.value).toBe("1,1");
	});

	it("increments decimal values correctly for locale", async () => {
		const { getByRole, getByTestId } = render(() => (
			<I18nProvider locale="de">
				<NumberField.Root defaultValue={1.1}>
					<NumberField.Input />
					<NumberField.IncrementTrigger data-testId="trigger" />
				</NumberField.Root>
			</I18nProvider>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const trigger = getByTestId("trigger") as HTMLButtonElement;

		trigger.click();
		await Promise.resolve();

		expect(input.value).toBe("2");
	});

	it("decrements decimal values correctly for locale", async () => {
		const { getByRole, getByTestId } = render(() => (
			<I18nProvider locale="de">
				<NumberField.Root defaultValue={1.1}>
					<NumberField.Input />
					<NumberField.DecrementTrigger data-testId="trigger" />
				</NumberField.Root>
			</I18nProvider>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;
		const trigger = getByTestId("trigger") as HTMLButtonElement;

		trigger.click();
		await Promise.resolve();

		expect(input.value).toBe("1");
	});

	it("does not revert a keystroke within the same task", () => {
		const { getByTestId } = render(() => (
			<NumberField.Root format={false}>
				<NumberField.Label>Favorite Number</NumberField.Label>
				<NumberField.Input data-testId="number-input" />
			</NumberField.Root>
		));

		const input = getByTestId("number-input") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "1" } });

		// A same-task read sees the new text instead of the previous "".
		expect(input.value).toBe("1");
	});

	it("reports raw values from outside the render body so consumers can store them", () => {
		const rawValues: number[] = [];

		const { getByRole } = render(() => {
			const [raw, setRaw] = createSignal(2);

			return (
				<NumberField.Root
					rawValue={raw()}
					onRawValueChange={(value) => {
						rawValues.push(value);
						setRaw(value);
					}}
				>
					<NumberField.Label>Favorite Number</NumberField.Label>
					<NumberField.Input />
				</NumberField.Root>
			);
		});

		const input = getByRole("spinbutton") as HTMLInputElement;

		// The initial value is reported without writing to reactive state from
		// inside the field's own scope (which throws `REACTIVE_WRITE_IN_OWNED_SCOPE`).
		flush();
		expect(rawValues).toEqual([2]);

		fireEvent.input(input, { target: { value: "7" } });
		flush();

		expect(rawValues).toEqual([2, 7]);
		expect(input.value).toBe("7");
	});

	it("hands back a number from onChange when `format` is false", async () => {
		const seen: (number | string)[] = [];

		const { getByRole } = render(() => {
			const [servings, setServings] = createSignal(2);

			return (
				<NumberField.Root
					format={false}
					value={servings()}
					onChange={(value) => {
						seen.push(value);
						setServings(value as number);
					}}
				>
					<NumberField.Label>Servings</NumberField.Label>
					<NumberField.Input />
					<NumberField.IncrementTrigger>Increment</NumberField.IncrementTrigger>
				</NumberField.Root>
			);
		});

		fireEvent.click(getByRole("button"));
		await Promise.resolve();

		// The round-trip hands a number back, so `servings()` stays a number.
		expect(seen).toEqual([3]);
		expect(seen[0]).toBeTypeOf("number");
	});

	it("reports the edited text as a string while the user is typing", () => {
		const seen: (number | string)[] = [];

		const { getByRole } = render(() => (
			<NumberField.Root
				format={false}
				defaultValue={2}
				onChange={(value) => seen.push(value)}
			>
				<NumberField.Label>Favorite Number</NumberField.Label>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "23" } });

		expect(seen).toEqual(["23"]);
		expect(seen[0]).toBeTypeOf("string");
	});

	it("keeps an empty field empty instead of committing a zero", () => {
		const onChangeSpy = vi.fn();

		const { getByRole } = render(() => (
			<NumberField.Root
				minValue={1}
				maxValue={24}
				defaultValue={2}
				onChange={onChangeSpy}
			>
				<NumberField.Label>Favorite Number</NumberField.Label>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "" } });

		// The empty state is reported as-is, not clamped to `minValue` (0).
		expect(onChangeSpy).toHaveBeenLastCalledWith("");
		expect(input.value).toBe("");

		// Once the batch completes, `aria-valuenow` is dropped with the value.
		flush();
		expect(input).not.toHaveAttribute("aria-valuenow");
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<NumberField.Root
					name="amount"
					defaultValue="1"
					validationState="invalid"
					{...extra}
				>
					<NumberField.Label {...extra}>Amount</NumberField.Label>
					<NumberField.HiddenInput {...extra} />
					<NumberField.Input {...extra} />
					<NumberField.IncrementTrigger {...extra} />
					<NumberField.DecrementTrigger {...extra} />
					<NumberField.Description {...extra}>
						Description
					</NumberField.Description>
					<NumberField.ErrorMessage {...extra}>Error</NumberField.ErrorMessage>
				</NumberField.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(8);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});

describe("NumberField form reset", () => {
	it("resets the displayed and submitted values synchronously before and after edits", () => {
		let form!: HTMLFormElement;
		let hidden!: HTMLInputElement;
		const { getByRole } = render(() => (
			<I18nProvider locale="en-US">
				<form ref={form}>
					<NumberField.Root name="amount" defaultValue={1000}>
						<NumberField.Input />
						<NumberField.HiddenInput ref={(el) => (hidden = el)} />
					</NumberField.Root>
				</form>
			</I18nProvider>
		));
		const input = getByRole("spinbutton") as HTMLInputElement;
		const expectDefaultValues = () => {
			expect(input.value).toBe("1,000");
			expect(hidden.value).toBe("1000");
			expect(new FormData(form).get("amount")).toBe("1000");
		};

		expectDefaultValues();
		form.reset();
		expectDefaultValues();

		fireEvent.input(input, { target: { value: "57" } });
		flush();
		expect(new FormData(form).get("amount")).toBe("57");

		form.reset();
		expectDefaultValues();
		flush();
		expect(input).toHaveAttribute("aria-valuenow", "1000");
		expectDefaultValues();
	});

	it("restores both inputs when a reset button resets an edited field", () => {
		let form!: HTMLFormElement;
		const { getByRole } = render(() => (
			<form ref={form}>
				<NumberField.Root name="amount" defaultValue={42}>
					<NumberField.Input />
					<NumberField.HiddenInput />
				</NumberField.Root>
				<button type="reset">Reset</button>
			</form>
		));
		const input = getByRole("spinbutton") as HTMLInputElement;
		fireEvent.input(input, { target: { value: "57" } });
		flush();
		expect(new FormData(form).get("amount")).toBe("57");

		// Simulate the browser flushing updates before resetting the controls.
		form.addEventListener("reset", () => flush(), { once: true });
		getByRole("button").click();

		expect(input.value).toBe("42");
		expect(new FormData(form).get("amount")).toBe("42");
	});

	it("uses the current format if the form resets it along with the field", () => {
		const [format, setFormat] = createSignal(true);
		let form!: HTMLFormElement;
		const { getByRole } = render(() => (
			<I18nProvider locale="en-US">
				<form ref={form}>
					<NumberField.Root name="amount" defaultValue={1000} format={format()}>
						<NumberField.Input />
						<NumberField.HiddenInput />
					</NumberField.Root>
				</form>
			</I18nProvider>
		));
		const input = getByRole("spinbutton") as HTMLInputElement;
		expect(input.value).toBe("1,000");

		form.addEventListener(
			"reset",
			() => {
				setFormat(false);
				flush();
			},
			{ once: true },
		);
		form.reset();

		expect(input.value).toBe("1000");
		expect(new FormData(form).get("amount")).toBe("1000");
	});

	it("follows a parent that accepts the reset before native controls reset", () => {
		const [value, setValue] = createSignal<number | string>(10);
		let form!: HTMLFormElement;
		const { getByRole } = render(() => (
			<form ref={form}>
				<NumberField.Root
					name="amount"
					value={value()}
					onChange={setValue}
					defaultValue={33}
				>
					<NumberField.Input />
					<NumberField.HiddenInput />
				</NumberField.Root>
			</form>
		));

		form.addEventListener("reset", () => flush(), { once: true });
		form.reset();

		const input = getByRole("spinbutton") as HTMLInputElement;
		expect(input).toHaveAttribute("aria-valuenow", "33");
		expect(input.value).toBe("33");
		expect(new FormData(form).get("amount")).toBe("33");
	});

	it("keeps the latest controlled value across a reset, including zero and empty", () => {
		const [value, setValue] = createSignal<number | string>(10);
		let form!: HTMLFormElement;
		const { getByRole } = render(() => (
			<form ref={form}>
				<NumberField.Root name="amount" value={value()} format={false}>
					<NumberField.Input />
					<NumberField.HiddenInput />
				</NumberField.Root>
			</form>
		));
		const input = getByRole("spinbutton") as HTMLInputElement;

		for (const next of [2000, 0, ""]) {
			const expectControlledValues = () => {
				expect(input.value).toBe(String(next));
				expect(new FormData(form).get("amount")).toBe(String(next));
			};

			setValue(next);
			flush();
			expectControlledValues();
			form.reset();
			expectControlledValues();
			flush();
			expectControlledValues();
		}
	});
});

describe("NumberField typing", () => {
	const setup = (
		props: NumberField.NumberFieldRootProps = {},
		locale = "en-US",
	) => {
		const utils = render(() => (
			<I18nProvider locale={locale}>
				<form>
					<NumberField.Root name="amount" {...props}>
						<NumberField.Label>Amount</NumberField.Label>
						<NumberField.Input />
						<NumberField.HiddenInput />
						<NumberField.IncrementTrigger>
							Increment
						</NumberField.IncrementTrigger>
					</NumberField.Root>
					<button type="reset">Reset</button>
				</form>
			</I18nProvider>
		));
		const input = utils.getByRole("spinbutton") as HTMLInputElement;
		const form = input.form!;

		return {
			...utils,
			input,
			submitted: () => new FormData(form).get("amount"),
			type: async (text: string) => {
				for (const char of text) {
					await userEvent.type(input, char);
					flush();
				}
			},
			commit: () => {
				fireEvent.change(input);
				flush();
			},
			// user-event fires a `change` of its own on blur.
			blockChange: () =>
				form.addEventListener("change", (e) => e.stopPropagation(), true),
		};
	};

	for (const format of [true, false]) {
		for (const text of ["1.5", "1.05", "-3", "-0.5", ".5"]) {
			it(`types "${text}" key by key with format={${format}}`, async () => {
				const onRawValueChange = vi.fn();
				const { input, type, commit, submitted } = setup({
					format,
					onRawValueChange,
				});

				await type(text);
				expect(input.value).toBe(text);
				expect(onRawValueChange).toHaveBeenLastCalledWith(Number(text));

				commit();
				expect(input.value).toBe(String(Number(text)));
				expect(submitted()).toBe(String(Number(text)));
			});
		}

		it(`types a decimal into a controlled value with format={${format}}`, async () => {
			const [value, setValue] = createSignal<string | number>("");
			const { input, type } = setup({
				format,
				get value() {
					return value();
				},
				// Hands the number back, so "1." comes back as 1.
				onChange: (next: string | number) =>
					setValue(next === "" ? "" : Number(next)),
			});

			await type("-1.05");
			expect(input.value).toBe("-1.05");
			expect(value()).toBe(-1.05);
		});

		it(`types a decimal into a controlled rawValue with format={${format}}`, async () => {
			const [raw, setRaw] = createSignal(Number.NaN);
			const { input, type } = setup({
				format,
				get rawValue() {
					return raw();
				},
				onRawValueChange: setRaw,
			});

			await type("-1.05");
			expect(input.value).toBe("-1.05");
			expect(raw()).toBe(-1.05);
		});
	}

	it("types the decimal separator of the locale and groups on commit", async () => {
		const { input, type, commit, submitted } = setup({}, "de-DE");

		await type("1234,05");
		expect(input.value).toBe("1234,05");

		commit();
		expect(input.value).toBe("1.234,05");
		expect(submitted()).toBe("1234.05");
	});

	it("keeps the typed text when a key is rejected", async () => {
		const { input, type } = setup();

		await type("1.x");
		expect(input.value).toBe("1.");

		await type("5");
		expect(input.value).toBe("1.5");
	});

	// WebKit doesn't fire `change` when the last key was rejected.
	for (const [name, leave] of [
		["blur", (input: HTMLElement) => fireEvent.blur(input)],
		["Enter", (input: HTMLElement) => fireEvent.keyUp(input, { key: "Enter" })],
	] as const) {
		it(`commits on ${name} without a change event after a rejected key`, async () => {
			for (const [text, committed, props] of [
				["1234x", "1,234", {}],
				["1.x", "1", {}],
				["-x", "", {}],
				["150x", "100", { maxValue: 100 }],
				["1.x", "1", { format: false }],
				["-x", "", { format: false }],
			] as const) {
				const { input, type, blockChange, unmount } = setup(props);
				blockChange();

				await type(text);
				expect(input.value).toBe(text.slice(0, -1));

				leave(input);
				flush();
				expect(input.value).toBe(committed);
				unmount();
			}
		});
	}

	it("commits once when both change and blur are fired", async () => {
		const onChange = vi.fn();
		const onRawValueChange = vi.fn();
		const { input, type, blockChange } = setup({
			maxValue: 1000,
			onChange,
			onRawValueChange,
		});

		await type("1234x");
		onChange.mockClear();
		onRawValueChange.mockClear();

		// No flush in between, as when a script moves the focus.
		fireEvent.change(input);
		blockChange();
		fireEvent.blur(input);
		flush();
		fireEvent.keyUp(input, { key: "Enter" });
		flush();
		expect(input.value).toBe("1,000");
		expect(onChange.mock.calls).toEqual([["1,000"]]);
		expect(onRawValueChange.mock.calls).toEqual([[1000]]);
	});

	it("forgets typed text that a parent replaced on blur", async () => {
		const onChange = vi.fn();
		const [value, setValue] = createSignal<string | number>("");
		const { input, type, blockChange } = setup({
			get value() {
				return value();
			},
			onChange: (next: string | number) => {
				onChange(next);
				setValue(next);
			},
		});
		blockChange();

		await type("1.");
		setValue(7000);
		flush();
		onChange.mockClear();
		fireEvent.blur(input);
		flush();
		expect(onChange).not.toHaveBeenCalled();

		setValue(1);
		flush();
		expect(input.value).toBe("1");
	});

	it("rejects a minus when `minValue` is not negative", async () => {
		for (const format of [true, false]) {
			const { input, type, unmount } = setup({ format, minValue: 0 });

			await type("-");
			expect(input.value).toBe("");
			unmount();
		}
	});

	it("shows the value of a parent that rejects the typed one", async () => {
		const { input, type } = setup({ value: "", onChange: () => {} });

		await type("-");
		expect(input.value).toBe("");
	});

	it("shows the value a parent sets while the user is typing", async () => {
		const [value, setValue] = createSignal<string | number>("");
		const { input, type } = setup({
			get value() {
				return value();
			},
			onChange: setValue,
		});

		await type("-");
		expect(input.value).toBe("-");
		setValue("");
		flush();
		expect(input.value).toBe("");

		await type("1.");
		setValue(7000);
		flush();
		expect(input.value).toBe("7,000");
	});

	it("steps from the typed value and formats the result", async () => {
		const { input, type, getByText } = setup();

		await type("1000");
		fireEvent.keyDown(input, { key: "ArrowUp" });
		flush();
		expect(input.value).toBe("1,001");
		fireEvent.keyDown(input, { key: "ArrowDown" });
		flush();
		expect(input.value).toBe("1,000");

		await userEvent.clear(input);
		await type("1.");
		fireEvent.click(getByText("Increment"));
		flush();
		expect(input.value).toBe("2");
	});

	it("drops the typed text on a form reset", async () => {
		const { input, type, submitted, getByText } = setup();

		await type("-");
		fireEvent.click(getByText("Reset"));
		flush();
		expect(input.value).toBe("");
		expect(submitted()).toBe("");
	});

	it("clears a lone minus on commit", async () => {
		for (const format of [true, false]) {
			const { input, type, commit, unmount } = setup({ format });

			await type("-");
			expect(input.value).toBe("-");
			commit();
			expect(input.value).toBe("");
			unmount();
		}
	});
});

describe("NumberField controlled rawValue", () => {
	it("follows a signal-driven rawValue without reactivity diagnostics", () => {
		const diagnostics = captureReactivityDiagnostics();

		try {
			const [raw, setRaw] = createSignal(1234);

			const { getByRole, getByTestId } = render(() => (
				<NumberField.Root rawValue={raw()}>
					<NumberField.Label>Favorite Number</NumberField.Label>
					<NumberField.Input />
					<NumberField.HiddenInput data-testid="hidden-input" />
				</NumberField.Root>
			));
			flush();

			const input = getByRole("spinbutton") as HTMLInputElement;
			const hiddenInput = getByTestId("hidden-input") as HTMLInputElement;

			setRaw(5678);
			flush();

			expect(input.value).toBe("5,678");
			expect(hiddenInput.value).toBe("5678");
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it.each([true, false])(
		"clears the field when rawValue becomes NaN (format: %s)",
		(format) => {
			const [raw, setRaw] = createSignal(5);

			const { getByRole, getByTestId } = render(() => (
				<NumberField.Root
					rawValue={raw()}
					onRawValueChange={setRaw}
					format={format}
				>
					<NumberField.Label>Favorite Number</NumberField.Label>
					<NumberField.Input />
					<NumberField.HiddenInput data-testid="hidden-input" />
				</NumberField.Root>
			));
			flush();

			const input = getByRole("spinbutton") as HTMLInputElement;
			const hiddenInput = getByTestId("hidden-input") as HTMLInputElement;

			setRaw(Number.NaN);
			flush();

			expect(input.value).toBe("");
			expect(hiddenInput.value).toBe("");

			setRaw(7);
			flush();

			expect(input.value).toBe("7");
			expect(hiddenInput.value).toBe("7");
		},
	);

	it("keeps a typed minus when the parent stores the NaN it reports", async () => {
		const [raw, setRaw] = createSignal(5);

		const { getByRole } = render(() => (
			<NumberField.Root rawValue={raw()} onRawValueChange={setRaw}>
				<NumberField.Label>Favorite Number</NumberField.Label>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		await userEvent.clear(input);
		await userEvent.type(input, "-");
		expect(raw()).toBeNaN();
		expect(input.value).toBe("-");

		await userEvent.type(input, "3");
		expect(raw()).toBe(-3);
		expect(input.value).toBe("-3");
	});

	it("clamps every out-of-range controlled rawValue", () => {
		const diagnostics = captureReactivityDiagnostics();

		try {
			const [raw, setRaw] = createSignal(50);

			const { getByRole, getByTestId } = render(() => (
				<NumberField.Root rawValue={raw()} maxValue={100}>
					<NumberField.Label>Favorite Number</NumberField.Label>
					<NumberField.Input />
					<NumberField.HiddenInput data-testid="hidden-input" />
				</NumberField.Root>
			));
			flush();

			const input = getByRole("spinbutton") as HTMLInputElement;
			const hiddenInput = getByTestId("hidden-input") as HTMLInputElement;

			setRaw(150);
			flush();
			expect(input.value).toBe("100");

			setRaw(2000000);
			flush();
			expect(input.value).toBe("100");
			expect(hiddenInput.value).toBe("100");
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it("clamps to a bound of 0 when the input value is committed", async () => {
		const { getByRole } = render(() => (
			<NumberField.Root defaultValue={-5} maxValue={0}>
				<NumberField.Label>Favorite Number</NumberField.Label>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton") as HTMLInputElement;

		fireEvent.input(input, { target: { value: "3" } });
		flush();
		expect(input.value).toBe("3");
		fireEvent.change(input);
		flush();

		expect(input.value).toBe("0");
	});
});

describe("NumberField aria-valuetext", () => {
	it("announces an empty uncontrolled field as empty", () => {
		const { getByRole } = render(() => (
			<NumberField.Root>
				<NumberField.Label>Amount</NumberField.Label>
				<NumberField.Input />
			</NumberField.Root>
		));

		expect(getByRole("spinbutton")).toHaveAttribute("aria-valuetext", "Empty");
	});

	it("announces an empty controlled rawValue (NaN) as empty", () => {
		const { getByRole } = render(() => (
			<NumberField.Root rawValue={Number.NaN}>
				<NumberField.Label>Amount</NumberField.Label>
				<NumberField.Input />
			</NumberField.Root>
		));

		expect(getByRole("spinbutton")).toHaveAttribute("aria-valuetext", "Empty");
	});

	it("announces a field emptied by the user as empty", async () => {
		const { getByRole } = render(() => (
			<NumberField.Root defaultValue={5}>
				<NumberField.Label>Amount</NumberField.Label>
				<NumberField.Input />
			</NumberField.Root>
		));

		const input = getByRole("spinbutton");

		expect(input).toHaveAttribute("aria-valuetext", "5");

		await userEvent.clear(input);

		expect(input).toHaveAttribute("aria-valuetext", "Empty");
	});

	it("uses the translated empty text", () => {
		const { getByRole } = render(() => (
			<NumberField.Root rawValue={Number.NaN}>
				<NumberField.Label>Amount</NumberField.Label>
				<NumberField.Input translations={{ empty: "Leer" }} />
			</NumberField.Root>
		));

		expect(getByRole("spinbutton")).toHaveAttribute("aria-valuetext", "Leer");
	});

	it("keeps a caller's textValue", () => {
		const { getByRole } = render(() => (
			<NumberField.Root rawValue={Number.NaN} textValue="no limit">
				<NumberField.Label>Amount</NumberField.Label>
				<NumberField.Input />
			</NumberField.Root>
		));

		expect(getByRole("spinbutton")).toHaveAttribute(
			"aria-valuetext",
			"no limit",
		);
	});

	it("memoizes rawValue so typing parses the input value once per change", () => {
		const parseSpy = vi.spyOn(NumberParser.prototype, "parse");

		try {
			const { getByRole } = render(() => (
				<NumberField.Root defaultValue={10}>
					<NumberField.Label>Amount</NumberField.Label>
					<NumberField.Input />
					<NumberField.HiddenInput />
				</NumberField.Root>
			));
			flush();

			const input = getByRole("spinbutton") as HTMLInputElement;
			parseSpy.mockClear();

			fireEvent.input(input, { target: { value: "123" } });
			flush();

			expect(parseSpy).toHaveBeenCalledTimes(1);
		} finally {
			parseSpy.mockRestore();
		}
	});
});
