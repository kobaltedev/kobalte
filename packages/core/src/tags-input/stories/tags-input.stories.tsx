import { createSignal, For } from "solid-js";

import preview from "../../../../../.storybook/preview.js";
import * as TagsInput from "../index.tsx";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/TagsInput",
	tags: ["autodocs"],
});

export default meta;

// Renders one `TagsInput.Item` per tag. `keyed={false}` keeps each item
// mounted by position, so roving focus survives removing a tag.
function Items(props: { values: string[] }) {
	return (
		<For each={props.values} keyed={false}>
			{(value, index) => (
				<TagsInput.Item value={value()} index={index} class={style.item}>
					<TagsInput.ItemPreview class={style.itemPreview}>
						<TagsInput.ItemText />
						<TagsInput.ItemDeleteTrigger class={style.deleteTrigger}>
							×
						</TagsInput.ItemDeleteTrigger>
					</TagsInput.ItemPreview>
					<TagsInput.ItemInput class={style.itemInput} />
				</TagsInput.Item>
			)}
		</For>
	);
}

/** Basic tags input with a couple of default tags. */
export const Default = meta.story({
	name: "Default",
	render: () => (
		<TagsInput.Root defaultValue={["Solid", "Kobalte"]} class={style.wrapper}>
			{(state) => (
				<>
					<TagsInput.Label class={style.label}>Tags</TagsInput.Label>
					<TagsInput.Control class={style.control}>
						<Items values={state.value()} />
						<TagsInput.Input class={style.input} placeholder="Add a tag…" />
					</TagsInput.Control>
					<TagsInput.ClearTrigger class={style.clearTrigger}>
						Clear all
					</TagsInput.ClearTrigger>
				</>
			)}
		</TagsInput.Root>
	),
});

/** Controlled value, with a live readout. */
export const Controlled = meta.story({
	name: "Controlled",
	render: () => {
		const [value, setValue] = createSignal<string[]>(["red", "green"]);

		return (
			<div class={style.wrapper}>
				<TagsInput.Root value={value()} onChange={setValue}>
					<TagsInput.Label class={style.label}>Colors</TagsInput.Label>
					<TagsInput.Control class={style.control}>
						<Items values={value()} />
						<TagsInput.Input class={style.input} placeholder="Add a color…" />
					</TagsInput.Control>
				</TagsInput.Root>
				<p class={style.hint}>Value: {JSON.stringify(value())}</p>
			</div>
		);
	},
});

/**
 * A custom delimiter (comma or whitespace) plus paste splitting: paste a
 * list and each value becomes its own tag.
 */
export const DelimiterAndPaste = meta.story({
	name: "Delimiter & Paste",
	render: () => (
		<div class={style.wrapper}>
			<TagsInput.Root delimiter={/[\s,]+/} addOnPaste blurBehavior="add">
				{(state) => (
					<>
						<TagsInput.Label class={style.label}>Keywords</TagsInput.Label>
						<TagsInput.Control class={style.control}>
							<Items values={state.value()} />
							<TagsInput.Input
								class={style.input}
								placeholder="Type a space, or paste a list…"
							/>
						</TagsInput.Control>
					</>
				)}
			</TagsInput.Root>
			<p class={style.hint}>
				Try pasting: <code>solid, kobalte headless</code>
			</p>
		</div>
	),
});

/** Caps the number of tags and reports rejected ones. */
export const MaxTags = meta.story({
	name: "Max Tags",
	render: () => {
		const MAX = 4;
		const [message, setMessage] = createSignal("");

		return (
			<div class={style.wrapper}>
				<TagsInput.Root
					defaultValue={["a", "b", "c"]}
					max={MAX}
					onValueInvalid={({ value, reason }) =>
						setMessage(`"${value}" rejected: ${reason}`)
					}
				>
					{(state) => (
						<>
							<TagsInput.Label class={style.label}>
								Up to {MAX} tags
							</TagsInput.Label>
							<TagsInput.Control class={style.control}>
								<Items values={state.value()} />
								<TagsInput.Input
									class={style.input}
									placeholder={state.isAtMax() ? "" : "Add a tag…"}
								/>
							</TagsInput.Control>
							<p class={style.hint}>
								{state.value().length} / {MAX} tags used
							</p>
						</>
					)}
				</TagsInput.Root>
				<p class={style.error}>{message()}</p>
			</div>
		);
	},
});

/** With `allowOverflow`, tags past `max` are accepted and mark the field invalid. */
export const AllowOverflow = meta.story({
	name: "Allow Overflow",
	render: () => (
		<TagsInput.Root
			defaultValue={["a", "b"]}
			max={2}
			allowOverflow
			class={style.wrapper}
		>
			{(state) => (
				<>
					<TagsInput.Label class={style.label}>Pick two</TagsInput.Label>
					<TagsInput.Control class={style.control}>
						<Items values={state.value()} />
						<TagsInput.Input class={style.input} placeholder="Add a tag…" />
					</TagsInput.Control>
					<TagsInput.ErrorMessage class={style.error}>
						Only two tags are allowed.
					</TagsInput.ErrorMessage>
				</>
			)}
		</TagsInput.Root>
	),
});

