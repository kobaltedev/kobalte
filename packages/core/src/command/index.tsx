import {
	type CommandDialogCommonProps,
	type CommandDialogOptions,
	type CommandDialogProps,
	type CommandDialogRenderProps,
	CommandDialog as Dialog,
} from "./command-dialog.tsx";
import {
	type CommandEmptyCommonProps,
	type CommandEmptyOptions,
	type CommandEmptyProps,
	type CommandEmptyRenderProps,
	CommandEmpty as Empty,
} from "./command-empty.tsx";
import {
	type CommandGroupCommonProps,
	type CommandGroupOptions,
	type CommandGroupProps,
	type CommandGroupRenderProps,
	CommandGroup as Group,
} from "./command-group.tsx";
import {
	type CommandInputCommonProps,
	type CommandInputOptions,
	type CommandInputProps,
	type CommandInputRenderProps,
	CommandInput as Input,
} from "./command-input.tsx";
import {
	type CommandItemCommonProps,
	type CommandItemOptions,
	type CommandItemProps,
	type CommandItemRenderProps,
	CommandItem as Item,
} from "./command-item.tsx";
import {
	type CommandListCommonProps,
	type CommandListOptions,
	type CommandListProps,
	type CommandListRenderProps,
	CommandList as List,
} from "./command-list.tsx";
import {
	type CommandLoadingCommonProps,
	type CommandLoadingOptions,
	type CommandLoadingProps,
	type CommandLoadingRenderProps,
	CommandLoading as Loading,
} from "./command-loading.tsx";
import {
	type CommandRootCommonProps,
	type CommandRootOptions,
	type CommandRootProps,
	type CommandRootRenderProps,
	CommandRoot as Root,
} from "./command-root.tsx";
import {
	type CommandSeparatorCommonProps,
	type CommandSeparatorOptions,
	type CommandSeparatorProps,
	type CommandSeparatorRenderProps,
	CommandSeparator as Separator,
} from "./command-separator.tsx";

export type {
	CommandDialogCommonProps,
	CommandDialogOptions,
	CommandDialogProps,
	CommandDialogRenderProps,
	CommandEmptyCommonProps,
	CommandEmptyOptions,
	CommandEmptyProps,
	CommandEmptyRenderProps,
	CommandGroupCommonProps,
	CommandGroupOptions,
	CommandGroupProps,
	CommandGroupRenderProps,
	CommandInputCommonProps,
	CommandInputOptions,
	CommandInputProps,
	CommandInputRenderProps,
	CommandItemCommonProps,
	CommandItemOptions,
	CommandItemProps,
	CommandItemRenderProps,
	CommandListCommonProps,
	CommandListOptions,
	CommandListProps,
	CommandListRenderProps,
	CommandLoadingCommonProps,
	CommandLoadingOptions,
	CommandLoadingProps,
	CommandLoadingRenderProps,
	CommandRootCommonProps,
	CommandRootOptions,
	CommandRootProps,
	CommandRootRenderProps,
	CommandSeparatorCommonProps,
	CommandSeparatorOptions,
	CommandSeparatorProps,
	CommandSeparatorRenderProps,
};

export { Dialog, Empty, Group, Input, Item, List, Loading, Root, Separator };

export const Command = Object.assign(Root, {
	Dialog,
	Empty,
	Group,
	Input,
	Item,
	List,
	Loading,
	Separator,
});

export {
	COMMAND_INTL_TRANSLATIONS,
	type CommandIntlTranslations,
} from "./command.intl.ts";
export {
	type CommandContextValue,
	type CommandItemEntry,
	useCommandContext,
} from "./command-context.tsx";
export { type CommandFilter, createCommandFilter } from "./command-score.ts";
