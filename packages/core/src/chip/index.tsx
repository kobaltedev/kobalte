import {
	type ChipDeleteCommonProps,
	type ChipDeleteOptions,
	type ChipDeleteProps,
	type ChipDeleteRenderProps,
	ChipDelete as Delete,
} from "./chip-delete.tsx";
import {
	type ChipGroupCommonProps,
	type ChipGroupMultipleOptions,
	type ChipGroupOptions,
	type ChipGroupProps,
	type ChipGroupRenderProps,
	type ChipGroupSingleOptions,
	ChipGroup as Group,
} from "./chip-group.tsx";
import {
	type ChipRootCommonProps,
	type ChipRootOptions,
	type ChipRootProps,
	type ChipRootRenderProps,
	ChipRoot as Root,
} from "./chip-root.tsx";

export type {
	ChipDeleteCommonProps,
	ChipDeleteOptions,
	ChipDeleteProps,
	ChipDeleteRenderProps,
	ChipGroupCommonProps,
	ChipGroupMultipleOptions,
	ChipGroupOptions,
	ChipGroupProps,
	ChipGroupRenderProps,
	ChipGroupSingleOptions,
	ChipRootCommonProps,
	ChipRootOptions,
	ChipRootProps,
	ChipRootRenderProps,
};
export { Delete, Group, Root };

export const Chip = Object.assign(Root, {
	Delete,
	Group,
});

export {
	CHIP_INTL_TRANSLATIONS,
	type ChipIntlTranslations,
} from "./chip.intl.ts";
export { type ChipContextValue, useChipContext } from "./chip-context.tsx";
export {
	type ChipGroupContextValue,
	useChipGroupContext,
} from "./chip-group-context.tsx";
