import { createSignal, For } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import { Chip, Delete, Group, Root } from "../index.tsx";

const meta = preview.meta({
	title: "Components/Chip",
	tags: ["autodocs"],
});

export default meta;

const baseClass =
	"inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium bg-slate-100 text-slate-700 select-none";

const interactiveClass =
	"data-[clickable]:cursor-pointer data-[clickable]:hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500";

const checkedClass =
	"data-[checked]:bg-blue-600 data-[checked]:text-white data-[checked]:hover:bg-blue-700";

const disabledClass =
	"data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed";

const chipClass = `${baseClass} ${interactiveClass} ${checkedClass} ${disabledClass}`;

const deleteButtonClass =
	"inline-flex items-center justify-center rounded-full size-4 hover:bg-slate-300 disabled:cursor-not-allowed disabled:hover:bg-transparent";

/** A static chip: no role, not focusable. */
export const Default = meta.story({
	name: "Default",
	render: () => (
		<div class="flex gap-2 font-sans">
			<Root class={baseClass}>Design</Root>
			<Root class={baseClass}>Engineering</Root>
			<Root class={baseClass}>Product</Root>
		</div>
	),
});

/** Passing `onClick` makes the chip a `button` (focusable, Enter/Space activate it). Use it for one-off actions, not for selection. */
export const Clickable = meta.story({
	name: "Clickable",
	render: () => {
		const [log, setLog] = createSignal("Click a chip");

		return (
			<div class="flex flex-col gap-2 font-sans">
				<div class="flex flex-wrap gap-2">
					<Root class={chipClass} onClick={() => setLog("Showing React repos")}>
						React
					</Root>
					<Root class={chipClass} onClick={() => setLog("Showing Solid repos")}>
						Solid
					</Root>
				</div>
				<p class="text-sm text-slate-500">{log()}</p>
			</div>
		);
	},
});

/** A standalone checkable chip is a `checkbox` with `aria-checked`. Space toggles it. */
export const Checkable = meta.story({
	name: "Checkable",
	render: () => {
		const [checked, setChecked] = createSignal(false);

		return (
			<div class="flex items-center gap-3 font-sans">
				<Root class={chipClass} checked={checked()} onChange={setChecked}>
					Only show open issues
				</Root>
				<span class="text-sm text-slate-500">
					{checked() ? "checked" : "unchecked"}
				</span>
			</div>
		);
	},
});

/** `Chip.Group` with single selection: a `radiogroup` of `radio` chips. Arrow keys move focus and check. */
export const GroupSingle = meta.story({
	name: "Group (single)",
	render: () => {
		const [value, setValue] = createSignal<string | null>("solid");

		return (
			<div class="flex flex-col gap-2 font-sans">
				<Group
					class="flex flex-wrap gap-2"
					aria-label="Framework"
					value={value()}
					onChange={setValue}
				>
					<For each={["react", "solid", "vue", "svelte"]}>
						{(framework) => (
							<Root
								class={chipClass}
								value={framework}
								disabled={framework === "vue"}
							>
								{framework}
							</Root>
						)}
					</For>
				</Group>
				<p class="text-sm text-slate-500">Selected: {value() ?? "none"}</p>
			</div>
		);
	},
});

/** `Chip.Group` with `multiple`: a `group` of `checkbox` chips. Arrow keys move focus; Space toggles. */
export const GroupMultiple = meta.story({
	name: "Group (multiple)",
	render: () => {
		const [value, setValue] = createSignal<string[]>(["bug"]);

		return (
			<div class="flex flex-col gap-2 font-sans">
				<Group
					multiple
					class="flex flex-wrap gap-2"
					aria-label="Labels"
					value={value()}
					onChange={setValue}
				>
					<For each={["bug", "feature", "docs", "question"]}>
						{(label) => (
							<Root class={chipClass} value={label}>
								{label}
							</Root>
						)}
					</For>
				</Group>
				<p class="text-sm text-slate-500">Selected: {value().join(", ")}</p>
			</div>
		);
	},
});

/** A vertical group: Up/Down arrows move focus. */
export const GroupVertical = meta.story({
	name: "Group (vertical)",
	render: () => (
		<Group
			multiple
			orientation="vertical"
			class="flex flex-col items-start gap-2 font-sans"
			aria-label="Notifications"
			defaultValue={["email"]}
		>
			<Root class={chipClass} value="email">
				Email
			</Root>
			<Root class={chipClass} value="sms">
				SMS
			</Root>
			<Root class={chipClass} value="push">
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
			<div class="flex flex-wrap gap-2 font-sans">
				<For each={tags()}>
					{(tag) => (
						<Root class={baseClass}>
							{tag}
							<Delete
								class={deleteButtonClass}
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
				class="flex flex-wrap gap-2 font-sans"
				aria-label="Frameworks"
				value={value()}
				onChange={setValue}
			>
				<For each={tags()}>
					{(tag) => (
						<Root class={chipClass} value={tag}>
							{tag}
							<Delete
								class={deleteButtonClass}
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
		<div class="flex gap-2 font-sans">
			<Root class={chipClass} disabled onClick={() => {}}>
				Archived
			</Root>
			<Root class={chipClass} disabled defaultChecked>
				Locked
			</Root>
			<Root class={`${baseClass} ${disabledClass}`} disabled>
				Read-only
				<Delete class={deleteButtonClass}>✕</Delete>
			</Root>
		</div>
	),
});

/** Decorators are just children; no dedicated slot is needed. */
export const WithDecorators = meta.story({
	name: "With Decorators",
	render: () => (
		<div class="flex gap-2 font-sans">
			<Root class={baseClass}>
				<span aria-hidden="true">●</span>
				Online
			</Root>
			<Root class={chipClass} defaultChecked>
				<span aria-hidden="true">★</span>
				Favorite
			</Root>
		</div>
	),
});
