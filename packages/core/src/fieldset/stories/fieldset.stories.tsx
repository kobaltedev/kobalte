import { createSignal } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import * as Checkbox from "../../checkbox/index";
import * as TextField from "../../text-field/index";
import * as Fieldset from "../index";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/Fieldset",
	tags: ["autodocs"],
});

export default meta;

function TextInput(props: { label: string }) {
	return (
		<TextField.Root class={style.field}>
			<TextField.Label class={style.label}>{props.label}</TextField.Label>
			<TextField.Input class={style.input} />
		</TextField.Root>
	);
}

function NewsletterCheckbox() {
	return (
		<Checkbox.Root class={style.checkbox}>
			<Checkbox.Input />
			<Checkbox.Control class={style.checkboxControl}>
				<Checkbox.Indicator>✓</Checkbox.Indicator>
			</Checkbox.Control>
			<Checkbox.Label>Subscribe to the newsletter</Checkbox.Label>
		</Checkbox.Root>
	);
}

/** A group of related controls with a legend and a description. */
export const Default = meta.story({
	name: "Default",
	render: () => (
		<Fieldset.Root class={style.fieldset}>
			<Fieldset.Legend class={style.legend}>Profile</Fieldset.Legend>
			<TextInput label="First name" />
			<TextInput label="Last name" />
			<Fieldset.Description class={style.description}>
				Shown on your public profile.
			</Fieldset.Description>
		</Fieldset.Root>
	),
});

/** Disabling the fieldset disables every Kobalte form control inside it. */
export const Disabled = meta.story({
	name: "Disabled",
	render: () => {
		const [disabled, setDisabled] = createSignal(true);

		return (
			<div>
				<label class={style.toggle}>
					<input
						type="checkbox"
						checked={disabled()}
						onChange={(e) => setDisabled(e.currentTarget.checked)}
					/>
					Disable the fieldset
				</label>
				<Fieldset.Root class={style.fieldset} disabled={disabled()}>
					<Fieldset.Legend class={style.legend}>Profile</Fieldset.Legend>
					<TextInput label="Display name" />
					<NewsletterCheckbox />
				</Fieldset.Root>
			</div>
		);
	},
});

/** A disabled outer fieldset disables nested fieldsets too. */
export const Nested = meta.story({
	name: "Nested",
	render: () => {
		const [disabled, setDisabled] = createSignal(false);

		return (
			<div>
				<label class={style.toggle}>
					<input
						type="checkbox"
						checked={disabled()}
						onChange={(e) => setDisabled(e.currentTarget.checked)}
					/>
					Disable the outer fieldset
				</label>
				<Fieldset.Root class={style.fieldset} disabled={disabled()}>
					<Fieldset.Legend class={style.legend}>Account</Fieldset.Legend>
					<TextInput label="Username" />
					<Fieldset.Root class={style.fieldset}>
						<Fieldset.Legend class={style.legend}>
							Notifications
						</Fieldset.Legend>
						<NewsletterCheckbox />
					</Fieldset.Root>
				</Fieldset.Root>
			</div>
		);
	},
});

/** The error message is shown and linked while the fieldset is invalid. */
export const ErrorMessage = meta.story({
	name: "Error Message",
	render: () => (
		<Fieldset.Root class={style.fieldset} validationState="invalid">
			<Fieldset.Legend class={style.legend}>Shipping address</Fieldset.Legend>
			<TextInput label="Street" />
			<TextInput label="City" />
			<Fieldset.ErrorMessage class={style.errorMessage}>
				We can't ship to this address.
			</Fieldset.ErrorMessage>
		</Fieldset.Root>
	),
});
