import { Field } from "@kobalte/core/field";
import { createSignal } from "solid-js";
import style from "./field.module.css";

export function BasicExample() {
	return (
		<Field class={style.field}>
			<Field.Label class={style.field__label}>Email</Field.Label>
			<Field.Control class={style.field__control} type="email" />
		</Field>
	);
}

export function DescriptionExample() {
	return (
		<Field class={style.field}>
			<Field.Label class={style.field__label}>Email</Field.Label>
			<Field.Control class={style.field__control} type="email" />
			<Field.Description class={style.field__description}>
				We will never share your email.
			</Field.Description>
		</Field>
	);
}

export function ErrorMessageExample() {
	const [value, setValue] = createSignal("me@");

	return (
		<Field
			class={style.field}
			validationState={value().includes(".") ? "valid" : "invalid"}
		>
			<Field.Label class={style.field__label}>Email</Field.Label>
			<Field.Control
				class={style.field__control}
				type="email"
				value={value()}
				onInput={(e) => setValue(e.currentTarget.value)}
			/>
			<Field.ErrorMessage class={style["field__error-message"]}>
				Please enter a complete email address.
			</Field.ErrorMessage>
		</Field>
	);
}

export function CustomControlExample() {
	return (
		<Field class={style.field}>
			<Field.Label class={style.field__label}>Favorite fruit</Field.Label>
			<Field.Control as="select" class={style.field__control}>
				<option value="apple">Apple</option>
				<option value="banana">Banana</option>
				<option value="orange">Orange</option>
			</Field.Control>
		</Field>
	);
}

export function HTMLFormExample() {
	let formRef: HTMLFormElement | undefined;

	const onSubmit = (e: SubmitEvent) => {
		e.preventDefault();
		e.stopPropagation();

		const formData = new FormData(formRef);

		alert(JSON.stringify(Object.fromEntries(formData), null, 2));
	};

	return (
		<form ref={formRef} onSubmit={onSubmit} class={style.field}>
			<Field class={style.field} name="email" required>
				<Field.Label class={style.field__label}>Email</Field.Label>
				<Field.Control class={style.field__control} type="email" />
			</Field>
			<div>
				<button type="reset">Reset</button>
				<button type="submit">Submit</button>
			</div>
		</form>
	);
}

export function ConstraintMessagesExample() {
	return (
		<form class={style.field} onSubmit={(e) => e.preventDefault()}>
			<Field class={style.field} name="username" required>
				<Field.Label class={style.field__label}>Username</Field.Label>
				<Field.Control class={style.field__control} minlength={3} />
				<Field.ErrorMessage
					class={style["field__error-message"]}
					match="valueMissing"
				/>
				<Field.ErrorMessage
					class={style["field__error-message"]}
					match="tooShort"
				>
					Use at least 3 characters.
				</Field.ErrorMessage>
				<Field.ErrorMessage
					class={style["field__error-message"]}
					match={(value) => value === "admin"}
				>
					This username is reserved.
				</Field.ErrorMessage>
			</Field>
			<div>
				<button type="submit">Submit</button>
			</div>
		</form>
	);
}
