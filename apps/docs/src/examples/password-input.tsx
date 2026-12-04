import { PasswordInput } from "@kobalte/core/password-input";
import { createSignal } from "solid-js";

import style from "./password-input.module.css";

function EyeIcon() {
	return (
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
			<circle cx="12" cy="12" r="3" />
		</svg>
	);
}

function EyeOffIcon() {
	return (
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
			<path d="M10.73 5.08A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a13.2 13.2 0 0 1-1.67 2.68" />
			<path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.39-1.61" />
			<line x1="2" x2="22" y1="2" y2="22" />
		</svg>
	);
}

export function BasicExample() {
	return (
		<PasswordInput class={style["password-input"]}>
			<PasswordInput.Label class={style["password-input__label"]}>
				Password
			</PasswordInput.Label>
			<div class={style["password-input__control"]}>
				<PasswordInput.Input class={style["password-input__input"]} />
				<PasswordInput.VisibilityTrigger
					class={style["password-input__trigger"]}
				>
					<PasswordInput.Indicator fallback={<EyeOffIcon />}>
						<EyeIcon />
					</PasswordInput.Indicator>
				</PasswordInput.VisibilityTrigger>
			</div>
		</PasswordInput>
	);
}

export function ControlledExample() {
	const [visible, setVisible] = createSignal(false);

	return (
		<>
			<PasswordInput
				class={style["password-input"]}
				visible={visible()}
				onVisibleChange={setVisible}
			>
				<PasswordInput.Label class={style["password-input__label"]}>
					Password
				</PasswordInput.Label>
				<div class={style["password-input__control"]}>
					<PasswordInput.Input class={style["password-input__input"]} />
					<PasswordInput.VisibilityTrigger
						class={style["password-input__trigger"]}
					>
						<PasswordInput.Indicator fallback={<EyeOffIcon />}>
							<EyeIcon />
						</PasswordInput.Indicator>
					</PasswordInput.VisibilityTrigger>
				</div>
			</PasswordInput>
			<p
				style={{
					"font-size": "14px",
					"margin-top": "16px",
					"margin-bottom": 0,
				}}
			>
				The password is {visible() ? "visible" : "hidden"}.
			</p>
		</>
	);
}

export function NewPasswordExample() {
	return (
		<PasswordInput class={style["password-input"]}>
			<PasswordInput.Label class={style["password-input__label"]}>
				New password
			</PasswordInput.Label>
			<div class={style["password-input__control"]}>
				<PasswordInput.Input
					class={style["password-input__input"]}
					autocomplete="new-password"
				/>
				<PasswordInput.VisibilityTrigger
					class={style["password-input__trigger"]}
				>
					<PasswordInput.Indicator fallback={<EyeOffIcon />}>
						<EyeIcon />
					</PasswordInput.Indicator>
				</PasswordInput.VisibilityTrigger>
			</div>
			<PasswordInput.Description class={style["password-input__description"]}>
				Use at least 12 characters.
			</PasswordInput.Description>
		</PasswordInput>
	);
}

export function ErrorMessageExample() {
	const [value, setValue] = createSignal("1234");

	return (
		<PasswordInput
			class={style["password-input"]}
			value={value()}
			onChange={setValue}
			validationState={value().length < 8 ? "invalid" : "valid"}
		>
			<PasswordInput.Label class={style["password-input__label"]}>
				Password
			</PasswordInput.Label>
			<div class={style["password-input__control"]}>
				<PasswordInput.Input class={style["password-input__input"]} />
				<PasswordInput.VisibilityTrigger
					class={style["password-input__trigger"]}
				>
					<PasswordInput.Indicator fallback={<EyeOffIcon />}>
						<EyeIcon />
					</PasswordInput.Indicator>
				</PasswordInput.VisibilityTrigger>
			</div>
			<PasswordInput.ErrorMessage
				class={style["password-input__error-message"]}
			>
				Your password must be at least 8 characters long.
			</PasswordInput.ErrorMessage>
		</PasswordInput>
	);
}

export function DisabledExample() {
	return (
		<PasswordInput
			class={style["password-input"]}
			disabled
			defaultValue="secret"
		>
			<PasswordInput.Label class={style["password-input__label"]}>
				Password
			</PasswordInput.Label>
			<div class={style["password-input__control"]}>
				<PasswordInput.Input class={style["password-input__input"]} />
				<PasswordInput.VisibilityTrigger
					class={style["password-input__trigger"]}
				>
					<PasswordInput.Indicator fallback={<EyeOffIcon />}>
						<EyeIcon />
					</PasswordInput.Indicator>
				</PasswordInput.VisibilityTrigger>
			</div>
		</PasswordInput>
	);
}
