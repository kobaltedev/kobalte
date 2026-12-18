import { createSignal, For } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import { Chip, Delete, Group, Root } from "../index.tsx";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/Chip",
	tags: ["autodocs"],
});

export default meta;

/** A static chip is a `Badge`: not focusable. */
export const Default = meta.story({
	name: "Default",
	render: () => (
		<div class={style.row}>
			<Root class={style.chip}>Design</Root>
			<Root class={style.chip}>Engineering</Root>
			<Root class={style.chip}>Product</Root>
		</div>
	),
});

/** Passing `onClick` makes the chip a `Button` (focusable, Enter/Space activate it). Use it for one-off actions, not for selection. */
export const Clickable = meta.story({
	name: "Clickable",
	render: () => {
		const [log, setLog] = createSignal("Click a chip");

		return (
			<div class={style.column}>
				<div class={style.row}>
					<Root
						class={style.chip}
						onClick={() => setLog("Showing React repos")}
					>
						React
					</Root>
					<Root
						class={style.chip}
						onClick={() => setLog("Showing Solid repos")}
					>
						Solid
					</Root>
				</div>
				<p class={style.hint}>{log()}</p>
			</div>
		);
	},
});

/** A standalone checkable chip is a `Checkbox`: a `<label>` around a native checkbox. Space toggles it. */
export const Checkable = meta.story({
	name: "Checkable",
	render: () => {
		const [checked, setChecked] = createSignal(false);

		return (
			<div class={style.row}>
				<Root class={style.chip} checked={checked()} onChange={setChecked}>
					Only show open issues
				</Root>
				<span class={style.hint}>{checked() ? "checked" : "unchecked"}</span>
			</div>
		);
	},
});

/** `Chip.Group` with single selection is a `RadioGroup`: native radios, so arrow keys move focus and check. */
export const GroupSingle = meta.story({
	name: "Group (single)",
	render: () => {
		const [value, setValue] = createSignal<string | null>("solid");

		return (
			<div class={style.column}>
				<Group
					class={style.row}
					aria-label="Framework"
					value={value()}
					onChange={setValue}
				>
					<For each={["react", "solid", "vue", "svelte"]}>
						{(framework) => (
							<Root
								class={style.chip}
								value={framework}
								disabled={framework === "vue"}
							>
								{framework}
							</Root>
						)}
					</For>
				</Group>
				<p class={style.hint}>Selected: {value() ?? "none"}</p>
			</div>
		);
	},
});

/** `Chip.Group` with `multiple` is a `CheckboxGroup`: each chip is a native checkbox and its own tab stop. Space toggles. */
export const GroupMultiple = meta.story({
	name: "Group (multiple)",
	render: () => {
		const [value, setValue] = createSignal<string[]>(["bug"]);

		return (
			<div class={style.column}>
				<Group
					multiple
					class={style.row}
					aria-label="Labels"
					value={value()}
					onChange={setValue}
				>
					<For each={["bug", "feature", "docs", "question"]}>
						{(label) => (
							<Root class={style.chip} value={label}>
								{label}
							</Root>
						)}
					</For>
				</Group>
				<p class={style.hint}>Selected: {value().join(", ")}</p>
			</div>
		);
	},
});

/** A vertical group. */
export const GroupVertical = meta.story({
	name: "Group (vertical)",
	render: () => (
		<Group
			multiple
			orientation="vertical"
			class={style.column}
			aria-label="Notifications"
			defaultValue={["email"]}
		>
			<Root class={style.chip} value="email">
				Email
			</Root>
			<Root class={style.chip} value="sms">
				SMS
			</Root>
			<Root class={style.chip} value="push">
				Push
			</Root>
		</Group>
	),
});

/** In a static chip, `Chip.Delete` is its own tab stop. */
export const Deletable = meta.story({
	name: "Deletable",
	render: () => {
		const [tags, setTags] = createSignal(["urgent", "bug", "frontend"]);

		return (
			<div class={style.row}>
				<For each={tags()}>
					{(tag) => (
						<Root class={style.chip}>
							{tag}
							<Delete
								class={style.delete}
								onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
								aria-label={`Remove ${tag}`}
							>
								✕
							</Delete>
						</Root>
					)}
				</For>
			</div>
		);
	},
});

/**
 * In an interactive chip, `Chip.Delete` leaves the tab order and the chip triggers it on
 * Delete/Backspace (announced through `aria-keyshortcuts`). Focus moves to a sibling chip.
 */
export const GroupWithDelete = meta.story({
	name: "Group with delete",
	render: () => {
		const [tags, setTags] = createSignal(["solid", "react", "vue", "svelte"]);
		const [value, setValue] = createSignal<string[]>([]);

		const remove = (tag: string) => {
			setTags((prev) => prev.filter((t) => t !== tag));
			setValue((prev) => prev.filter((t) => t !== tag));
		};

		return (
			<Chip.Group
				multiple
				class={style.row}
				aria-label="Frameworks"
				value={value()}
				onChange={setValue}
			>
				<For each={tags()}>
					{(tag) => (
						<Root class={style.chip} value={tag}>
							{tag}
							<Delete
								class={style.delete}
								onClick={() => remove(tag)}
								aria-label={`Remove ${tag}`}
							>
								✕
							</Delete>
						</Root>
					)}
				</For>
			</Chip.Group>
		);
	},
});

/** `disabled` on `Chip.Root` cascades to a nested `Chip.Delete`. */
export const Disabled = meta.story({
	name: "Disabled",
	render: () => (
		<div class={style.row}>
			<Root class={style.chip} disabled onClick={() => {}}>
				Archived
			</Root>
			<Root class={style.chip} disabled defaultChecked>
				Locked
			</Root>
			<Root class={style.chip} disabled>
				Read-only
				<Delete class={style.delete}>✕</Delete>
			</Root>
		</div>
	),
});

/** Decorators are just children; no dedicated slot is needed. */
export const WithDecorators = meta.story({
	name: "With Decorators",
	render: () => (
		<div class={style.row}>
			<Root class={style.chip}>
				<span aria-hidden="true">●</span>
				Online
			</Root>
			<Root class={style.chip} defaultChecked>
				<span aria-hidden="true">★</span>
				Favorite
			</Root>
		</div>
	),
});
