import { createSignal } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import * as Field from "../index";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/Field",
	tags: ["autodocs"],
});

export default meta;

/** A native input with a label and a description. */
export const Default = meta.story({
	name: "Default",
	render: () => (
		<Field.Root class={style.field}>
			<Field.Label class={style.label}>Email</Field.Label>
			<Field.Control class={style.control} type="email" />
			<Field.Description class={style.description}>
				We will never share your email.
			</Field.Description>
		</Field.Root>
	),
});

/** The error message is shown and linked while the field is invalid. */
export const Validation = meta.story({
	name: "Validation",
	render: () => {
		const [value, setValue] = createSignal("me@");

		return (
			<Field.Root
				class={style.field}
				validationState={value().includes(".") ? "valid" : "invalid"}
			>
				<Field.Label class={style.label}>Email</Field.Label>
				<Field.Control
					class={style.control}
					type="email"
					value={value()}
					onInput={(e) => setValue(e.currentTarget.value)}
				/>
				<Field.ErrorMessage class={style.errorMessage}>
					Please enter a complete email address.
				</Field.ErrorMessage>
			</Field.Root>
		);
	},
});

/** `required`, `disabled` and `readOnly` are forwarded to the control. */
export const States = meta.story({
	name: "States",
	render: () => (
		<div style={{ display: "flex", "flex-direction": "column", gap: "16px" }}>
			<Field.Root class={style.field} required>
				<Field.Label class={style.label}>Required</Field.Label>
				<Field.Control class={style.control} />
			</Field.Root>
			<Field.Root class={style.field} disabled>
				<Field.Label class={style.label}>Disabled</Field.Label>
				<Field.Control class={style.control} value="Can't touch this" />
			</Field.Root>
			<Field.Root class={style.field} readOnly>
				<Field.Label class={style.label}>Read only</Field.Label>
				<Field.Control class={style.control} value="Look, don't edit" />
			</Field.Root>
		</div>
	),
});

/** Use `as` to render a select, a textarea or a third-party control. */
export const CustomControl = meta.story({
	name: "Custom Control",
	render: () => (
		<div style={{ display: "flex", "flex-direction": "column", gap: "16px" }}>
			<Field.Root class={style.field}>
				<Field.Label class={style.label}>Fruit</Field.Label>
				<Field.Control as="select" class={style.control}>
					<option>Apple</option>
					<option>Banana</option>
				</Field.Control>
			</Field.Root>
			<Field.Root class={style.field}>
				<Field.Label class={style.label}>Bio</Field.Label>
				<Field.Control as="textarea" class={style.control} />
			</Field.Root>
		</div>
	),
});
