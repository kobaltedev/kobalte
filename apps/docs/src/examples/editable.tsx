import { Editable } from "@kobalte/core/editable";
import { createSignal } from "solid-js";
import style from "./editable.module.css";

export function BasicExample() {
	return (
		<Editable
			class={style.editable}
			defaultValue="Kobalte"
			placeholder="Enter a project name"
		>
			<Editable.Label class={style.editable__label}>
				Project name
			</Editable.Label>
			<Editable.Area class={style.editable__area}>
				<Editable.Preview class={style.editable__preview} />
				<Editable.Input class={style.editable__input} />
			</Editable.Area>
		</Editable>
	);
}

export function TriggersExample() {
	return (
		<Editable
			class={style.editable}
			defaultValue="Kobalte"
			activationMode="dblclick"
			submitMode="enter"
		>
			<Editable.Label class={style.editable__label}>
				Project name
			</Editable.Label>
			<div class={style.editable__row}>
				<Editable.Area class={style.editable__area}>
					<Editable.Preview class={style.editable__preview} />
					<Editable.Input class={style.editable__input} />
				</Editable.Area>
				<Editable.EditTrigger class={style.editable__button}>
					Edit
				</Editable.EditTrigger>
				<Editable.SubmitTrigger class={style.editable__button}>
					Save
				</Editable.SubmitTrigger>
				<Editable.CancelTrigger class={style.editable__button}>
					Cancel
				</Editable.CancelTrigger>
			</div>
			<Editable.Description class={style.editable__description}>
				Double click the name, or use the Edit button.
			</Editable.Description>
		</Editable>
	);
}

export function ControlledExample() {
	const [value, setValue] = createSignal("Kobalte");
	const [submitted, setSubmitted] = createSignal("Kobalte");

	return (
		<>
			<Editable
				class={style.editable}
				value={value()}
				onChange={setValue}
				onSubmit={setSubmitted}
			>
				<Editable.Label class={style.editable__label}>
					Project name
				</Editable.Label>
				<Editable.Area class={style.editable__area}>
					<Editable.Preview class={style.editable__preview} />
					<Editable.Input class={style.editable__input} />
				</Editable.Area>
			</Editable>
			<p class="not-prose text-sm mt-4">
				Value: {value()} — Submitted: {submitted()}
			</p>
		</>
	);
}

export function ControlledEditExample() {
	const [edit, setEdit] = createSignal(false);

	return (
		<>
			<Editable
				class={style.editable}
				defaultValue="Kobalte"
				activationMode="none"
				edit={edit()}
				onEditChange={setEdit}
			>
				<Editable.Label class={style.editable__label}>
					Project name
				</Editable.Label>
				<Editable.Area class={style.editable__area}>
					<Editable.Preview class={style.editable__preview} />
					<Editable.Input class={style.editable__input} />
				</Editable.Area>
			</Editable>
			<div class={style.editable__row} style={{ "margin-top": "16px" }}>
				<button
					type="button"
					class={style.editable__button}
					onClick={() => setEdit(true)}
				>
					Start editing
				</button>
				<span class="not-prose text-sm">Editing: {edit() ? "Yes" : "No"}</span>
			</div>
		</>
	);
}

export function ErrorMessageExample() {
	const [value, setValue] = createSignal("Kobalte");

	return (
		<Editable
			class={style.editable}
			value={value()}
			onChange={setValue}
			validationState={value().trim() === "" ? "invalid" : "valid"}
			placeholder="Enter a project name"
		>
			<Editable.Label class={style.editable__label}>
				Project name
			</Editable.Label>
			<Editable.Area class={style.editable__area}>
				<Editable.Preview class={style.editable__preview} />
				<Editable.Input class={style.editable__input} />
			</Editable.Area>
			<Editable.ErrorMessage class={style["editable__error-message"]}>
				The project name can't be empty.
			</Editable.ErrorMessage>
		</Editable>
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
		<form
			ref={formRef}
			onSubmit={onSubmit}
			style={{ display: "flex", "flex-direction": "column", gap: "16px" }}
		>
			<Editable class={style.editable} name="project" defaultValue="Kobalte">
				<Editable.Label class={style.editable__label}>
					Project name
				</Editable.Label>
				<Editable.Area class={style.editable__area}>
					<Editable.Preview class={style.editable__preview} />
					<Editable.Input class={style.editable__input} />
				</Editable.Area>
			</Editable>
			<div style={{ display: "flex", gap: "8px" }}>
				<button type="reset" class={style.editable__button}>
					Reset
				</button>
				<button type="submit" class={style.editable__button}>
					Submit
				</button>
			</div>
		</form>
	);
}
