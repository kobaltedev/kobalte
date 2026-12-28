import { createMemo, createSignal, For, Show } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import * as Command from "../index.tsx";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/Command",
	tags: ["autodocs"],
});

export default meta;

function Palette(props: { onSelect?: (value: string) => void }) {
	return (
		<>
			<Command.Input
				class={style.input}
				placeholder="Type a command or search..."
			/>
			<Command.List class={style.list}>
				<Command.Empty class={style.empty}>No results found.</Command.Empty>
				<Command.Group heading="Suggestions" class={style.group}>
					<Command.Item class={style.item} onSelect={props.onSelect}>
						Calendar
					</Command.Item>
					<Command.Item
						class={style.item}
						keywords={["emoji", "smiley"]}
						onSelect={props.onSelect}
					>
						Search Emoji
					</Command.Item>
					<Command.Item class={style.item} disabled onSelect={props.onSelect}>
						Calculator
					</Command.Item>
				</Command.Group>
				<Command.Separator class={style.separator} />
				<Command.Group heading="Settings" class={style.group}>
					<Command.Item class={style.item} onSelect={props.onSelect}>
						Profile <span class={style.shortcut}>⌘P</span>
					</Command.Item>
					<Command.Item class={style.item} onSelect={props.onSelect}>
						Billing <span class={style.shortcut}>⌘B</span>
					</Command.Item>
					<Command.Item class={style.item} onSelect={props.onSelect}>
						Settings <span class={style.shortcut}>⌘S</span>
					</Command.Item>
				</Command.Group>
			</Command.List>
		</>
	);
}

/** Groups, keywords, a disabled item and the empty state. */
export const Default = meta.story({
	name: "Default",
	render: () => {
		const [selected, setSelected] = createSignal("");

		return (
			<div>
				<Command.Root label="Command menu" class={style.root}>
					<Palette onSelect={setSelected} />
				</Command.Root>
				<div class={style.log}>Selected: {selected()}</div>
			</div>
		);
	},
});

/** Arrow keys wrap from the last item back to the first. */
export const Loop = meta.story({
	name: "Loop",
	render: () => (
		<Command.Root label="Command menu" loop class={style.root}>
			<Palette />
		</Command.Root>
	),
});

/** Controlled highlighted value and search. */
export const Controlled = meta.story({
	name: "Controlled",
	render: () => {
		const [value, setValue] = createSignal("Billing");
		const [search, setSearch] = createSignal("");

		return (
			<div>
				<Command.Root
					label="Command menu"
					value={value()}
					onValueChange={setValue}
					search={search()}
					onSearchChange={setSearch}
					class={style.root}
				>
					<Palette />
				</Command.Root>
				<div class={style.log}>
					value: {value()} | search: {search()}
				</div>
			</div>
		);
	},
});

const FRAMEWORKS = [
	"SolidJS",
	"SolidStart",
	"Svelte",
	"SvelteKit",
	"React",
	"Next.js",
	"Vue",
	"Nuxt",
	"Angular",
	"Astro",
	"Qwik",
];

/** `shouldFilter={false}` with items filtered "on the server" and a loading state. */
export const ServerSide = meta.story({
	name: "Server-side filtering",
	render: () => {
		const [search, setSearch] = createSignal("");
		const [loading, setLoading] = createSignal(false);
		const [results, setResults] = createSignal(FRAMEWORKS);
		let timeout: ReturnType<typeof setTimeout> | undefined;

		const onSearchChange = (next: string) => {
			setSearch(next);
			setLoading(true);
			clearTimeout(timeout);
			timeout = setTimeout(() => {
				setResults(
					FRAMEWORKS.filter((item) =>
						item.toLowerCase().includes(next.toLowerCase()),
					),
				);
				setLoading(false);
			}, 400);
		};

		return (
			<Command.Root
				label="Frameworks"
				shouldFilter={false}
				search={search()}
				onSearchChange={onSearchChange}
				class={style.root}
			>
				<Command.Input class={style.input} placeholder="Search frameworks..." />
				<Command.List class={style.list}>
					<Show when={loading()}>
						<Command.Loading class={style.loading}>Searching…</Command.Loading>
					</Show>
					<Show when={!loading()}>
						<Command.Empty class={style.empty}>
							No framework found.
						</Command.Empty>
					</Show>
					<For each={loading() ? [] : results()}>
						{(item) => <Command.Item class={style.item}>{item}</Command.Item>}
					</For>
				</Command.List>
			</Command.Root>
		);
	},
});

/** A custom filter: only items starting with the search match. */
export const CustomFilter = meta.story({
	name: "Custom filter",
	render: () => {
		const filter = (value: string, search: string) =>
			value.toLowerCase().startsWith(search.toLowerCase()) ? 1 : 0;

		return (
			<Command.Root label="Frameworks" filter={filter} class={style.root}>
				<Command.Input class={style.input} placeholder="Starts with..." />
				<Command.List class={style.list}>
					<Command.Empty class={style.empty}>No framework found.</Command.Empty>
					<For each={FRAMEWORKS}>
						{(item) => <Command.Item class={style.item}>{item}</Command.Item>}
					</For>
				</Command.List>
			</Command.Root>
		);
	},
});

/** Open with the button or ⌘K / ctrl+K. */
export const Dialog = meta.story({
	name: "Dialog",
	render: () => {
		const [open, setOpen] = createSignal(false);
		const [selected, setSelected] = createSignal("");

		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
				e.preventDefault();
				setOpen((isOpen) => !isOpen);
			}
		};

		const label = createMemo(() =>
			selected() ? `Selected: ${selected()}` : "Press ⌘K",
		);

		return (
			// biome-ignore lint/a11y/noStaticElementInteractions: story-level ⌘K shortcut
			<div tabindex={-1} onKeyDown={onKeyDown}>
				<button
					type="button"
					class={style.button}
					onClick={() => setOpen(true)}
				>
					Open command palette
				</button>
				<div class={style.log}>{label()}</div>
				<Command.Dialog
					open={open()}
					onOpenChange={setOpen}
					label="Command palette"
					overlayClass={style.overlay}
					contentClass={style.dialog}
					class={style.root}
				>
					<Palette
						onSelect={(value) => {
							setSelected(value);
							setOpen(false);
						}}
					/>
				</Command.Dialog>
			</div>
		);
	},
});
