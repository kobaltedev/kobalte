import { createSignal, For, omit } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import * as Fieldset from "../../fieldset/index.tsx";
import type {
	EditableActivationMode,
	EditableRootOptions,
	EditableSubmitMode,
} from "../index.tsx";
import * as Editable from "../index.tsx";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/Editable",
	tags: ["autodocs"],
});

export default meta;

function Example(props: EditableRootOptions & { triggers?: boolean }) {
	return (
		<Editable.Root class={style.root} {...omit(props, "triggers")}>
			<Editable.Label class={style.label}>Project name</Editable.Label>
			<div class={style.row}>
				<Editable.Area class={style.area}>
					<Editable.Preview class={style.preview} />
					<Editable.Input class={style.input} />
				</Editable.Area>
				{props.triggers && (
					<>
						<Editable.EditTrigger class={style.button}>
							Edit
						</Editable.EditTrigger>
						<Editable.SubmitTrigger class={style.button}>
							Save
						</Editable.SubmitTrigger>
						<Editable.CancelTrigger class={style.button}>
							Cancel
						</Editable.CancelTrigger>
					</>
				)}
			</div>
		</Editable.Root>
	);
}

/** Focus the preview (Tab) to edit. Enter or blur submits, Escape reverts. */
export const Default = meta.story({
	name: "Default",
	render: () => (
		<div class={style.wrapper}>
			<Example defaultValue="Kobalte" placeholder="Enter a project name" />
		</div>
	),
});

/** Every activation mode. `none` only edits through the Edit trigger. */
export const ActivationModes = meta.story({
	name: "Activation modes",
	render: () => (
		<div class={style.wrapper}>
			<For
				each={
					["focus", "click", "dblclick", "none"] as EditableActivationMode[]
				}
			>
				{(mode) => (
					<div>
						<div class={style.description}>activationMode="{mode}"</div>
						<Example defaultValue="Kobalte" activationMode={mode} triggers />
					</div>
				)}
			</For>
		</div>
	),
});

/** Every submit mode. With `enter` or `none`, leaving the editable cancels. */
export const SubmitModes = meta.story({
	name: "Submit modes",
	render: () => {
		const [log, setLog] = createSignal<string[]>([]);
		const push = (entry: string) => setLog((prev) => [entry, ...prev]);

		return (
			<div class={style.wrapper}>
				<For each={["both", "enter", "blur", "none"] as EditableSubmitMode[]}>
					{(mode) => (
						<div>
							<div class={style.description}>submitMode="{mode}"</div>
							<Example
								defaultValue="Kobalte"
								submitMode={mode}
								onSubmit={(value) => push(`${mode}: submit "${value}"`)}
								onCancel={(value) => push(`${mode}: cancel → "${value}"`)}
								triggers
							/>
						</div>
					)}
				</For>
				<div class={style.log}>
					<For each={log()}>{(entry) => <div>{entry}</div>}</For>
				</div>
			</div>
		);
	},
});

/** Controlled value and edit state. */
export const Controlled = meta.story({
	name: "Controlled",
	render: () => {
		const [value, setValue] = createSignal("Kobalte");
		const [edit, setEdit] = createSignal(false);

		return (
			<div class={style.wrapper}>
				<Example
					value={value()}
					onChange={setValue}
					edit={edit()}
					onEditChange={setEdit}
				/>
				<div class={style.row}>
					<button
						type="button"
						class={style.button}
						onClick={() => setEdit(true)}
					>
						Start editing
					</button>
					<button
						type="button"
						class={style.button}
						onClick={() => setValue("Reset")}
					>
						Set value
					</button>
				</div>
				<div class={style.log}>
					Value: {value()} · Editing: {edit() ? "yes" : "no"}
				</div>
			</div>
		);
	},
});

/** Validation with an error message. */
export const Invalid = meta.story({
	name: "Invalid",
	render: () => {
		const [value, setValue] = createSignal("");

		return (
			<div class={style.wrapper}>
				<Editable.Root
					class={style.root}
					value={value()}
					onChange={setValue}
					placeholder="Required"
					required
					validationState={value().trim() === "" ? "invalid" : "valid"}
				>
					<Editable.Label class={style.label}>Project name</Editable.Label>
					<Editable.Area class={style.area}>
						<Editable.Preview class={style.preview} />
						<Editable.Input class={style.input} />
					</Editable.Area>
					<Editable.Description class={style.description}>
						Shown in the sidebar.
					</Editable.Description>
					<Editable.ErrorMessage class={style.errorMessage}>
						The project name can't be empty.
					</Editable.ErrorMessage>
				</Editable.Root>
			</div>
		);
	},
});

/** Disabled directly, and through a disabled `Fieldset`. */
export const Disabled = meta.story({
	name: "Disabled",
	render: () => (
		<div class={style.wrapper}>
			<Example defaultValue="Disabled" disabled triggers />
			<Example defaultValue="Read only" readOnly triggers />
			<Fieldset.Root disabled>
				<Example defaultValue="Inside a disabled fieldset" triggers />
			</Fieldset.Root>
		</div>
	),
});

/** The input stays mounted, so the value submits with the form. */
export const HTMLForm = meta.story({
	name: "HTML form",
	render: () => {
		const [data, setData] = createSignal("");

		return (
			<form
				class={style.wrapper}
				onSubmit={(e) => {
					e.preventDefault();
					setData(
						JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
					);
				}}
			>
				<Example name="project" defaultValue="Kobalte" />
				<div class={style.row}>
					<button type="reset" class={style.button}>
						Reset
					</button>
					<button type="submit" class={style.button}>
						Submit
					</button>
				</div>
				<div class={style.log}>{data()}</div>
			</form>
		);
	},
});
