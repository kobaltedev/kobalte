import { Checkbox } from "@kobalte/core/checkbox";
import { Fieldset } from "@kobalte/core/fieldset";
import { TextField } from "@kobalte/core/text-field";
import { createSignal } from "solid-js";
import { CheckIcon } from "../components";
import style from "./fieldset.module.css";

function NameField(props: { label: string }) {
	return (
		<TextField class={style["text-field"]}>
			<TextField.Label class={style["text-field__label"]}>
				{props.label}
			</TextField.Label>
			<TextField.Input class={style["text-field__input"]} />
		</TextField>
	);
}

function NewsletterCheckbox() {
	return (
		<Checkbox class={style.checkbox}>
			<Checkbox.Input class={style.checkbox__input} />
			<Checkbox.Control class={style.checkbox__control}>
				<Checkbox.Indicator>
					<CheckIcon />
				</Checkbox.Indicator>
			</Checkbox.Control>
			<Checkbox.Label>Subscribe to the newsletter</Checkbox.Label>
		</Checkbox>
	);
}

export function BasicExample() {
	return (
		<Fieldset class={style.fieldset}>
			<Fieldset.Legend class={style.fieldset__legend}>Profile</Fieldset.Legend>
			<NameField label="First name" />
			<NameField label="Last name" />
			<Fieldset.Description class={style.fieldset__description}>
				Shown on your public profile.
			</Fieldset.Description>
		</Fieldset>
	);
}

export function DisabledExample() {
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
			<Fieldset class={style.fieldset} disabled={disabled()}>
				<Fieldset.Legend class={style.fieldset__legend}>
					Profile
				</Fieldset.Legend>
				<NameField label="Display name" />
				<NewsletterCheckbox />
			</Fieldset>
		</div>
	);
}

export function NestedExample() {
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
			<Fieldset class={style.fieldset} disabled={disabled()}>
				<Fieldset.Legend class={style.fieldset__legend}>
					Account
				</Fieldset.Legend>
				<NameField label="Username" />
				<Fieldset class={style.fieldset}>
					<Fieldset.Legend class={style.fieldset__legend}>
						Notifications
					</Fieldset.Legend>
					<NewsletterCheckbox />
				</Fieldset>
			</Fieldset>
		</div>
	);
}

export function ErrorMessageExample() {
	return (
		<Fieldset class={style.fieldset} validationState="invalid">
			<Fieldset.Legend class={style.fieldset__legend}>
				Shipping address
			</Fieldset.Legend>
			<NameField label="Street" />
			<NameField label="City" />
			<Fieldset.ErrorMessage class={style["fieldset__error-message"]}>
				We can't ship to this address.
			</Fieldset.ErrorMessage>
		</Fieldset>
	);
}
