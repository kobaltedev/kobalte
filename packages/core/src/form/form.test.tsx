import { createPointerEvent, installPointerEvent } from "@kobalte/tests";
import { fireEvent, render, within } from "@solidjs/testing-library";
import { createSignal, For, flush } from "solid-js";
import { vi } from "vitest";

import * as Checkbox from "../checkbox/index.tsx";
import * as CheckboxGroup from "../checkbox-group/index.tsx";
import * as Field from "../field/index.tsx";
import { useFieldContext } from "../field/index.tsx";
import * as Fieldset from "../fieldset/index.tsx";
import * as Select from "../select/index.tsx";
import * as TextField from "../text-field/index.tsx";
import {
	Form,
	type FormContextValue,
	type FormInvalidDetails,
	type FormValidationErrors,
	useFormContext,
} from "./index.tsx";

const FRUITS = ["apple", "banana", "cherry"];

function Email(props: { required?: boolean; name?: string }) {
	return (
		<TextField.Root name={props.name ?? "email"} required={props.required}>
			<TextField.Label>Email</TextField.Label>
			<TextField.Input data-testid="email" />
			<TextField.ErrorMessage data-testid="email-error" />
		</TextField.Root>
	);
}

function Fruits() {
	return (
		<CheckboxGroup.Root name="fruits" data-testid="fruits">
			<CheckboxGroup.Label>Fruits</CheckboxGroup.Label>
			<For each={FRUITS}>
				{(fruit) => (
					<Checkbox.Root value={fruit}>
						<Checkbox.Input data-testid={fruit} />
						<Checkbox.Label>{fruit}</Checkbox.Label>
					</Checkbox.Root>
				)}
			</For>
			<CheckboxGroup.ErrorMessage data-testid="fruits-error" />
		</CheckboxGroup.Root>
	);
}

function Color(props: { required?: boolean }) {
	return (
		<Select.Root<string>
			name="color"
			required={props.required}
			options={["Red", "Green", "Blue"]}
			placeholder="Pick a color"
			itemComponent={(itemProps) => (
				<Select.Item item={itemProps.item}>
					{itemProps.item.rawValue}
				</Select.Item>
			)}
		>
			<Select.HiddenSelect />
			<Select.Label>Color</Select.Label>
			<Select.Trigger data-testid="color-trigger">
				<Select.Value<string>>{(state) => state.selectedOption()}</Select.Value>
			</Select.Trigger>
			<Select.ErrorMessage data-testid="color-error" />
			<Select.Portal>
				<Select.Content>
					<Select.Listbox />
				</Select.Content>
			</Select.Portal>
		</Select.Root>
	);
}

async function pointerPress(el: Element) {
	fireEvent(
		el,
		createPointerEvent("pointerdown", { pointerId: 1, pointerType: "mouse" }),
	);
	await Promise.resolve();
	fireEvent(
		el,
		createPointerEvent("pointerup", { pointerId: 1, pointerType: "mouse" }),
	);
	await Promise.resolve();
}

function submit(form: HTMLFormElement) {
	form.requestSubmit();
}

async function settle() {
	flush();
	await Promise.resolve();
	flush();
}

