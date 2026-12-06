import { For } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import {
	BasicExample,
	ControlledExample,
	ErrorMessageExample,
	HTMLFormExample,
	SelectAllExample,
} from "../../../../../apps/docs/src/examples/checkbox-group.tsx";
import * as Checkbox from "../../checkbox/index.tsx";
import * as CheckboxGroup from "../index.tsx";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/CheckboxGroup",
	tags: ["autodocs"],
});

export default meta;

const FRUITS = ["Apple", "Banana", "Cherry"];

function Item(props: { value: string; disabled?: boolean }) {
	return (
		<Checkbox.Root
			class={style.checkbox}
			value={props.value.toLowerCase()}
			disabled={props.disabled}
		>
			<Checkbox.Input class={style.input} />
			<Checkbox.Control class={style.control}>
				<Checkbox.Indicator>✓</Checkbox.Indicator>
			</Checkbox.Control>
			<Checkbox.Label class={style.label}>{props.value}</Checkbox.Label>
		</Checkbox.Root>
	);
}

/** Uncontrolled group with a default value. */
export const Basic = meta.story({
	name: "Basic",
	render: () => <BasicExample />,
});

/** Controlled group. */
export const Controlled = meta.story({
	name: "Controlled",
	render: () => <ControlledExample />,
});

/** A "select all" parent checkbox, indeterminate while some values are checked. */
export const SelectAll = meta.story({
	name: "Select All",
	render: () => <SelectAllExample />,
});

/** Error message shown while nothing is checked. */
export const ErrorMessage = meta.story({
	name: "Error Message",
	render: () => <ErrorMessageExample />,
});

/** Every checked value is submitted under the group name. */
export const HTMLForm = meta.story({
	name: "HTML Form",
	render: () => <HTMLFormExample />,
});

/** The whole group is disabled. */
export const Disabled = meta.story({
	name: "Disabled",
	render: () => (
		<CheckboxGroup.Root class={style.group} disabled defaultValue={["banana"]}>
			<CheckboxGroup.Label class={style.groupLabel}>Fruits</CheckboxGroup.Label>
			<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
		</CheckboxGroup.Root>
	),
});

/** One checkbox of the group is disabled. */
export const DisabledItem = meta.story({
	name: "Disabled Item",
	render: () => (
		<CheckboxGroup.Root class={style.group}>
			<CheckboxGroup.Label class={style.groupLabel}>Fruits</CheckboxGroup.Label>
			<For each={FRUITS}>
				{(fruit) => <Item value={fruit} disabled={fruit === "Banana"} />}
			</For>
		</CheckboxGroup.Root>
	),
});

/** The whole group is read only. */
export const ReadOnly = meta.story({
	name: "Read Only",
	render: () => (
		<CheckboxGroup.Root class={style.group} readOnly defaultValue={["cherry"]}>
			<CheckboxGroup.Label class={style.groupLabel}>Fruits</CheckboxGroup.Label>
			<CheckboxGroup.Description class={style.description}>
				These choices can't be changed.
			</CheckboxGroup.Description>
			<For each={FRUITS}>{(fruit) => <Item value={fruit} />}</For>
		</CheckboxGroup.Root>
	),
});
