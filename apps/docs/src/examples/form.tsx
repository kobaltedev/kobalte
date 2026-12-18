import { Checkbox } from "@kobalte/core/checkbox";
import { CheckboxGroup } from "@kobalte/core/checkbox-group";
import { Field } from "@kobalte/core/field";
import { Form, type FormValidationErrors } from "@kobalte/core/form";
import { TextField } from "@kobalte/core/text-field";
import { createSignal, For } from "solid-js";
import style from "./form.module.css";

export function BasicExample() {
	const [errors, setErrors] = createSignal<FormValidationErrors>({});

	const onSubmit = (e: SubmitEvent) => {
		e.preventDefault();
		const data = new FormData(e.currentTarget as HTMLFormElement);

		// Pretend the server rejected the username.
		if (data.get("username") === "admin") {
			setErrors({ username: "This username is taken." });
		}
	};

	return (
		<Form class={style.form} validationErrors={errors()} onSubmit={onSubmit}>
			<TextField class={style.field} name="username" required>
				<TextField.Label class={style.label}>Username</TextField.Label>
				<TextField.Input class={style.input} />
				<TextField.Description class={style.description}>
					Try "admin".
				</TextField.Description>
				<TextField.ErrorMessage class={style.error} />
			</TextField>
			<div class={style.actions}>
				<button type="reset" class={style.button}>
					Reset
				</button>
				<button type="submit" class={style.button}>
					Submit
				</button>
			</div>
		</Form>
	);
}

const TOPPINGS = ["Cheese", "Mushrooms", "Olives"];

export function ServerErrorsExample() {
	const [errors, setErrors] = createSignal<FormValidationErrors>({});

	const onSubmit = (e: SubmitEvent) => {
		e.preventDefault();
		setErrors({
			email: "This email is already registered.",
			toppings: "Olives are out of stock.",
		});
	};

	return (
		<Form class={style.form} validationErrors={errors()} onSubmit={onSubmit}>
			<TextField class={style.field} name="email" defaultValue="me@example.com">
				<TextField.Label class={style.label}>Email</TextField.Label>
				<TextField.Input class={style.input} type="email" />
				<TextField.ErrorMessage class={style.error} />
			</TextField>
			<CheckboxGroup
				class={style.field}
				name="toppings"
				defaultValue={["Olives"]}
			>
				<CheckboxGroup.Label class={style.label}>Toppings</CheckboxGroup.Label>
				<For each={TOPPINGS}>
					{(topping) => (
						<Checkbox class={style.checkbox} value={topping}>
							<Checkbox.Input class={style["checkbox-input"]} />
							<Checkbox.Control class={style["checkbox-control"]} />
							<Checkbox.Label>{topping}</Checkbox.Label>
						</Checkbox>
					)}
				</For>
				<CheckboxGroup.ErrorMessage class={style.error} />
			</CheckboxGroup>
			<div class={style.actions}>
				<button type="submit" class={style.button}>
					Submit
				</button>
			</div>
		</Form>
	);
}

export function AriaExample() {
	const [submitted, setSubmitted] = createSignal(false);

	return (
		<Form
			class={style.form}
			validationBehavior="aria"
			onSubmit={(e) => {
				e.preventDefault();
				setSubmitted(true);
			}}
			onReset={() => setSubmitted(false)}
		>
			<TextField class={style.field} name="name" required>
				<TextField.Label class={style.label}>Name</TextField.Label>
				<TextField.Input class={style.input} />
				<TextField.ErrorMessage class={style.error} />
			</TextField>
			<div class={style.actions}>
				<button type="reset" class={style.button}>
					Reset
				</button>
				<button type="submit" class={style.button}>
					Submit
				</button>
			</div>
			<p class={style.description}>
				{submitted() ? "onSubmit was called." : "Not submitted yet."}
			</p>
		</Form>
	);
}

export function FieldMatchExample() {
	return (
		<Form class={style.form} onSubmit={(e) => e.preventDefault()}>
			<Field class={style.field} name="email" required>
				<Field.Label class={style.label}>Email</Field.Label>
				<Field.Control class={style.input} type="email" />
				<Field.ErrorMessage class={style.error} match="valueMissing">
					Please enter your email.
				</Field.ErrorMessage>
				<Field.ErrorMessage class={style.error} match="typeMismatch">
					Please enter a valid email.
				</Field.ErrorMessage>
				<Field.ErrorMessage
					class={style.error}
					match={(value) => value.endsWith("@example.com")}
				>
					Example addresses are not allowed.
				</Field.ErrorMessage>
			</Field>
			<div class={style.actions}>
				<button type="submit" class={style.button}>
					Submit
				</button>
			</div>
		</Form>
	);
}
