import { type Accessor, createContext, useContext } from "solid-js";
import type { CommandIntlTranslations } from "./command.intl.ts";

/** What an `Command.Item` reports to the root so it can count, group and sort it. */
export interface CommandItemEntry {
	/** The id of the item element. */
	id: string;

	/** The resolved value of the item, `undefined` until it is known. */
	value: string | undefined;

	/** Extra words the item can be found by. */
	keywords: string[];

	/** The id of the `Command.Group` the item belongs to, if any. */
	groupId: string | undefined;

	/** Whether the item ignores filtering. */
	forceMount: boolean;

	/** Whether the item is disabled, so it cannot be highlighted. */
	disabled: boolean;
}

export interface CommandContextValue {
	/** The current search query. */
	search: Accessor<string>;

	/** Updates the search query. */
	setSearch: (search: string) => void;

	/** The value of the highlighted item. */
	value: Accessor<string>;

	/** Updates the highlighted item value. */
	setValue: (value: string) => void;

	/** Whether items are currently being filtered (non-empty search and `shouldFilter`). */
	isFiltering: Accessor<boolean>;

	/** The number of items matching the current search. */
	filteredCount: Accessor<number>;

	/** Whether the command has mounted on the client and items have registered. */
	isMounted: Accessor<boolean>;

	/** The id of the highlighted item element, if it is rendered. */
	selectedItemId: Accessor<string | undefined>;

	/** Whether pointer movement should not change the highlighted item. */
	disablePointerSelection: Accessor<boolean>;

	/** The accessible label of the command menu. */
	label: Accessor<string | undefined>;

	/** The localized default labels. */
	translations: Accessor<CommandIntlTranslations>;

	/** Scores an item value against the current search (1 when not filtering). */
	score: (value: string, keywords: string[]) => number;

	/** Whether a group has at least one matching item. */
	isGroupVisible: (groupId: string) => boolean;

	listId: Accessor<string>;
	inputId: Accessor<string>;
	labelId: Accessor<string>;

	upsertItem: (entry: CommandItemEntry) => void;
	removeItem: (id: string) => void;
	registerGroup: (id: string) => () => void;
	registerSelectHandler: (id: string, handler: () => void) => () => void;
	registerListId: (id: string) => () => void;
	registerInputId: (id: string) => () => void;
	setListInnerRef: (el: HTMLElement | undefined) => void;

	/**
	 * Announces the text of `Command.Empty` or `Command.Loading` through the
	 * root's live region (they are hidden from assistive technology inside the
	 * listbox, where only options and groups belong). Returns the cleanup.
	 */
	registerStatus: (kind: "empty" | "loading", text: string) => () => void;
	generateId: (part: string) => string;
}

export const CommandContext = createContext<CommandContextValue>();

export function useCommandContext() {
	const context = useContext(CommandContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useCommandContext` must be used within a `Command` component",
		);
	}

	return context;
}

export interface CommandGroupContextValue {
	id: Accessor<string>;
	forceMount: Accessor<boolean>;
}

export const CommandGroupContext =
	createContext<CommandGroupContextValue | null>(null);

export function useOptionalCommandGroupContext() {
	return useContext(CommandGroupContext);
}