/** Rejects reserved values via `validate`, and lower-cases every tag via `sanitizeValue`. */
export const Validate = meta.story({
	name: "Validate",
	render: () => {
		const reserved = ["admin", "root"];

		return (
			<TagsInput.Root
				class={style.wrapper}
				sanitizeValue={(value) => value.trim().toLowerCase()}
				validate={({ value }) => !reserved.includes(value)}
			>
				{(state) => (
					<>
						<TagsInput.Label class={style.label}>Usernames</TagsInput.Label>
						<TagsInput.Control class={style.control}>
							<Items values={state.value()} />
							<TagsInput.Input
								class={style.input}
								placeholder="Add a username…"
							/>
						</TagsInput.Control>
						<TagsInput.Description class={style.hint}>
							Reserved: {reserved.join(", ")}
						</TagsInput.Description>
					</>
				)}
			</TagsInput.Root>
		);
	},
});

/** Existing tags can't be edited, but they can still be removed. */
export const NotEditable = meta.story({
	name: "Not Editable",
	render: () => (
		<TagsInput.Root
			defaultValue={["Solid", "Kobalte"]}
			editable={false}
			class={style.wrapper}
		>
			{(state) => (
				<>
					<TagsInput.Label class={style.label}>
						Tags (double click does nothing)
					</TagsInput.Label>
					<TagsInput.Control class={style.control}>
						<Items values={state.value()} />
						<TagsInput.Input class={style.input} placeholder="Add a tag…" />
					</TagsInput.Control>
				</>
			)}
		</TagsInput.Root>
	),
});

/** Label, description, error message, validation state, disabled, and read-only. */
export const FormControls = meta.story({
	name: "Form Controls",
	render: () => {
		const [value, setValue] = createSignal<string[]>([]);

		return (
			<div class={style.stack}>
				<TagsInput.Root
					value={value()}
					onChange={setValue}
					required
					validationState={value().length === 0 ? "invalid" : "valid"}
					class={style.wrapper}
				>
					<TagsInput.Label class={style.label}>Skills</TagsInput.Label>
					<TagsInput.Control class={style.control}>
						<Items values={value()} />
						<TagsInput.Input class={style.input} placeholder="Add a skill…" />
					</TagsInput.Control>
					<TagsInput.Description class={style.hint}>
						Add at least one skill.
					</TagsInput.Description>
					<TagsInput.ErrorMessage class={style.error}>
						At least one skill is required.
					</TagsInput.ErrorMessage>
				</TagsInput.Root>

				<TagsInput.Root
					defaultValue={["Solid", "Kobalte"]}
					disabled
					class={style.wrapper}
				>
					{(state) => (
						<>
							<TagsInput.Label class={style.label}>Disabled</TagsInput.Label>
							<TagsInput.Control class={style.control}>
								<Items values={state.value()} />
								<TagsInput.Input class={style.input} />
							</TagsInput.Control>
						</>
					)}
				</TagsInput.Root>

				<TagsInput.Root
					defaultValue={["Solid", "Kobalte"]}
					readOnly
					class={style.wrapper}
				>
					{(state) => (
						<>
							<TagsInput.Label class={style.label}>Read-only</TagsInput.Label>
							<TagsInput.Control class={style.control}>
								<Items values={state.value()} />
								<TagsInput.Input class={style.input} />
							</TagsInput.Control>
							<TagsInput.Description class={style.hint}>
								Tags can't be added, edited or removed.
							</TagsInput.Description>
						</>
					)}
				</TagsInput.Root>
			</div>
		);
	},
});

/** Submits one `name` entry per tag through `TagsInput.HiddenInput`. */
export const HTMLForm = meta.story({
	name: "HTML Form",
	render: () => {
		const [submitted, setSubmitted] = createSignal<string[]>([]);

		return (
			<form
				class={style.wrapper}
				onSubmit={(e) => {
					e.preventDefault();
					setSubmitted(
						new FormData(e.currentTarget).getAll("fruits") as string[],
					);
				}}
			>
				<TagsInput.Root name="fruits" defaultValue={["apple", "banana"]}>
					{(state) => (
						<>
							<TagsInput.Label class={style.label}>Fruits</TagsInput.Label>
							<TagsInput.Control class={style.control}>
								<Items values={state.value()} />
								<TagsInput.Input
									class={style.input}
									placeholder="Add a fruit…"
								/>
							</TagsInput.Control>
							<TagsInput.HiddenInput />
						</>
					)}
				</TagsInput.Root>
				<div>
					<button type="reset">Reset</button>{" "}
					<button type="submit">Submit</button>
				</div>
				<p class={style.hint}>Submitted: {JSON.stringify(submitted())}</p>
			</form>
		);
	},
});
