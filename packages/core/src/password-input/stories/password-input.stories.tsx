import { createSignal } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import * as PasswordInput from "../index.tsx";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/PasswordInput",
	tags: ["autodocs"],
});

export default meta;

function VisibilityTrigger() {
	return (
		<PasswordInput.VisibilityTrigger class={style.trigger}>
			<PasswordInput.Indicator fallback="Show">Hide</PasswordInput.Indicator>
		</PasswordInput.VisibilityTrigger>
	);
}

/** A password field with a visibility toggle. */
export const Default = meta.story({
	name: "Default",
	render: () => (
		<PasswordInput.Root class={style.root}>
			<PasswordInput.Label class={style.label}>Password</PasswordInput.Label>
			<div class={style.control}>
				<PasswordInput.Input class={style.input} />
				<VisibilityTrigger />
			</div>
		</PasswordInput.Root>
	),
});

/** Visible by default. */
export const DefaultVisible = meta.story({
	name: "Default visible",
	render: () => (
		<PasswordInput.Root
			class={style.root}
			defaultVisible
			defaultValue="hunter2"
		>
			<PasswordInput.Label class={style.label}>Password</PasswordInput.Label>
			<div class={style.control}>
				<PasswordInput.Input class={style.input} />
				<VisibilityTrigger />
			</div>
		</PasswordInput.Root>
	),
});

/** Visibility controlled from outside the component. */
export const Controlled = meta.story({
	name: "Controlled",
	render: () => {
		const [visible, setVisible] = createSignal(false);

		return (
			<div class={style.stack}>
				<PasswordInput.Root
					class={style.root}
					visible={visible()}
					onVisibleChange={setVisible}
				>
					<PasswordInput.Label class={style.label}>
						Password
					</PasswordInput.Label>
					<div class={style.control}>
						<PasswordInput.Input class={style.input} />
						<VisibilityTrigger />
					</div>
				</PasswordInput.Root>
				<label class={style.checkbox}>
					<input
						type="checkbox"
						checked={visible()}
						onChange={(e) => setVisible(e.currentTarget.checked)}
					/>
					Show password (external control)
				</label>
			</div>
		);
	},
});

/** Validation with description and error message. */
export const Validation = meta.story({
	name: "Validation",
	render: () => {
		const [value, setValue] = createSignal("1234");

		return (
			<PasswordInput.Root
				class={style.root}
				value={value()}
				onChange={setValue}
				validationState={value().length < 8 ? "invalid" : "valid"}
			>
				<PasswordInput.Label class={style.label}>
					New password
				</PasswordInput.Label>
				<div class={style.control}>
					<PasswordInput.Input
						class={style.input}
						autocomplete="new-password"
					/>
					<VisibilityTrigger />
				</div>
				<PasswordInput.Description class={style.description}>
					Use at least 8 characters.
				</PasswordInput.Description>
				<PasswordInput.ErrorMessage class={style.error}>
					Your password is too short.
				</PasswordInput.ErrorMessage>
			</PasswordInput.Root>
		);
	},
});

/** Disabled state propagates to the trigger. */
export const Disabled = meta.story({
	name: "Disabled",
	render: () => (
		<PasswordInput.Root class={style.root} disabled defaultValue="secret">
			<PasswordInput.Label class={style.label}>Password</PasswordInput.Label>
			<div class={style.control}>
				<PasswordInput.Input class={style.input} />
				<VisibilityTrigger />
			</div>
		</PasswordInput.Root>
	),
});
