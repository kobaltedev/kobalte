import { TagsInput } from "@kobalte/core/tags-input";
import { createSignal, For } from "solid-js";

import style from "./tags-input.module.css";

function Tags(props: { values: string[] }) {
	return (
		<For each={props.values} keyed={false}>
			{(value, index) => (
				<TagsInput.Item
					value={value()}
					index={index}
					class={style["tags-input__tag"]}
				>
					<TagsInput.ItemPreview class={style["tags-input__tag-preview"]}>
						<TagsInput.ItemText />
						<TagsInput.ItemDeleteTrigger
							class={style["tags-input__tag-delete"]}
						>
							✕
						</TagsInput.ItemDeleteTrigger>
					</TagsInput.ItemPreview>
					<TagsInput.ItemInput class={style["tags-input__tag-edit-input"]} />
				</TagsInput.Item>
			)}
		</For>
	);
}

export function BasicExample() {
	return (
		<TagsInput defaultValue={["Solid", "Kobalte"]} class={style["tags-input"]}>
			{(state) => (
				<>
					<TagsInput.Label class={style["tags-input__label"]}>
						Tags
					</TagsInput.Label>
					<TagsInput.Control class={style["tags-input__control"]}>
						<Tags values={state.value()} />
						<TagsInput.Input
							class={style["tags-input__input"]}
							placeholder="Add a tag…"
						/>
					</TagsInput.Control>
					<TagsInput.ClearTrigger class={style["tags-input__clear"]}>
						Clear all
					</TagsInput.ClearTrigger>
				</>
			)}
		</TagsInput>
	);
}

export function ControlledExample() {
	const [value, setValue] = createSignal(["red", "green"]);

	return (
		<>
			<TagsInput
				value={value()}
				onChange={setValue}
				class={style["tags-input"]}
			>
				<TagsInput.Label class={style["tags-input__label"]}>
					Colors
				</TagsInput.Label>
				<TagsInput.Control class={style["tags-input__control"]}>
					<Tags values={value()} />
					<TagsInput.Input
						class={style["tags-input__input"]}
						placeholder="Add a color…"
					/>
				</TagsInput.Control>
			</TagsInput>
			<p class="not-prose text-sm mt-4">Value: {JSON.stringify(value())}</p>
		</>
	);
}

export function DelimiterExample() {
	return (
		<TagsInput
			delimiter={/[\s,]+/}
			addOnPaste
			blurBehavior="add"
			class={style["tags-input"]}
		>
			{(state) => (
				<>
					<TagsInput.Label class={style["tags-input__label"]}>
						Keywords
					</TagsInput.Label>
					<TagsInput.Control class={style["tags-input__control"]}>
						<Tags values={state.value()} />
						<TagsInput.Input
							class={style["tags-input__input"]}
							placeholder="Type a space, or paste a list…"
						/>
					</TagsInput.Control>
				</>
			)}
		</TagsInput>
	);
}

export function MaxExample() {
	const MAX = 3;
	const [message, setMessage] = createSignal("");

	return (
		<>
			<TagsInput
				defaultValue={["a", "b"]}
				max={MAX}
				onValueInvalid={({ value, reason }) =>
					setMessage(`"${value}" was rejected (${reason}).`)
				}
				class={style["tags-input"]}
			>
				{(state) => (
					<>
						<TagsInput.Label class={style["tags-input__label"]}>
							Up to {MAX} tags ({state.value().length} used)
						</TagsInput.Label>
						<TagsInput.Control class={style["tags-input__control"]}>
							<Tags values={state.value()} />
							<TagsInput.Input
								class={style["tags-input__input"]}
								placeholder={state.isAtMax() ? "" : "Add a tag…"}
							/>
						</TagsInput.Control>
					</>
				)}
			</TagsInput>
			<p class="not-prose text-sm mt-4">{message()}</p>
		</>
	);
}

export function ValidateExample() {
	const reserved = ["admin", "root"];

	return (
		<TagsInput
			sanitizeValue={(value) => value.trim().toLowerCase()}
			validate={({ value }) => !reserved.includes(value)}
			class={style["tags-input"]}
		>
			{(state) => (
				<>
					<TagsInput.Label class={style["tags-input__label"]}>
						Usernames
					</TagsInput.Label>
					<TagsInput.Control class={style["tags-input__control"]}>
						<Tags values={state.value()} />
						<TagsInput.Input
							class={style["tags-input__input"]}
							placeholder="Try “Admin”…"
						/>
					</TagsInput.Control>
				</>
			)}
		</TagsInput>
	);
}

export function ValidationExample() {
	const [value, setValue] = createSignal<string[]>([]);

	const isInvalid = () => value().length === 0;

	return (
		<TagsInput
			value={value()}
			onChange={setValue}
			required
			validationState={isInvalid() ? "invalid" : "valid"}
			class={style["tags-input"]}
		>
			<TagsInput.Label class={style["tags-input__label"]}>
				Skills
			</TagsInput.Label>
			<TagsInput.Control class={style["tags-input__control"]}>
				<Tags values={value()} />
				<TagsInput.Input
					class={style["tags-input__input"]}
					placeholder="Add a skill…"
				/>
			</TagsInput.Control>
			<TagsInput.Description class={style["tags-input__description"]}>
				Add at least one skill.
			</TagsInput.Description>
			<TagsInput.ErrorMessage class={style["tags-input__error-message"]}>
				At least one skill is required.
			</TagsInput.ErrorMessage>
		</TagsInput>
	);
}

export function HTMLFormExample() {
	let formRef: HTMLFormElement | undefined;

	const onSubmit = (e: SubmitEvent) => {
		e.preventDefault();
		e.stopPropagation();
		const formData = new FormData(formRef);
		alert(JSON.stringify(formData.getAll("fruits"), null, 2));
	};

	return (
		<form
			ref={formRef}
			onSubmit={onSubmit}
			class="flex flex-col items-center space-y-6"
		>
			<TagsInput
				name="fruits"
				defaultValue={["apple", "banana"]}
				class={style["tags-input"]}
			>
				{(state) => (
					<>
						<TagsInput.Label class={style["tags-input__label"]}>
							Fruits
						</TagsInput.Label>
						<TagsInput.Control class={style["tags-input__control"]}>
							<Tags values={state.value()} />
							<TagsInput.Input
								class={style["tags-input__input"]}
								placeholder="Add a fruit…"
							/>
						</TagsInput.Control>
						<TagsInput.HiddenInput />
					</>
				)}
			</TagsInput>
			<div class="flex space-x-2">
				<button type="reset" class="kb-button">
					Reset
				</button>
				<button type="submit" class="kb-button-primary">
					Submit
				</button>
			</div>
		</form>
	);
}
