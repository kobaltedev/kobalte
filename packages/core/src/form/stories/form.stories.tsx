import { createSignal, For } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import * as Checkbox from "../../checkbox/index";
import * as CheckboxGroup from "../../checkbox-group/index";
import * as Field from "../../field/index";
import * as Select from "../../select/index";
import * as TextField from "../../text-field/index";
import { Form, type FormValidationErrors } from "../index";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/Form",
	tags: ["autodocs"],
});

export default meta;

const COLORS = ["Red", "Green", "Blue"];
const TOPPINGS = ["Cheese", "Mushrooms", "Olives"];

function Controls(props: { required?: boolean }) {
	return (
		<>
			<TextField.Root
				class={style.field}
				name="email"
				required={props.required}
			>
				<TextField.Label class={style.label}>Email</TextField.Label>
				<TextField.Input class={style.input} type="email" />
				<TextField.ErrorMessage class={style.error} />
			</TextField.Root>
			<Select.Root<string>
				class={style.field}
				name="color"
				required={props.required}
				options={COLORS}
				placeholder="Pick a color"
				itemComponent={(itemProps) => (
					<Select.Item class={style.item} item={itemProps.item}>
						{itemProps.item.rawValue}
					</Select.Item>
				)}
			>
				<Select.HiddenSelect />
				<Select.Label class={style.label}>Color</Select.Label>
				<Select.Trigger class={style.trigger}>
					<Select.Value<string>>
						{(state) => state.selectedOption()}
					</Select.Value>
				</Select.Trigger>
				<Select.ErrorMessage class={style.error} />
				<Select.Portal>
					<Select.Content class={style.content}>
						<Select.Listbox />
					</Select.Content>
				</Select.Portal>
			</Select.Root>
			<CheckboxGroup.Root class={style.field} name="toppings">
				<CheckboxGroup.Label class={style.label}>Toppings</CheckboxGroup.Label>
				<For each={TOPPINGS}>
					{(topping) => (
						<Checkbox.Root class={style.checkbox} value={topping}>
							<Checkbox.Input />
							<Checkbox.Label>{topping}</Checkbox.Label>
						</Checkbox.Root>
					)}
				</For>
				<CheckboxGroup.ErrorMessage class={style.error} />
			</CheckboxGroup.Root>
		</>
	);
}

/** Server errors reach every control by name and clear when its value changes. */
export const ServerErrors = meta.story({
	name: "Server errors",
	render: () => {
		const [errors, setErrors] = createSignal<FormValidationErrors>({});
		const [cleared, setCleared] = createSignal<string[]>([]);

		return (
			<Form
				class={style.form}
				validationErrors={errors()}
				onClearErrors={(names) => setCleared((prev) => [...prev, ...names])}
				onSubmit={(e) => {
					e.preventDefault();
					setErrors({
						email: "This email is already registered.",
						color: "This color is out of stock.",
						toppings: ["Pick at most two.", "Olives are out of stock."],
					});
				}}
			>
				<Controls />
				<div class={style.actions}>
					<button type="reset">Reset</button>
					<button type="submit">Submit</button>
				</div>
				<p class={style.log}>Cleared: {cleared().join(", ") || "none"}</p>
			</Form>
		);
	},
});

/** The browser blocks an invalid submission and focus moves to the first invalid control. */
export const Native = meta.story({
	name: "Native validation",
	render: () => {
		const [log, setLog] = createSignal("");

		return (
			<Form
				class={style.form}
				onInvalid={(details) =>
					setLog(`Invalid: ${Object.keys(details.errors).join(", ")}`)
				}
				onSubmit={(e) => {
					e.preventDefault();
					setLog("Submitted");
				}}
			>
				<Controls required />
				<div class={style.actions}>
					<button type="reset">Reset</button>
					<button type="submit">Submit</button>
				</div>
				<p class={style.log}>{log()}</p>
			</Form>
		);
	},
});

/** `onSubmit` is always called; invalid controls are only marked. */
export const Aria = meta.story({
	name: "Aria validation",
	render: () => {
		const [count, setCount] = createSignal(0);

		return (
			<Form
				class={style.form}
				validationBehavior="aria"
				onSubmit={(e) => {
					e.preventDefault();
					setCount((c) => c + 1);
				}}
			>
				<Controls required />
				<div class={style.actions}>
					<button type="reset">Reset</button>
					<button type="submit">Submit</button>
				</div>
				<p class={style.log}>onSubmit calls: {count()}</p>
			</Form>
		);
	},
});

/** `Field.ErrorMessage match` shows one message per constraint. */
export const FieldMatch = meta.story({
	name: "Field match",
	render: () => (
		<Form class={style.form} onSubmit={(e) => e.preventDefault()}>
			<Field.Root class={style.field} name="username" required>
				<Field.Label class={style.label}>Username</Field.Label>
				<Field.Control class={style.input} minlength={3} />
				<Field.ErrorMessage class={style.error} match="valueMissing" />
				<Field.ErrorMessage class={style.error} match="tooShort">
					Use at least 3 characters.
				</Field.ErrorMessage>
				<Field.ErrorMessage
					class={style.error}
					match={(value) => value === "admin"}
				>
					This username is reserved.
				</Field.ErrorMessage>
				<Field.Validity>
					{(state) => (
						<span class={style.log}>
							valid: {String(state.validity?.valid ?? "not validated")}
						</span>
					)}
				</Field.Validity>
			</Field.Root>
			<div class={style.actions}>
				<button type="reset">Reset</button>
				<button type="submit">Submit</button>
			</div>
		</Form>
	),
});
