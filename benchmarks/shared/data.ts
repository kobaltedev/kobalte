export interface SwitchItem {
	id: string;
	label: string;
	defaultChecked: boolean;
}

export interface SelectOption {
	value: string;
	label: string;
}

export const SWITCH_COUNT = 1000;
export const DIALOG_SIBLING_COUNT = 1000;
export const SELECT_OPTION_COUNT = 500;

export const SWITCH_ITEMS: SwitchItem[] = Array.from(
	{ length: SWITCH_COUNT },
	(_, i) => ({
		id: `switch-${i}`,
		label: `Setting ${i + 1}`,
		defaultChecked: i % 3 === 0,
	}),
);

export const DIALOG_SIBLINGS: string[] = Array.from(
	{ length: DIALOG_SIBLING_COUNT },
	(_, i) => `Item ${i + 1}`,
);

export const SELECT_OPTIONS: SelectOption[] = Array.from(
	{ length: SELECT_OPTION_COUNT },
	(_, i) => ({
		value: `opt-${String(i + 1).padStart(3, "0")}`,
		label: `Option ${String(i + 1).padStart(3, "0")}`,
	}),
);

export const COMPOSITE_TABS = [
	{ id: "general", label: "General", content: "General workspace settings." },
	{
		id: "security",
		label: "Security",
		content: "Two-factor and session rules.",
	},
	{ id: "billing", label: "Billing", content: "Plan, invoices, and usage." },
] as const;

export const COMPOSITE_SELECT_OPTIONS: SelectOption[] = Array.from(
	{ length: 25 },
	(_, i) => ({
		value: `region-${i + 1}`,
		label: `Region ${i + 1}`,
	}),
);

export const COMPOSITE_RADIOS = [
	{ value: "standard", label: "Standard" },
	{ value: "performance", label: "Performance" },
	{ value: "enterprise", label: "Enterprise" },
] as const;

export const COMPOSITE_MENU_ITEMS = [
	{ id: "duplicate", label: "Duplicate" },
	{ id: "archive", label: "Archive" },
	{ id: "export", label: "Export CSV" },
	{ id: "delete", label: "Delete" },
] as const;
