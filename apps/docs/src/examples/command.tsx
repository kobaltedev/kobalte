import { Command } from "@kobalte/core/command";
import { createSignal, For, onCleanup, onSettled, Show } from "solid-js";

import style from "./command.module.css";

export function BasicExample() {
	return (
		<Command label="Command menu" class={style.command}>
			<Command.Input
				class={style.command__input}
				placeholder="Type a command or search..."
			/>
			<Command.List class={style.command__list}>
				<Command.Empty class={style.command__empty}>
					No results found.
				</Command.Empty>
				<Command.Group heading="Suggestions" class={style.command__group}>
					<Command.Item class={style.command__item}>Calendar</Command.Item>
					<Command.Item
						class={style.command__item}
						keywords={["emoji", "smiley"]}
					>
						Search Emoji
					</Command.Item>
					<Command.Item class={style.command__item} disabled>
						Calculator
					</Command.Item>
				</Command.Group>
				<Command.Separator class={style.command__separator} />
				<Command.Group heading="Settings" class={style.command__group}>
					<Command.Item class={style.command__item}>
						Profile <span class={style.command__shortcut}>⌘P</span>
					</Command.Item>
					<Command.Item class={style.command__item}>
						Billing <span class={style.command__shortcut}>⌘B</span>
					</Command.Item>
					<Command.Item class={style.command__item}>
						Settings <span class={style.command__shortcut}>⌘S</span>
					</Command.Item>
				</Command.Group>
			</Command.List>
		</Command>
	);
}

export function DialogExample() {
	const [open, setOpen] = createSignal(false);
	const [selected, setSelected] = createSignal<string>();

	onSettled(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
				e.preventDefault();
				setOpen((isOpen) => !isOpen);
			}
		};

		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	});

	const select = (value: string) => {
		setSelected(value);
		setOpen(false);
	};

	return (
		<>
			<button
				type="button"
				class={style.command__trigger}
				onClick={() => setOpen(true)}
			>
				Open command palette <kbd>⌘K</kbd>
			</button>
			<Show when={selected()}>
				<p>Selected: {selected()}</p>
			</Show>
			<Command.Dialog
				open={open()}
				onOpenChange={setOpen}
				label="Command palette"
				overlayClass={style.command__overlay}
				contentClass={style.command__dialog}
				class={style.command}
			>
				<Command.Input
					class={style.command__input}
					placeholder="Type a command or search..."
				/>
				<Command.List class={style.command__list}>
					<Command.Empty class={style.command__empty}>
						No results found.
					</Command.Empty>
					<Command.Group heading="Files" class={style.command__group}>
						<Command.Item class={style.command__item} onSelect={select}>
							New file
						</Command.Item>
						<Command.Item class={style.command__item} onSelect={select}>
							Open file
						</Command.Item>
						<Command.Item class={style.command__item} onSelect={select}>
							Save file
						</Command.Item>
					</Command.Group>
				</Command.List>
			</Command.Dialog>
		</>
	);
}

const FRAMEWORKS = [
	"SolidJS",
	"SolidStart",
	"Svelte",
	"SvelteKit",
	"React",
	"Next.js",
	"Vue",
	"Nuxt",
	"Astro",
	"Qwik",
];

export function ServerSideExample() {
	const [search, setSearch] = createSignal("");
	const [loading, setLoading] = createSignal(false);
	const [results, setResults] = createSignal(FRAMEWORKS);
	let timeout: ReturnType<typeof setTimeout> | undefined;

	onCleanup(() => clearTimeout(timeout));

	// Stand-in for a request to your server.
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
		<Command
			label="Frameworks"
			shouldFilter={false}
			search={search()}
			onSearchChange={onSearchChange}
			class={style.command}
		>
			<Command.Input
				class={style.command__input}
				placeholder="Search frameworks..."
			/>
			<Command.List class={style.command__list}>
				<Show when={loading()}>
					<Command.Loading class={style.command__loading}>
						Searching…
					</Command.Loading>
				</Show>
				<Show when={!loading()}>
					<Command.Empty class={style.command__empty}>
						No framework found.
					</Command.Empty>
				</Show>
				<For each={loading() ? [] : results()}>
					{(item) => (
						<Command.Item class={style.command__item}>{item}</Command.Item>
					)}
				</For>
			</Command.List>
		</Command>
	);
}
