import { Chip } from "@kobalte/core/chip";
import { createSignal, For } from "solid-js";

import style from "./chip.module.css";

export function BasicExample() {
	const [checked, setChecked] = createSignal(false);

	return (
		<Chip class={style.chip} checked={checked()} onChange={setChecked}>
			Only show open issues
		</Chip>
	);
}

export function SingleGroupExample() {
	const [value, setValue] = createSignal<string | null>("solid");

	return (
		<div class={style.stack}>
			<Chip.Group
				class={style.group}
				aria-label="Favorite framework"
				value={value()}
				onChange={setValue}
			>
				<For each={["React", "Solid", "Vue", "Svelte"]}>
					{(framework) => (
						<Chip class={style.chip} value={framework.toLowerCase()}>
							{framework}
						</Chip>
					)}
				</For>
			</Chip.Group>
			<p class={style.caption}>Selected: {value() ?? "none"}</p>
		</div>
	);
}

export function MultipleGroupExample() {
	const [value, setValue] = createSignal<string[]>(["bug"]);

	return (
		<div class={style.stack}>
			<Chip.Group
				multiple
				class={style.group}
				aria-label="Labels"
				value={value()}
				onChange={setValue}
			>
				<For each={["bug", "feature", "docs", "question"]}>
					{(label) => (
						<Chip class={style.chip} value={label}>
							{label}
						</Chip>
					)}
				</For>
			</Chip.Group>
			<p class={style.caption}>Selected: {value().join(", ") || "none"}</p>
		</div>
	);
}

export function ClickableExample() {
	const [message, setMessage] = createSignal("Click a chip");

	return (
		<div class={style.stack}>
			<div class={style.group}>
				<Chip
					class={style.chip}
					onClick={() => setMessage("Showing all React repos")}
				>
					React
				</Chip>
				<Chip
					class={style.chip}
					onClick={() => setMessage("Showing all Solid repos")}
				>
					Solid
				</Chip>
			</div>
			<p class={style.caption}>{message()}</p>
		</div>
	);
}

export function DeletableExample() {
	const [tags, setTags] = createSignal(["Design", "Engineering", "Product"]);

	const removeTag = (tag: string) => {
		setTags((prev) => prev.filter((t) => t !== tag));
	};

	return (
		<div class={style.group}>
			<For each={tags()}>
				{(tag) => (
					<Chip class={style.chip}>
						{tag}
						<Chip.Delete
							class={style["chip__delete-button"]}
							onClick={() => removeTag(tag)}
							aria-label={`Remove ${tag}`}
						>
							✕
						</Chip.Delete>
					</Chip>
				)}
			</For>
		</div>
	);
}

export function GroupWithDeleteExample() {
	const [tags, setTags] = createSignal(["solid", "react", "vue", "svelte"]);
	const [value, setValue] = createSignal<string[]>(["solid"]);

	const removeTag = (tag: string) => {
		setTags((prev) => prev.filter((t) => t !== tag));
		setValue((prev) => prev.filter((t) => t !== tag));
	};

	return (
		<Chip.Group
			multiple
			class={style.group}
			aria-label="Frameworks"
			value={value()}
			onChange={setValue}
		>
			<For each={tags()}>
				{(tag) => (
					<Chip class={style.chip} value={tag}>
						{tag}
						<Chip.Delete
							class={style["chip__delete-button"]}
							onClick={() => removeTag(tag)}
							aria-label={`Remove ${tag}`}
						>
							✕
						</Chip.Delete>
					</Chip>
				)}
			</For>
		</Chip.Group>
	);
}

export function DisabledExample() {
	return (
		<div class={style.group}>
			<Chip class={style.chip} disabled defaultChecked>
				Locked
			</Chip>
			<Chip class={style.chip} disabled>
				Archived
				<Chip.Delete class={style["chip__delete-button"]}>✕</Chip.Delete>
			</Chip>
		</div>
	);
}
