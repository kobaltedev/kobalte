/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/810579b671791f1593108f62cdc1893de3a220e3/packages/@react-aria/label/test/useLabel.test.js
 * https://github.com/adobe/react-spectrum/blob/810579b671791f1593108f62cdc1893de3a220e3/packages/@react-aria/label/test/useField.test.js
 */

import { render } from "@solidjs/testing-library";
import { createSignal, flush, type ParentProps } from "solid-js";
import { vi } from "vitest";

import {
	type CreateFormControlProps,
	createFormControl,
} from "./create-form-control.tsx";
import { FormControlContext } from "./form-control-context.tsx";
import { FormControlDescription } from "./form-control-description.tsx";
import { FormControlErrorMessage } from "./form-control-error-message.tsx";
import { FormControlLabel } from "./form-control-label.tsx";
import { FormValidationContext } from "./form-validation-context.ts";
import { InheritedFormStateContext } from "./inherited-form-state-context.ts";

function FormControl(props: ParentProps<CreateFormControlProps>) {
	const { formControlContext } = createFormControl(props);

	return (
		<FormControlContext value={formControlContext}>
			{props.children}
		</FormControlContext>
	);
}

describe("createFormControl", () => {
	describe("ids", () => {
		it("should generate default ids", () => {
			const { getByText } = render(() => (
				<FormControl validationState="invalid">
					<FormControlLabel>Label</FormControlLabel>
					<FormControlDescription>Description</FormControlDescription>
					<FormControlErrorMessage>ErrorMessage</FormControlErrorMessage>
				</FormControl>
			));

			const label = getByText("Label");
			const description = getByText("Description");
			const error = getByText("ErrorMessage");

			expect(label.id).toMatch(/^.*-label$/);
			expect(description.id).toMatch(/^.*-description$/);
			expect(error.id).toMatch(/^.*-error-message$/);
		});

		it("should generate ids based on form control id", () => {
			const { getByText } = render(() => (
				<FormControl id="foo" validationState="invalid">
					<FormControlLabel>Label</FormControlLabel>
					<FormControlDescription>Description</FormControlDescription>
					<FormControlErrorMessage>ErrorMessage</FormControlErrorMessage>
				</FormControl>
			));

			const label = getByText("Label");
			const description = getByText("Description");
			const error = getByText("ErrorMessage");

			expect(label.id).toBe("foo-label");
			expect(description.id).toBe("foo-description");
			expect(error.id).toBe("foo-error-message");
		});

		it("supports custom ids", () => {
			const { getByText } = render(() => (
				<FormControl id="custom-form-control-id" validationState="invalid">
					<FormControlLabel id="custom-label-id">Label</FormControlLabel>
					<FormControlDescription id="custom-description-id">
						Description
					</FormControlDescription>
					<FormControlErrorMessage id="custom-error-message-id">
						ErrorMessage
					</FormControlErrorMessage>
				</FormControl>
			));

			const label = getByText("Label");
			const description = getByText("Description");
			const error = getByText("ErrorMessage");

			expect(label.id).toBe("custom-label-id");
			expect(description.id).toBe("custom-description-id");
			expect(error.id).toBe("custom-error-message-id");
		});

		it("should fall back to default ids when 'id' is undefined", () => {
			const { getByText } = render(() => (
				<FormControl id={undefined} validationState="invalid">
					<FormControlLabel id={undefined}>Label</FormControlLabel>
					<FormControlDescription id={undefined}>
						Description
					</FormControlDescription>
					<FormControlErrorMessage id={undefined}>
						ErrorMessage
					</FormControlErrorMessage>
				</FormControl>
			));

			const label = getByText("Label");
			const description = getByText("Description");
			const error = getByText("ErrorMessage");

			expect(label.id).toMatch(/^.*-label$/);
			expect(description.id).toMatch(/^.*-description$/);
			expect(error.id).toMatch(/^.*-error-message$/);
		});
	});

	describe("data-attributes", () => {
		it("should not have 'data-*' attributes by default", () => {
			const { getByText } = render(() => (
				<FormControl>
					<FormControlLabel>Label</FormControlLabel>
					<FormControlDescription>Description</FormControlDescription>
				</FormControl>
			));

			const label = getByText("Label");
			const description = getByText("Description");

			for (const el of [label, description]) {
				expect(el).not.toHaveAttribute("data-valid");
				expect(el).not.toHaveAttribute("data-invalid");
				expect(el).not.toHaveAttribute("data-required");
				expect(el).not.toHaveAttribute("data-disabled");
				expect(el).not.toHaveAttribute("data-readonly");
			}
		});

		it("should have 'data-valid' attribute when form control is valid", () => {
			const { getByText } = render(() => (
				<FormControl validationState="valid">
					<FormControlLabel>Label</FormControlLabel>
					<FormControlDescription>Description</FormControlDescription>
				</FormControl>
			));

			const label = getByText("Label");
			const description = getByText("Description");

			for (const el of [label, description]) {
				expect(el).toHaveAttribute("data-valid");
			}
		});

		it("should have 'data-invalid' attribute when form control is invalid", () => {
			const { getByText } = render(() => (
				<FormControl validationState="invalid">
					<FormControlLabel>Label</FormControlLabel>
					<FormControlDescription>Description</FormControlDescription>
				</FormControl>
			));

			const label = getByText("Label");
			const description = getByText("Description");

			for (const el of [label, description]) {
				expect(el).toHaveAttribute("data-invalid");
			}
		});

		it("should have 'data-required' attribute when form control is required", () => {
			const { getByText } = render(() => (
				<FormControl required>
					<FormControlLabel>Label</FormControlLabel>
					<FormControlDescription>Description</FormControlDescription>
				</FormControl>
			));

			const label = getByText("Label");
			const description = getByText("Description");

			for (const el of [label, description]) {
				expect(el).toHaveAttribute("data-required");
			}
		});

		it("should have 'data-disabled' attribute when form control is disabled", () => {
			const { getByText } = render(() => (
				<FormControl disabled>
					<FormControlLabel>Label</FormControlLabel>
					<FormControlDescription>Description</FormControlDescription>
				</FormControl>
			));

			const label = getByText("Label");
			const description = getByText("Description");

			for (const el of [label, description]) {
				expect(el).toHaveAttribute("data-disabled");
			}
		});

		it("should have 'data-readonly' attribute when form control is readonly", () => {
			const { getByText } = render(() => (
				<FormControl readOnly>
					<FormControlLabel>Label</FormControlLabel>
					<FormControlDescription>Description</FormControlDescription>
				</FormControl>
			));

			const label = getByText("Label");
			const description = getByText("Description");

			for (const el of [label, description]) {
				expect(el).toHaveAttribute("data-readonly");
			}
		});

		it("should add 'data-invalid' attribute on error message when form control is invalid", () => {
			const { getByText } = render(() => (
				<FormControl validationState="invalid">
					<FormControlErrorMessage>ErrorMessage</FormControlErrorMessage>
				</FormControl>
			));

			const error = getByText("ErrorMessage");

			expect(error).toHaveAttribute("data-invalid");
			expect(error).not.toHaveAttribute("data-required");
			expect(error).not.toHaveAttribute("data-disabled");
			expect(error).not.toHaveAttribute("data-readonly");
		});

		it("should add 'data-required' attribute on error message when form control is invalid", () => {
			const { getByText } = render(() => (
				<FormControl validationState="invalid" required>
					<FormControlErrorMessage>ErrorMessage</FormControlErrorMessage>
				</FormControl>
			));

			const error = getByText("ErrorMessage");

			expect(error).toHaveAttribute("data-required");
		});

		it("should add 'data-disabled' attribute on error message when form control is invalid", () => {
			const { getByText } = render(() => (
				<FormControl validationState="invalid" disabled>
					<FormControlErrorMessage>ErrorMessage</FormControlErrorMessage>
				</FormControl>
			));

			const error = getByText("ErrorMessage");

			expect(error).toHaveAttribute("data-disabled");
		});

		it("should add 'data-readonly' attribute on error message when form control is invalid", () => {
			const { getByText } = render(() => (
				<FormControl validationState="invalid" readOnly>
					<FormControlErrorMessage>ErrorMessage</FormControlErrorMessage>
				</FormControl>
			));

			const error = getByText("ErrorMessage");

			expect(error).toHaveAttribute("data-readonly");
		});
	});

	describe("error message live region", () => {
		it("renders the error message as an alert", () => {
			const { getByText } = render(() => (
				<FormControl validationState="invalid">
					<FormControlErrorMessage>ErrorMessage</FormControlErrorMessage>
				</FormControl>
			));

			expect(getByText("ErrorMessage")).toHaveAttribute("role", "alert");
		});

		it("lets a custom role override the alert role", () => {
			const { getByText } = render(() => (
				<FormControl validationState="invalid">
					<FormControlErrorMessage role="status">
						ErrorMessage
					</FormControlErrorMessage>
				</FormControl>
			));

			expect(getByText("ErrorMessage")).toHaveAttribute("role", "status");
		});

		it("does not log STRICT_READ_UNTRACKED when validationState is reactive", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			const [invalid, setInvalid] = createSignal(false);

			render(() => (
				<FormControl validationState={invalid() ? "invalid" : "valid"}>
					<FormControlErrorMessage>ErrorMessage</FormControlErrorMessage>
				</FormControl>
			));

			setInvalid(true);
			flush();

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
			warn.mockRestore();
		});
	});

	describe("without a Form", () => {
		it("keeps the base validation state and has no errors", () => {
			const [state, setState] = createSignal<"valid" | "invalid" | undefined>(
				"valid",
			);
			let context!: ReturnType<typeof createFormControl>["formControlContext"];

			function Probe() {
				const result = createFormControl({
					name: "email",
					validationState: state,
				});
				context = result.formControlContext;
				return null;
			}

			render(() => <Probe />);

			expect(context.validationState()).toBe("valid");
			expect(context.dataset()["data-valid"]).toBe("");
			expect(context.dataset()["data-invalid"]).toBeUndefined();
			expect(context.errors()).toEqual([]);

			setState("invalid");
			flush();

			expect(context.validationState()).toBe("invalid");
			expect(context.dataset()["data-invalid"]).toBe("");
			expect(context.errors()).toEqual([]);
		});
	});

	describe("inherited form state", () => {
		it("ORs an inherited readOnly into the control", () => {
			const [readOnly, setReadOnly] = createSignal(true);
			const { getByText } = render(() => (
				<InheritedFormStateContext
					value={{ isDisabled: () => false, isReadOnly: readOnly }}
				>
					<FormControl>
						<FormControlLabel>Label</FormControlLabel>
					</FormControl>
				</InheritedFormStateContext>
			));
			flush();

			expect(getByText("Label")).toHaveAttribute("data-readonly");

			setReadOnly(false);
			flush();
			expect(getByText("Label")).not.toHaveAttribute("data-readonly");
		});

		it("keeps the control's own readOnly when the inherited state has none", () => {
			const { getByText } = render(() => (
				<InheritedFormStateContext value={{ isDisabled: () => false }}>
					<FormControl readOnly>
						<FormControlLabel>Label</FormControlLabel>
					</FormControl>
				</InheritedFormStateContext>
			));
			flush();

			expect(getByText("Label")).toHaveAttribute("data-readonly");
		});
	});
});

