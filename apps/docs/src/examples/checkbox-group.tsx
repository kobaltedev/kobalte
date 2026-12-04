import { Checkbox } from "@kobalte/core/checkbox";
import { CheckboxGroup } from "@kobalte/core/checkbox-group";
import type { ComponentProps } from "@solidjs/web";
import { createSignal, For } from "solid-js";
import { CheckIcon } from "../components";
import style from "./checkbox-group.module.css";

const TOPPINGS = [
	{ value: "cheese", label: "Cheese" },
	{ value: "mushrooms", label: "Mushrooms" },
	{ value: "olives", label: "Olives" },
];

const ALL_TOPPINGS = TOPPINGS.map((topping) => topping.value);

function MinusIcon(props: ComponentProps<"svg">) {
	return (
		<svg
			width="15"
			height="15"
			viewBox="0 0 15 15"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			{...props}
		>
			<path
				d="M2.25 7.5C2.25 7.22386 2.47386 7 2.75 7H12.25C12.5261 7 12.75 7.22386 12.75 7.5C12.75 7.77614 12.5261 8 12.25 8H2.75C2.47386 8 2.25 7.77614 2.25 7.5Z"
				fill="currentColor"
				fill-rule="evenodd"
				clip-rule="evenodd"
			/>
		</svg>
	);
}

function Item(props: { value: string; label: string }) {
	return (
		<Checkbox class={style.checkbox} value={props.value}>
			<Checkbox.Input class={style.checkbox__input} />
			<Checkbox.Control class={style.checkbox__control}>
				<Checkbox.Indicator>
					<CheckIcon />
				</Checkbox.Indicator>
			</Checkbox.Control>
			<Checkbox.Label class={style.checkbox__label}>
				{props.label}
			</Checkbox.Label>
		</Checkbox>
	);
}

export function BasicExample() {
	return (
		<CheckboxGroup class={style["checkbox-group"]} defaultValue={["cheese"]}>
			<CheckboxGroup.Label class={style["checkbox-group__label"]}>
				Toppings
			</CheckboxGroup.Label>
			<div class={style["checkbox-group__items"]}>
				<For each={TOPPINGS}>
					{(topping) => <Item value={topping.value} label={topping.label} />}
				</For>
			</div>
		</CheckboxGroup>
	);
}

export function ControlledExample() {
	const [value, setValue] = createSignal<string[]>(["mushrooms"]);

	return (
		<>
			<CheckboxGroup
				class={style["checkbox-group"]}
				value={value()}
				onChange={setValue}
			>
				<CheckboxGroup.Label class={style["checkbox-group__label"]}>
					Toppings
				</CheckboxGroup.Label>
				<div class={style["checkbox-group__items"]}>
					<For each={TOPPINGS}>
						{(topping) => <Item value={topping.value} label={topping.label} />}
					</For>
				</div>
			</CheckboxGroup>
			<p class={style["checkbox-group__output"]}>
				Your toppings: {value().join(", ") || "none"}.
			</p>
		</>
	);
}

export function SelectAllExample() {
	return (
		<CheckboxGroup class={style["checkbox-group"]} allValues={ALL_TOPPINGS}>
			<CheckboxGroup.Label class={style["checkbox-group__label"]}>
				Toppings
			</CheckboxGroup.Label>
			<Checkbox class={style.checkbox} parent>
				{(state) => (
					<>
						<Checkbox.Input class={style.checkbox__input} />
						<Checkbox.Control class={style.checkbox__control}>
							<Checkbox.Indicator>
								{state.indeterminate() ? <MinusIcon /> : <CheckIcon />}
							</Checkbox.Indicator>
						</Checkbox.Control>
						<Checkbox.Label class={style.checkbox__label}>
							Select all
						</Checkbox.Label>
					</>
				)}
			</Checkbox>
			<div
				class={`${style["checkbox-group__items"]} ${style["checkbox-group__items--nested"]}`}
			>
				<For each={TOPPINGS}>
					{(topping) => <Item value={topping.value} label={topping.label} />}
				</For>
			</div>
		</CheckboxGroup>
	);
}

export function ErrorMessageExample() {
	const [value, setValue] = createSignal<string[]>([]);

	return (
		<CheckboxGroup
			class={style["checkbox-group"]}
			value={value()}
			onChange={setValue}
			validationState={value().length === 0 ? "invalid" : "valid"}
		>
			<CheckboxGroup.Label class={style["checkbox-group__label"]}>
				Toppings
			</CheckboxGroup.Label>
			<div class={style["checkbox-group__items"]}>
				<For each={TOPPINGS}>
					{(topping) => <Item value={topping.value} label={topping.label} />}
				</For>
			</div>
			<CheckboxGroup.ErrorMessage
				class={style["checkbox-group__error-message"]}
			>
				Pick at least one topping.
			</CheckboxGroup.ErrorMessage>
		</CheckboxGroup>
	);
}

export function HTMLFormExample() {
	let formRef!: HTMLFormElement;
	const [submitted, setSubmitted] = createSignal<string[]>();

	const onSubmit = (e: SubmitEvent) => {
		e.preventDefault();
		e.stopPropagation();

		setSubmitted(new FormData(formRef).getAll("toppings") as string[]);
	};

	return (
		<form ref={formRef} onSubmit={onSubmit} class={style.form}>
			<CheckboxGroup
				class={style["checkbox-group"]}
				name="toppings"
				defaultValue={["olives"]}
			>
				<CheckboxGroup.Label class={style["checkbox-group__label"]}>
					Toppings
				</CheckboxGroup.Label>
				<div class={style["checkbox-group__items"]}>
					<For each={TOPPINGS}>
						{(topping) => <Item value={topping.value} label={topping.label} />}
					</For>
				</div>
			</CheckboxGroup>
			<div class={style.form__actions}>
				<button type="reset" class="kb-button">
					Reset
				</button>
				<button type="submit" class="kb-button-primary">
					Submit
				</button>
			</div>
			<p class={style["checkbox-group__output"]}>
				Submitted: {submitted()?.join(", ") ?? "nothing yet"}
			</p>
		</form>
	);
}