describe("Form", () => {
	installPointerEvent();

	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it("renders a form", () => {
		const { container } = render(() => <Form data-testid="form" />);

		const form = container.querySelector("form")!;

		expect(form).toBeInstanceOf(HTMLFormElement);
		expect(form.id).toMatch(/^form-/);
		expect(form).not.toHaveAttribute("novalidate");
		expect(form).not.toHaveAttribute("data-invalid");
	});

	describe("server errors", () => {
		it("marks a TextField invalid and shows the message", () => {
			const { getByTestId, container } = render(() => (
				<Form validationErrors={{ email: "Taken" }}>
					<Email />
				</Form>
			));
			flush();

			const input = getByTestId("email");
			const error = getByTestId("email-error");

			expect(input).toHaveAttribute("aria-invalid", "true");
			expect(input.closest("[data-invalid]")).not.toBeNull();
			expect(error).toHaveTextContent("Taken");
			expect(input.getAttribute("aria-describedby")).toContain(error.id);
			expect(container.querySelector("form")).toHaveAttribute("data-invalid");
		});

		it("marks a Select invalid", () => {
			const { getByTestId } = render(() => (
				<Form validationErrors={{ color: "Not in stock" }}>
					<Color />
				</Form>
			));
			flush();

			// The trigger is a button, which doesn't support `aria-invalid`.
			expect(getByTestId("color-trigger")).toHaveAttribute("data-invalid");
			expect(getByTestId("color-error")).toHaveTextContent("Not in stock");
		});

		it("marks a CheckboxGroup and every checkbox invalid", () => {
			const { getByTestId } = render(() => (
				<Form validationErrors={{ fruits: "Pick one" }}>
					<Fruits />
				</Form>
			));
			flush();

			expect(getByTestId("fruits")).toHaveAttribute("data-invalid");
			for (const fruit of FRUITS) {
				expect(getByTestId(fruit)).toHaveAttribute("aria-invalid", "true");
			}
			expect(getByTestId("fruits-error")).toHaveTextContent("Pick one");
		});

		it("joins several messages and reaches a Field", () => {
			const { getByTestId } = render(() => (
				<Form validationErrors={{ username: ["Too short.", "Taken."] }}>
					<Field.Root name="username">
						<Field.Control data-testid="username" />
						<Field.ErrorMessage data-testid="username-error" />
					</Field.Root>
				</Form>
			));
			flush();

			expect(getByTestId("username")).toHaveAttribute("aria-invalid", "true");
			expect(getByTestId("username-error")).toHaveTextContent(
				"Too short. Taken.",
			);
		});

		it("re-applies when the validationErrors prop changes", () => {
			const [errors, setErrors] = createSignal<FormValidationErrors>({});

			const { getByTestId, queryByTestId } = render(() => (
				<Form validationErrors={errors()}>
					<Email />
				</Form>
			));
			flush();

			expect(getByTestId("email")).not.toHaveAttribute("aria-invalid");
			expect(queryByTestId("email-error")).toBeNull();

			setErrors({ email: "Taken" });
			flush();

			expect(getByTestId("email")).toHaveAttribute("aria-invalid", "true");
			expect(getByTestId("email-error")).toHaveTextContent("Taken");

			setErrors({ email: null });
			flush();

			expect(getByTestId("email")).not.toHaveAttribute("aria-invalid");
		});

		it("leaves a control without a matching name untouched", () => {
			const { getByTestId } = render(() => (
				<Form validationErrors={{ other: "Nope" }}>
					<Email />
				</Form>
			));
			flush();

			expect(getByTestId("email")).not.toHaveAttribute("aria-invalid");
		});

		it("reaches controls through a Fieldset", () => {
			const { getByTestId } = render(() => (
				<Form validationErrors={{ email: "Taken" }}>
					<Fieldset.Root>
						<Email />
					</Fieldset.Root>
				</Form>
			));
			flush();

			expect(getByTestId("email")).toHaveAttribute("aria-invalid", "true");
			expect(getByTestId("email-error")).toHaveTextContent("Taken");
		});
	});

	describe("native mode", () => {
		it("blocks an invalid submission and shows the native message", async () => {
			const onSubmit = vi.fn((e: SubmitEvent) => e.preventDefault());
			const onInvalid = vi.fn();
			const invalidListener = vi.fn();

			const { getByTestId, container } = render(() => (
				<Form onSubmit={onSubmit} onInvalid={onInvalid}>
					<Email required />
				</Form>
			));
			flush();

			const form = container.querySelector("form")!;
			const input = getByTestId("email") as HTMLInputElement;
			input.addEventListener("invalid", invalidListener);

			submit(form);
			await settle();

			expect(onSubmit).not.toHaveBeenCalled();
			expect(invalidListener).toHaveBeenCalledTimes(1);
			expect(invalidListener.mock.calls[0][0].defaultPrevented).toBe(true);
			expect(input).toHaveAttribute("aria-invalid", "true");
			expect(getByTestId("email-error")).toHaveTextContent(
				input.validationMessage,
			);
			expect(input.validationMessage).not.toBe("");
			expect(onInvalid).toHaveBeenCalledTimes(1);
			expect((onInvalid.mock.calls[0][0] as FormInvalidDetails).errors).toEqual(
				{ email: [input.validationMessage] },
			);
		});

		it("blocks resubmission with a server error until the value changes", async () => {
			vi.useFakeTimers();

			const onSubmit = vi.fn((e: SubmitEvent) => e.preventDefault());
			const onClearErrors = vi.fn();

			const { getByTestId, container } = render(() => (
				<Form
					validationErrors={{ email: "Taken" }}
					onSubmit={onSubmit}
					onClearErrors={onClearErrors}
				>
					<Email />
				</Form>
			));
			flush();

			const form = container.querySelector("form")!;
			const input = getByTestId("email") as HTMLInputElement;

			expect(input.validationMessage).toBe("Taken");

			submit(form);
			await settle();

			expect(onSubmit).not.toHaveBeenCalled();
			expect(document.activeElement).toBe(input);

			fireEvent.input(input, { target: { value: "new@example.com" } });
			vi.runAllTimers();
			flush();

			expect(onClearErrors).toHaveBeenCalledWith(["email"]);
			expect(input.validationMessage).toBe("");
			expect(input).not.toHaveAttribute("aria-invalid");

			submit(form);
			await settle();

			expect(onSubmit).toHaveBeenCalledTimes(1);
		});
	});

	describe("aria mode", () => {
		it("sets novalidate", () => {
			const { container } = render(() => <Form validationBehavior="aria" />);

			expect(container.querySelector("form")).toHaveAttribute("novalidate");
		});

		it("never blocks the submission and marks invalid controls", async () => {
			vi.useFakeTimers();

			const onSubmit = vi.fn((e: SubmitEvent) => e.preventDefault());
			const onInvalid = vi.fn();

			const { getByTestId, container } = render(() => (
				<Form
					validationBehavior="aria"
					onSubmit={onSubmit}
					onInvalid={onInvalid}
				>
					<Email required />
				</Form>
			));
			flush();

			const form = container.querySelector("form")!;
			const input = getByTestId("email") as HTMLInputElement;

			submit(form);
			flush();

			expect(onSubmit).toHaveBeenCalledTimes(1);
			expect(onInvalid).toHaveBeenCalledTimes(1);
			expect(input).toHaveAttribute("aria-invalid", "true");
			expect(document.activeElement).toBe(input);

			// Live revalidation after the first attempt.
			input.value = "me@example.com";
			fireEvent.input(input);
			vi.runAllTimers();
			flush();

			expect(input).not.toHaveAttribute("aria-invalid");
		});

		it("does not set custom validity for server errors", () => {
			const { getByTestId } = render(() => (
				<Form validationBehavior="aria" validationErrors={{ email: "Taken" }}>
					<Email />
				</Form>
			));
			flush();

			const input = getByTestId("email") as HTMLInputElement;

			expect(input.validationMessage).toBe("");
			expect(input).toHaveAttribute("aria-invalid", "true");
		});
	});

	describe("focus", () => {
		it("focuses the first invalid control in DOM order", async () => {
			const { getByTestId, container } = render(() => (
				<Form validationErrors={{ color: "Out", email: "Taken" }}>
					<Color />
					<Email />
				</Form>
			));
			flush();

			submit(container.querySelector("form")!);
			await settle();

			expect(document.activeElement).toBe(getByTestId("color-trigger"));
		});

		it("focuses the first checkbox of an invalid CheckboxGroup", async () => {
			const { getByTestId, container } = render(() => (
				<Form validationErrors={{ fruits: "Pick one" }}>
					<Fruits />
				</Form>
			));
			flush();

			submit(container.querySelector("form")!);
			await settle();

			expect(document.activeElement).toBe(getByTestId("apple"));
		});

		it("keeps focus when onInvalid prevents it", async () => {
			const onInvalid = vi.fn((details: FormInvalidDetails) => {
				details.preventDefault();
			});

			const { getByTestId, container } = render(() => (
				<Form onInvalid={onInvalid}>
					<Email required />
					<button type="submit" data-testid="submit">
						Submit
					</button>
				</Form>
			));
			flush();

			const button = getByTestId("submit");
			button.focus();

			submit(container.querySelector("form")!);
			await settle();

			expect(onInvalid).toHaveBeenCalledTimes(1);
			const details = onInvalid.mock.calls[0][0];
			expect(details.target).toBe(getByTestId("email"));
			expect(details.defaultPrevented).toBe(true);
			expect(document.activeElement).toBe(button);
		});
	});

	describe("clear on change", () => {
		it("clears only the error of the edited field", () => {
			vi.useFakeTimers();

			const onClearErrors = vi.fn();

			const { getByTestId } = render(() => (
				<Form
					validationErrors={{ email: "Taken", fruits: "Pick one" }}
					onClearErrors={onClearErrors}
				>
					<Email />
					<Fruits />
				</Form>
			));
			flush();

			const input = getByTestId("email") as HTMLInputElement;
			fireEvent.input(input, { target: { value: "x" } });
			vi.runAllTimers();
			flush();

			expect(onClearErrors).toHaveBeenCalledTimes(1);
			expect(onClearErrors).toHaveBeenCalledWith(["email"]);
			expect(input).not.toHaveAttribute("aria-invalid");
			expect(getByTestId("fruits")).toHaveAttribute("data-invalid");
		});

		it("clears the error of a Select when an option is chosen", async () => {
			vi.useFakeTimers();

			const onClearErrors = vi.fn();

			const { getByTestId } = render(() => (
				<Form validationErrors={{ color: "Out" }} onClearErrors={onClearErrors}>
					<Color />
				</Form>
			));
			flush();

			const trigger = getByTestId("color-trigger");

			await pointerPress(trigger);
			vi.runAllTimers();
			flush();

			const listbox = within(document.body).getByRole("listbox");
			const options = within(listbox).getAllByRole("option");

			await pointerPress(options[1]);
			flush();
			vi.runAllTimers();
			flush();

			expect(onClearErrors).toHaveBeenCalledWith(["color"]);
			expect(trigger).not.toHaveAttribute("data-invalid");
		});

		it("clears the error of a CheckboxGroup when a checkbox toggles", () => {
			vi.useFakeTimers();

			const onClearErrors = vi.fn();

			const { getByTestId } = render(() => (
				<Form
					validationErrors={{ fruits: "Pick one" }}
					onClearErrors={onClearErrors}
				>
					<Fruits />
				</Form>
			));
			flush();

			fireEvent.click(getByTestId("banana"));
			flush();
			vi.runAllTimers();
			flush();

			expect(onClearErrors).toHaveBeenCalledWith(["fruits"]);
			expect(getByTestId("fruits")).not.toHaveAttribute("data-invalid");
		});
	});

	it("clears every error on reset and calls onReset", async () => {
		const onReset = vi.fn();
		const onClearErrors = vi.fn();

		const { getByTestId, container } = render(() => (
			<Form
				validationErrors={{ fruits: "Pick one" }}
				onReset={onReset}
				onClearErrors={onClearErrors}
			>
				<Email required />
				<Fruits />
				<button type="reset" data-testid="reset">
					Reset
				</button>
			</Form>
		));
		flush();

		submit(container.querySelector("form")!);
		await settle();

		expect(getByTestId("email")).toHaveAttribute("aria-invalid", "true");

		fireEvent.click(getByTestId("reset"));
		flush();

		expect(onReset).toHaveBeenCalledTimes(1);
		expect(onClearErrors).toHaveBeenCalledTimes(1);
		expect([...onClearErrors.mock.calls[0][0]].sort()).toEqual([
			"email",
			"fruits",
		]);
		expect(getByTestId("email")).not.toHaveAttribute("aria-invalid");
		expect(getByTestId("fruits")).not.toHaveAttribute("data-invalid");
		expect(container.querySelector("form")).not.toHaveAttribute("data-invalid");
	});

	it("clears server errors on submit before onSubmit", async () => {
		const calls: string[] = [];
		let invalidAtSubmit: boolean | undefined;

		const { getByTestId, container } = render(() => (
			<Form
				validationBehavior="aria"
				validationErrors={{ email: "Taken" }}
				onClearErrors={(names) => calls.push(`clear:${names.join(",")}`)}
				onSubmit={(e) => {
					e.preventDefault();
					calls.push("submit");
					invalidAtSubmit = (getByTestId("email") as HTMLInputElement).validity
						.customError;
				}}
			>
				<Email />
			</Form>
		));
		flush();

		submit(container.querySelector("form")!);
		flush();

		expect(calls).toEqual(["clear:email", "submit"]);
		expect(invalidAtSubmit).toBe(false);
		expect(getByTestId("email")).not.toHaveAttribute("aria-invalid");
	});

	it("exposes the errors through useFormContext and useFieldContext", () => {
		let form!: FormContextValue;
		let fieldErrors!: () => string[];
		const onClearErrors = vi.fn();

		function ReadForm() {
			form = useFormContext();
			return null;
		}

		function ReadField() {
			fieldErrors = useFieldContext().errors;
			return null;
		}

		render(() => (
			<Form
				validationErrors={{ email: "Taken", name: ["A", "B"] }}
				onClearErrors={onClearErrors}
			>
				<ReadForm />
				<Field.Root name="email">
					<Field.Control />
					<ReadField />
				</Field.Root>
			</Form>
		));
		flush();

		expect(form.errors()).toEqual({ email: ["Taken"], name: ["A", "B"] });
		expect(form.serverErrors()).toEqual({ email: ["Taken"], name: ["A", "B"] });
		expect(form.getErrors("name")).toEqual(["A", "B"]);
		expect(form.getErrors("missing")).toEqual([]);
		expect(form.isInvalid()).toBe(true);
		expect(form.validationBehavior()).toBe("native");
		expect(fieldErrors()).toEqual(["Taken"]);

		form.clearErrors(["email"]);
		flush();

		expect(onClearErrors).toHaveBeenCalledWith(["email"]);
		expect(form.errors()).toEqual({ name: ["A", "B"] });
		expect(fieldErrors()).toEqual([]);

		form.clearErrors();
		flush();

		expect(onClearErrors).toHaveBeenLastCalledWith(["name"]);
		expect(form.isInvalid()).toBe(false);
	});

	describe("validation outside a submit attempt", () => {
		function TwoFields(props: { onInvalid?: (d: FormInvalidDetails) => void }) {
			return (
				<Form data-testid="form" onInvalid={props.onInvalid}>
					<Field.Root name="a" required>
						<Field.Control data-testid="a" />
					</Field.Root>
					<Field.Root name="b" required>
						<Field.Control data-testid="b" />
					</Field.Root>
					<button type="submit" data-testid="submit">
						Submit
					</button>
				</Form>
			);
		}

		it("does not treat input.checkValidity() as a failed submit", async () => {
			const onInvalid = vi.fn();
			let form!: FormContextValue;
			function ReadForm() {
				form = useFormContext();
				return null;
			}

			const { getByTestId } = render(() => (
				<Form onInvalid={onInvalid}>
					<ReadForm />
					<Field.Root name="a" required>
						<Field.Control data-testid="a" />
					</Field.Root>
					<Field.Root name="b">
						<Field.Control data-testid="b" />
					</Field.Root>
				</Form>
			));
			flush();

			const a = getByTestId("a") as HTMLInputElement;
			const b = getByTestId("b") as HTMLInputElement;
			b.focus();

			const event = vi.fn();
			a.addEventListener("invalid", (e) => event(e.defaultPrevented));

			expect(a.checkValidity()).toBe(false);
			await settle();

			expect(document.activeElement).toBe(b);
			expect(onInvalid).not.toHaveBeenCalled();
			expect(form.errors()).toEqual({});
			// The browser's own UI (reportValidity) is left alone.
			expect(event).toHaveBeenCalledWith(false);
		});

		it("does not treat form.checkValidity() as a failed submit", async () => {
			const onInvalid = vi.fn();
			const { getByTestId } = render(() => <TwoFields onInvalid={onInvalid} />);
			flush();

			const b = getByTestId("b") as HTMLInputElement;
			b.focus();

			expect((getByTestId("form") as HTMLFormElement).checkValidity()).toBe(
				false,
			);
			await settle();

			expect(document.activeElement).toBe(b);
			expect(onInvalid).not.toHaveBeenCalled();
		});

		it("does not treat checkValidity() in aria mode as a failed submit", async () => {
			const onInvalid = vi.fn();
			const { getByTestId, container } = render(() => (
				<Form validationBehavior="aria" onInvalid={onInvalid}>
					<Field.Root name="a" required>
						<Field.Control data-testid="a" />
					</Field.Root>
					<Field.Root name="b">
						<Field.Control data-testid="b" />
					</Field.Root>
				</Form>
			));
			flush();

			const b = getByTestId("b") as HTMLInputElement;
			b.focus();

			expect(container.querySelector("form")!.checkValidity()).toBe(false);
			await settle();

			expect(document.activeElement).toBe(b);
			expect(onInvalid).not.toHaveBeenCalled();
		});

		it("treats a submit button click as a submit attempt", async () => {
			const onInvalid = vi.fn();
			const { getByTestId } = render(() => <TwoFields onInvalid={onInvalid} />);
			flush();

			fireEvent.click(getByTestId("submit"));
			await settle();

			expect(onInvalid).toHaveBeenCalledTimes(1);
			expect(document.activeElement).toBe(getByTestId("a"));
		});

		it("treats Enter in an input as a submit attempt", async () => {
			const onInvalid = vi.fn();
			const { getByTestId } = render(() => <TwoFields onInvalid={onInvalid} />);
			flush();

			const b = getByTestId("b") as HTMLInputElement;
			b.focus();
			fireEvent.keyDown(b, { key: "Enter" });
			// jsdom has no implicit submission: run what the browser would,
			// without going through the instance's `requestSubmit`.
			HTMLFormElement.prototype.requestSubmit.call(getByTestId("form"));
			await settle();

			expect(onInvalid).toHaveBeenCalledTimes(1);
			expect(document.activeElement).toBe(getByTestId("a"));
		});

		it("calls onInvalid once when invalid events of one attempt span microtasks", async () => {
			const onInvalid = vi.fn();
			const { getByTestId } = render(() => <TwoFields onInvalid={onInvalid} />);
			flush();

			fireEvent.click(getByTestId("submit"));
			await settle();
			// A browser runs microtasks between the listeners of a user click.
			const late = new Event("invalid", { cancelable: true });
			getByTestId("b").dispatchEvent(late);
			await settle();

			expect(onInvalid).toHaveBeenCalledTimes(1);
			expect(late.defaultPrevented).toBe(true);
		});
	});

	it("throws when useFormContext is used outside a Form", () => {
		function ReadForm() {
			useFormContext();
			return null;
		}

		vi.spyOn(console, "error").mockImplementation(() => {});

		expect(() => render(() => <ReadForm />)).toThrow(/within a `Form`/);
	});
});