describe("createFormControl function-spread props", () => {
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<FormControl validationState="invalid" {...extra}>
					<FormControlLabel {...extra}>Label</FormControlLabel>
					<FormControlDescription {...extra}>
						Description
					</FormControlDescription>
					<FormControlErrorMessage {...extra}>Error</FormControlErrorMessage>
				</FormControl>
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

	describe("form registration", () => {
		it("registers with the form and unregisters on unmount, even when the form's unregister writes state", () => {
			// Solid 2.0.5 throws REACTIVE_WRITE_IN_OWNED_SCOPE for a write inside
			// `onCleanup`, so the unregister must run somewhere writes are allowed.
			const [names, setNames] = createSignal<string[]>([]);
			const [show, setShow] = createSignal(true);

			render(() => (
				<FormValidationContext
					value={{
						validationBehavior: () => "aria",
						getErrors: () => [],
						registerControl: (entry) => {
							setNames((prev) => [...prev, entry.name()!]);
							return () =>
								setNames((prev) => prev.filter((n) => n !== entry.name()));
						},
					}}
				>
					{show() && <FormControl name="email">field</FormControl>}
				</FormValidationContext>
			));
			flush();

			expect(names()).toEqual(["email"]);

			expect(() => {
				setShow(false);
				flush();
			}).not.toThrow();
			expect(names()).toEqual([]);
		});
	});
});
