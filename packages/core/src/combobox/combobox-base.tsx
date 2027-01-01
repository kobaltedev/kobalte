/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/ba727bdc0c4a57626131e84d9c9b661d0b65b754/packages/@react-stately/combobox/src/useComboBoxState.ts
 * https://github.com/adobe/react-spectrum/blob/ba727bdc0c4a57626131e84d9c9b661d0b65b754/packages/@react-aria/combobox/src/useComboBox.ts
 */

import type { ValidationState } from "@kobalte/utils";
import { createControllableSignal } from "@solid-primitives/controlled-signal";
import { createFormResetListener } from "@solid-primitives/form";
import { isAppleDevice } from "@solid-primitives/platform";
import { createPresence } from "@solid-primitives/presence";
import { access } from "@solid-primitives/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	type Component,
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	omit,
	untrack,
} from "solid-js";
import {
	createFormControl,
	FORM_CONTROL_PROP_NAMES,
	FormControlContext,
	type FormControlDataSet,
} from "../form-control/index.ts";
import { createFilter } from "../i18n/create-filter.ts";
import { createListState, ListKeyboardDelegate } from "../list/index.ts";
import { announce } from "../live-announcer/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { Popper, type PopperRootOptions } from "../popper/index.tsx";
import {
	type CollectionNode,
	getItemCount,
} from "../primitives/create-collection/index.ts";
import { createDisclosureState } from "../primitives/create-disclosure-state/index.ts";
import { createRegisterId } from "../primitives/create-register-id/index.ts";
import {
	createSelectableCollection,
	type FocusStrategy,
	type KeyboardDelegate,
	Selection,
	type SelectionBehavior,
	type SelectionMode,
} from "../selection/index.ts";
import {
	COMBOBOX_INTL_TRANSLATIONS,
	type ComboboxIntlTranslations,
} from "./combobox.intl.ts";
import {
	ComboboxContext,
	type ComboboxContextValue,
	type ComboboxDataSet,
} from "./combobox-context.tsx";
import type { ComboboxTriggerMode } from "./types.ts";

export interface ComboboxBaseItemComponentProps<Option> {
	/** The item to render. */
	item: CollectionNode<Option>;
}

export interface ComboboxBaseSectionComponentProps<OptGroup> {
	/** The section to render. */
	section: CollectionNode<OptGroup>;
}

export interface ComboboxBaseOptions<Option, OptGroup = never>
	extends Omit<
		PopperRootOptions,
		"anchorRef" | "contentRef" | "onCurrentPlacementChange"
	> {
	/** Prevents input reset on combobox blur when content is displayed. */
	noResetInputOnBlur?: boolean;

	/** The localized strings of the component. */
	translations?: ComboboxIntlTranslations;

	/** The controlled open state of the combobox. */
	open?: boolean;

	/**
	 * The default open state when initially rendered.
	 * Useful when you do not need to control the open state.
	 */
	defaultOpen?: boolean;

	/**
	 * Event handler called when the open state of the combobox changes.
	 * Returns the new open state and the action that caused the opening of the menu.
	 */
	onOpenChange?: (isOpen: boolean, triggerMode?: ComboboxTriggerMode) => void;

	/** Handler that is called when the combobox input value changes. */
	onInputChange?: (value: string) => void;

	/** The controlled value of the combobox. */
	value?: Option[];

	/**
	 * The value of the combobox when initially rendered.
	 * Useful when you do not need to control the value.
	 */
	defaultValue?: Option[];

	/** Event handler called when the value changes. */
	onChange?: (value: Option[]) => void;

	/** The interaction required to display the combobox menu. */
	triggerMode?: ComboboxTriggerMode;

	/** The content that will be rendered when no value or defaultValue is set. */
	placeholder?: JSX.Element;

	/** An array of options to display as the available options. */
	options: Array<Option | OptGroup>;

	/**
	 * Property name or getter function to use as the value of an option.
	 * This is the value that will be submitted when the combobox is part of a `<form>`.
	 */
	optionValue?:
		| keyof Exclude<Option, null>
		| ((option: Exclude<Option, null>) => string | number);

	/** Property name or getter function to use as the text value of an option for typeahead purpose. */
	optionTextValue?:
		| keyof Exclude<Option, null>
		| ((option: Exclude<Option, null>) => string);

	/**
	 * Property name or getter function to use as the label of an option.
	 * This is the string representation of the option to display in the `Combobox.Input`.
	 */
	optionLabel?:
		| keyof Exclude<Option, null>
		| ((option: Exclude<Option, null>) => string);

	/** Property name or getter function to use as the disabled flag of an option. */
	optionDisabled?:
		| keyof Exclude<Option, null>
		| ((option: Exclude<Option, null>) => boolean);

	/** Property name that refers to the children options of an option group. */
	optionGroupChildren?: keyof Exclude<OptGroup, null>;

	/** An optional keyboard delegate to override the default. */
	keyboardDelegate?: KeyboardDelegate;

	/** The filter function used to determine if an option should be included in the combo box list. */
	defaultFilter?:
		| "startsWith"
		| "endsWith"
		| "contains"
		| ((option: Exclude<Option, null>, inputValue: string) => boolean);

	/** Whether focus should wrap around when the end/start is reached. */
	shouldFocusWrap?: boolean;

	/** Whether the combobox allows the menu to be open when the collection is empty. */
	allowsEmptyCollection?: boolean;

	/** The type of selection that is allowed in the select. */
	selectionMode?: Exclude<SelectionMode, "none">;

	/** How multiple selection should behave in the select. */
	selectionBehavior?: SelectionBehavior;

	/** Whether onValueChange should fire even if the new set of keys is the same as the last. */
	allowDuplicateSelectionEvents?: boolean;

	/** Whether the combobox allows empty selection. */
	disallowEmptySelection?: boolean;

	/** Whether the combobox closes after selection. */
	closeOnSelection?: boolean;

	/**
	 * When `selectionMode` is "multiple".
	 * Whether the last selected option should be removed when the user press the Backspace key and the input is empty.
	 */
	removeOnBackspace?: boolean;

	/** Whether the combobox uses virtual scrolling. */
	virtualized?: boolean;

	/** When NOT virtualized, the component to render as an item in the `Combobox.Listbox`. */
	itemComponent?: Component<ComboboxBaseItemComponentProps<Option>>;

	/** When NOT virtualized, the component to render as a section in the `Combobox.Listbox`. */
	sectionComponent?: Component<ComboboxBaseSectionComponentProps<OptGroup>>;

	/**
	 * Whether the combobox should be the only visible content for screen readers.
	 * When set to `true`:
	 * - interaction with outside elements will be disabled.
	 * - scroll will be locked.
	 * - focus will be locked inside the select content.
	 * - elements outside the combobox content will not be visible for screen readers.
	 */
	modal?: boolean;

	/** Whether the scroll should be locked even if the combobox is not modal. */
	preventScroll?: boolean;

	/**
	 * Used to force mounting the combobox (portal, positioner and content) when more control is needed.
	 * Useful when controlling animation with SolidJS animation libraries.
	 */
	forceMount?: boolean;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * The name of the combobox.
	 * Submitted with its owning form as part of a name/value pair.
	 */
	name?: string;

	/** Whether the combobox should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must select an item before the owning form can be submitted. */
	required?: boolean;

	/** Whether the combobox is disabled. */
	disabled?: boolean;

	/** Whether the combobox is read only. */
	readOnly?: boolean;
}

export interface ComboboxBaseCommonProps<_T extends HTMLElement = HTMLElement> {
	id: string;
}

export interface ComboboxBaseRenderProps
	extends ComboboxBaseCommonProps,
		FormControlDataSet,
		ComboboxDataSet {
	role: "group";
}

export type ComboboxBaseProps<
	Option,
	OptGroup = never,
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ComboboxBaseOptions<Option, OptGroup> &
	Partial<ComboboxBaseCommonProps<ElementOf<T>>>;

/**
 * Base component for a combobox, provide context for its children.
 */
export function ComboboxBase<
	Option,
	OptGroup = never,
	T extends ValidComponent = "div",
>(props: PolymorphicProps<T, ComboboxBaseProps<Option, OptGroup, T>>) {
	const defaultId = `combobox-${createUniqueId()}`;

	const filter = createFilter({ sensitivity: "base" });

	const mergedProps = merge(
		{
			id: defaultId,
			selectionMode: "single",
			allowsEmptyCollection: false,
			disallowEmptySelection: false,
			allowDuplicateSelectionEvents: true,
			closeOnSelection: untrack(() => props.selectionMode === "single"),
			removeOnBackspace: true,
			gutter: 8,
			sameWidth: true,
			modal: false,
			defaultFilter: "contains",
			triggerMode: "input",
			translations: COMBOBOX_INTL_TRANSLATIONS,
		} as const,
		props as ComboboxBaseProps<Option, OptGroup>,
	);

	const _rest = omit(
		mergedProps,
		"noResetInputOnBlur",
		"translations",
		"itemComponent",
		"sectionComponent",
		"open",
		"defaultOpen",
		"onOpenChange",
		"onInputChange",
		"value",
		"defaultValue",
		"onChange",
		"triggerMode",
		"placeholder",
		"options",
		"optionValue",
		"optionTextValue",
		"optionLabel",
		"optionDisabled",
		"optionGroupChildren",
		"keyboardDelegate",
		"allowDuplicateSelectionEvents",
		"disallowEmptySelection",
		"defaultFilter",
		"shouldFocusWrap",
		"allowsEmptyCollection",
		"closeOnSelection",
		"removeOnBackspace",
		"selectionBehavior",
		"selectionMode",
		"virtualized",
		"modal",
		"preventScroll",
		"forceMount",
	);
	const popperProps = omit(_rest, ...FORM_CONTROL_PROP_NAMES);
	const formControlProps = omit(
		_rest,
		"getAnchorRect",
		"placement",
		"gutter",
		"shift",
		"flip",
		"slide",
		"overlap",
		"sameWidth",
		"fitViewport",
		"hideWhenDetached",
		"detachedPadding",
		"arrowPadding",
		"overflowPadding",
		"boundary",
	);
	const others = omit(
		_rest,
		"getAnchorRect",
		"placement",
		"gutter",
		"shift",
		"flip",
		"slide",
		"overlap",
		"sameWidth",
		"fitViewport",
		"hideWhenDetached",
		"detachedPadding",
		"arrowPadding",
		"overflowPadding",
		"boundary",
		...FORM_CONTROL_PROP_NAMES,
	);

	const [listboxId, setListboxId] = createSignal<string | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	const [controlRef, setControlRef] = createSignal<HTMLElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [inputRef, setInputRef] = createSignal<HTMLInputElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [triggerRef, setTriggerRef] = createSignal<HTMLElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [contentRef, setContentRef] = createSignal<HTMLElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [listboxRef, setListboxRef] = createSignal<HTMLElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	const [focusStrategy, setFocusStrategy] = createSignal<
		FocusStrategy | boolean
	>(false);

	const [isInputFocused, setIsInputFocusedState] = createSignal(false);

	const [showAllOptions, setShowAllOptions] = createSignal(false);

	const disclosureState = createDisclosureState({
		open: () => mergedProps.open,
		defaultOpen: () => mergedProps.defaultOpen,
		onOpenChange: (isOpen) =>
			mergedProps.onOpenChange?.(isOpen, openTriggerMode),
	});

	const [inputValue, setInputValue] = createControllableSignal<string>({
		defaultValue: () => "",
		onChange: (value) => {
			mergedProps.onInputChange?.(value);

			// Remove selection when input is cleared and value is uncontrolled (in single selection mode).
			// If controlled, this is the application developer's responsibility.
			if (
				value === "" &&
				mergedProps.selectionMode === "single" &&
				!listState.selectionManager().isEmpty() &&
				mergedProps.value === undefined
			) {
				// Bypass `disallowEmptySelection`.
				listState.selectionManager().setSelectedKeys([]);
			}

			// Clear focused key when input value changes.
			listState.selectionManager().setFocusedKey(undefined);

			// Display filtered collection again when input value changes.
			setShowAllOptions(false);
		},
	});

	const getOptionValue = (option: Option) => {
		const optionValue = mergedProps.optionValue;

		if (optionValue == null) {
			// If no `optionValue`, the option itself is the value (ex: string[] of options).
			return String(option);
		}

		// Get the value from the option object as a string.
		return String(
			typeof optionValue === "function"
				? optionValue(option as any)
				: (option as any)[optionValue],
		);
	};

	const getOptionLabel = (option: Option) => {
		const optionLabel = mergedProps.optionLabel;

		if (optionLabel == null) {
			// If no `optionLabel`, the option itself is the label (ex: string[] of options).
			return String(option);
		}

		// Get the label from the option object as a string.
		return String(
			typeof optionLabel === "function"
				? optionLabel(option as any)
				: (option as any)[optionLabel],
		);
	};

	const getOptionTextValue = (option: Option) => {
		const optionTextValue = mergedProps.optionTextValue;

		if (optionTextValue == null) {
			// If no `optionTextValue`, the option itself is the label (ex: string[] of options).
			return String(option);
		}

		// Get the label from the option object as a string.
		return String(
			typeof optionTextValue === "function"
				? optionTextValue(option as any)
				: (option as any)[optionTextValue],
		);
	};

	// All options flattened without option groups.
	const allOptions = createMemo(() => {
		const optionGroupChildren = mergedProps.optionGroupChildren;

		// The combobox doesn't contains option groups.
		if (optionGroupChildren == null) {
			return mergedProps.options as Option[];
		}

		return mergedProps.options!.flatMap(
			(item) =>
				((item as any)[optionGroupChildren] as Option[]) ?? (item as Option),
		);
	});

	// Filtered options with same structure as `mergedProps.options`
	const filterOptions = (): Option[] | OptGroup[] => {
		// Read inputValue() directly here so the memo tracks it as a dependency.
		// Reading it only inside a .filter() callback is unreliable in Solid 2.0.
		const inputVal = inputValue() ?? "";
		const defaultFilter = mergedProps.defaultFilter;
		const optionGroupChildren = mergedProps.optionGroupChildren;

		const filterFn = (option: Option): boolean => {
			if (typeof defaultFilter === "function") {
				return defaultFilter(option as any, inputVal) ?? false;
			}

			const textVal = getOptionTextValue(option);

			switch (defaultFilter) {
				case "startsWith":
					return filter.startsWith(textVal, inputVal);
				case "endsWith":
					return filter.endsWith(textVal, inputVal);
				case "contains":
					return filter.contains(textVal, inputVal);
				default:
					return true;
			}
		};

		// The combobox doesn't contains option groups.
		if (optionGroupChildren == null) {
			return (mergedProps.options as Option[]).filter(filterFn);
		}

		const filteredGroups: OptGroup[] = [];
		for (const optGroup of mergedProps.options as OptGroup[]) {
			const filteredChildrenOptions = (
				(optGroup as any)[optionGroupChildren] as Option[]
			).filter(filterFn);
			if (filteredChildrenOptions.length === 0) continue;

			const filteredGroup = {
				...optGroup,
				[optionGroupChildren]: filteredChildrenOptions,
			} as OptGroup;
			filteredGroupSources.set(filteredGroup as object, optGroup as object);
			filteredGroups.push(filteredGroup);
		}

		return filteredGroups;
	};

	const filteredOptions = createMemo<(Option | OptGroup)[]>((prev) =>
		keepSameOptions(prev, filterOptions(), mergedProps.optionGroupChildren),
	);

	const { isMounted: contentPresent, isExiting: contentExiting } =
		createPresence(
			() => mergedProps.forceMount || disclosureState.isOpen() || undefined,
			{ transitionDuration: 0, animations: true, element: contentRef },
		);

	const displayedOptions = createMemo<(Option | OptGroup)[]>((prev) => {
		// While the content is exiting, freeze the displayed options so the
		// popover contents don't change as the combobox closes. A force mounted
		// content never exits, so its options keep following the input and the
		// options while closed (typing reopens it from that collection).
		if (contentExiting() && prev !== undefined) {
			return prev;
		}

		return keepSameOptions(
			prev,
			showAllOptions() ? mergedProps.options! : filteredOptions(),
			mergedProps.optionGroupChildren,
		);
	});

	// Track what action is attempting to open the combobox.
	let openTriggerMode: ComboboxTriggerMode | undefined = "focus";

	const getOptionsFromValues = (values: Set<string>): Option[] => {
		return [...values]
			.map((value) =>
				allOptions().find((option) => getOptionValue(option) === value),
			)
			.filter((option) => option != null) as Option[];
	};

	// Set by `removeOptionFromSelection(option, false)` to skip the "focus the
	// input" side effect below for that one selection change — used when the
	// caller is managing focus itself (e.g. roving focus between chips).
	let suppressInputFocusOnSelectionChange = false;

	const listState = createListState({
		selectedKeys: () => {
			if (mergedProps.value != null) {
				return mergedProps.value.map(getOptionValue);
			}

			return mergedProps.value;
		},
		defaultSelectedKeys: () => {
			if (mergedProps.defaultValue != null) {
				return mergedProps.defaultValue.map(getOptionValue);
			}

			return mergedProps.defaultValue;
		},
		onSelectionChange: (selectedKeys) => {
			mergedProps.onChange?.(getOptionsFromValues(selectedKeys));

			if (mergedProps.closeOnSelection) {
				// Only close if an option is selected.
				// Prevents the combobox to close and reopen when the input is cleared.
				if (disclosureState.isOpen() && selectedKeys.size > 0) {
					close();
					setTimeout(close);
				}
			}

			// A caller removing a selected option while managing focus itself
			// (e.g. arrow-key navigation between already-selected chips) opts
			// out of this via `removeOptionFromSelection(option, false)`.
			if (suppressInputFocusOnSelectionChange) {
				suppressInputFocusOnSelectionChange = false;
				return;
			}

			const inputEl = inputRef();

			if (inputEl) {
				// Move cursor to the end of the input.
				inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);

				inputEl.focus({ preventScroll: true });
			}
		},
		allowDuplicateSelectionEvents: () =>
			access(mergedProps.allowDuplicateSelectionEvents),
		disallowEmptySelection: () => mergedProps.disallowEmptySelection,
		selectionBehavior: () => access(mergedProps.selectionBehavior),
		selectionMode: () => mergedProps.selectionMode,
		dataSource: displayedOptions,
		getKey: () =>
			(mergedProps.optionValue ?? ((item: any) => String(item))) as any,
		getTextValue: () =>
			(mergedProps.optionTextValue ?? ((item: any) => String(item))) as any,
		getDisabled: () => mergedProps.optionDisabled as any,
		getSectionChildren: () => mergedProps.optionGroupChildren as any,
	});

	const selectedOptions = createMemo(() => {
		return getOptionsFromValues(listState.selectionManager().selectedKeys());
	});

	const removeOptionFromSelection = (option: Option, focusInput = true) => {
		if (!focusInput) {
			suppressInputFocusOnSelectionChange = true;
		}

		try {
			listState.selectionManager().toggleSelection(getOptionValue(option));
		} finally {
			suppressInputFocusOnSelectionChange = false;
		}
	};

	const open = (
		focusStrategy: FocusStrategy | boolean,
		triggerMode?: ComboboxTriggerMode,
	) => {
		// If set to only open manually, ignore other triggers
		if (mergedProps.triggerMode === "manual" && triggerMode !== "manual") {
			return;
		}

		// Show all option if menu is manually opened.
		const showAllOptions = setShowAllOptions(triggerMode === "manual");

		const hasOptions = showAllOptions
			? mergedProps.options!.length > 0
			: filteredOptions().length > 0;

		// Don't open if there is no option.
		if (!hasOptions && !mergedProps.allowsEmptyCollection) {
			return;
		}

		openTriggerMode = triggerMode;
		setFocusStrategy(focusStrategy);
		disclosureState.open();

		let focusedKey = listState.selectionManager().firstSelectedKey();

		if (focusedKey == null) {
			if (focusStrategy === "first") {
				focusedKey = listState.collection().getFirstKey();
			} else if (focusStrategy === "last") {
				focusedKey = listState.collection().getLastKey();
			}
		}

		listState.selectionManager().setFocused(true);
		listState.selectionManager().setFocusedKey(focusedKey);
	};

	const close = () => {
		disclosureState.close();

		listState.selectionManager().setFocused(false);
		listState.selectionManager().setFocusedKey(undefined);
	};

	const toggle = (
		focusStrategy: FocusStrategy | boolean,
		triggerMode?: ComboboxTriggerMode,
	) => {
		if (disclosureState.isOpen()) {
			close();
		} else {
			open(focusStrategy, triggerMode);
		}
	};

	const { formControlContext } = createFormControl(formControlProps);

	createFormResetListener(inputRef, () => {
		const defaultSelectedKeys = mergedProps.defaultValue
			? [...mergedProps.defaultValue].map(getOptionValue)
			: new Selection();

		listState.selectionManager().setSelectedKeys(defaultSelectedKeys);
	});

	// By default, a KeyboardDelegate is provided which uses the DOM to query layout information (e.g. for page up/page down).
	const delegate = createMemo(() => {
		const keyboardDelegate = access(mergedProps.keyboardDelegate);

		if (keyboardDelegate) {
			return keyboardDelegate;
		}

		return new ListKeyboardDelegate(
			listState.collection,
			listboxRef,
			undefined,
		);
	});

	// Use `createSelectableCollection` to get the keyboard handlers to apply to the input.
	const selectableCollection = createSelectableCollection(
		{
			selectionManager: () => listState.selectionManager(),
			keyboardDelegate: delegate,
			disallowTypeAhead: true,
			disallowEmptySelection: true,
			// Ctrl+A belongs to the text input (select all text), not the listbox.
			disallowSelectAll: true,
			shouldFocusWrap: () => mergedProps.shouldFocusWrap,
			// Prevent item scroll behavior from being applied here, handled in the Listbox component.
			isVirtualized: true,
		},
		inputRef,
	);

	const setIsInputFocused = (isFocused: boolean) => {
		if (isFocused && mergedProps.triggerMode === "focus") {
			open(false, "focus");
		}

		setIsInputFocusedState(isFocused);
		listState.selectionManager().setFocused(isFocused);
	};

	const activeDescendant = createMemo(() => {
		const focusedKey = listState.selectionManager().focusedKey();

		if (focusedKey) {
			return listboxRef()?.querySelector(
				`[data-key="${CSS.escape(focusedKey)}"]`,
			)?.id;
		}

		return undefined;
	});

	// Runs as an effect callback (untracked by design), so every prop read here,
	// including the ones inside getOptionValue/getOptionLabel, is explicitly
	// untracked: none of them may re-trigger the reset.
	const resetInputValue = (selectedKeys: Set<string>) =>
		untrack(() => {
			const noResetInputOnBlur = mergedProps.noResetInputOnBlur;
			if (mergedProps.selectionMode === "single") {
				const selectedKey = [...selectedKeys][0];

				const selectedOption = allOptions().find(
					(option) => getOptionValue(option) === selectedKey,
				);
				if (noResetInputOnBlur && !selectedOption) return;
				setInputValue(selectedOption ? getOptionLabel(selectedOption) : "");
			} else {
				if (noResetInputOnBlur) return;
				setInputValue("");
			}
		});

	const renderItem = (item: CollectionNode) => {
		return mergedProps.itemComponent?.({ item });
	};

	const renderSection = (section: CollectionNode) => {
		return mergedProps.sectionComponent?.({ section });
	};

	// Reset input value when selection change
	createEffect(
		() => listState.selectionManager().selectedKeys(),
		resetInputValue,
	);

	// VoiceOver has issues with announcing aria-activedescendant properly on change.
	// We use a live region announcer to announce focus changes manually.
	let lastAnnouncedFocusedKey = "";

	createEffect(
		() => {
			const focusedKey = listState.selectionManager().focusedKey() ?? "";
			const focusedItem = listState.collection().getItem(focusedKey);
			const isSelected = focusedKey
				? listState.selectionManager().isSelected(focusedKey)
				: false;
			return { focusedKey, focusedItem, isSelected };
		},
		({ focusedKey, focusedItem, isSelected }) => {
			if (
				isAppleDevice &&
				focusedItem != null &&
				focusedKey !== lastAnnouncedFocusedKey
			) {
				const announcement =
					untrack(() => mergedProps.translations)?.focusAnnouncement(
						focusedItem?.textValue || "",
						isSelected,
					) ?? "";
				announce(announcement);
			}
			if (focusedKey) {
				lastAnnouncedFocusedKey = focusedKey;
			}
		},
	);

	// Announce the number of available suggestions when it changes.
	let lastOptionCount = untrack(() => getItemCount(listState.collection()));
	let lastOpen = untrack(() => disclosureState.isOpen());

	createEffect(
		() => {
			const optionCount = getItemCount(listState.collection());
			const isOpen = disclosureState.isOpen();
			const focusedKey = listState.selectionManager().focusedKey();
			return { optionCount, isOpen, focusedKey };
		},
		({ optionCount, isOpen, focusedKey }) => {
			// Only announce the number of options available when the menu opens if there is no
			// focused item, otherwise screen readers will typically read e.g. "1 of 6".
			// The exception is VoiceOver since this isn't included in the message above.
			const didOpenWithoutFocusedItem =
				isOpen !== lastOpen && (focusedKey == null || isAppleDevice);

			if (
				isOpen &&
				(didOpenWithoutFocusedItem || optionCount !== lastOptionCount)
			) {
				const announcement =
					untrack(() => mergedProps.translations)?.countAnnouncement(
						optionCount,
					) ?? "";
				announce(announcement);
			}

			lastOptionCount = optionCount;
			lastOpen = isOpen;
		},
	);

	// Announce when a selection occurs for VoiceOver.
	// Other screen readers typically do this automatically.
	let lastAnnouncedSelectedKey = "";

	createEffect(
		() => {
			const lastSelectedKey =
				[...listState.selectionManager().selectedKeys()].pop() ?? "";
			const lastSelectedItem = listState.collection().getItem(lastSelectedKey);
			return { lastSelectedKey, lastSelectedItem };
		},
		({ lastSelectedKey, lastSelectedItem }) => {
			if (
				isAppleDevice &&
				untrack(isInputFocused) &&
				lastSelectedItem &&
				lastSelectedKey !== lastAnnouncedSelectedKey
			) {
				const announcement =
					untrack(() => mergedProps.translations)?.selectedAnnouncement(
						lastSelectedItem?.textValue || "",
					) ?? "";
				announce(announcement);
			}
			if (lastSelectedKey) {
				lastAnnouncedSelectedKey = lastSelectedKey;
			}
		},
	);

	const dataset: Accessor<ComboboxDataSet> = createMemo(() => ({
		"data-expanded": disclosureState.isOpen() ? "" : undefined,
		"data-closed": !disclosureState.isOpen() ? "" : undefined,
	}));

	const context: ComboboxContextValue = {
		dataset,
		isOpen: disclosureState.isOpen,
		isDisabled: () => formControlContext.isDisabled() ?? false,
		isMultiple: () => access(mergedProps.selectionMode) === "multiple",
		isVirtualized: () => mergedProps.virtualized ?? false,
		isModal: () => mergedProps.modal ?? false,
		preventScroll: () => mergedProps.preventScroll ?? context.isModal(),
		allowsEmptyCollection: () => mergedProps.allowsEmptyCollection ?? false,
		shouldFocusWrap: () => mergedProps.shouldFocusWrap ?? false,
		removeOnBackspace: () => mergedProps.removeOnBackspace ?? true,
		selectedOptions,
		isInputFocused,
		contentPresent,
		autoFocus: focusStrategy,
		inputValue,
		triggerMode: () => mergedProps.triggerMode!,
		activeDescendant,
		controlRef,
		inputRef,
		triggerRef,
		contentRef,
		listState: () => listState,
		keyboardDelegate: delegate,
		listboxId,
		triggerAriaLabel: () => mergedProps.translations?.triggerLabel,
		listboxAriaLabel: () => mergedProps.translations?.listboxLabel,
		setIsInputFocused,
		resetInputValue,
		setInputValue,
		setControlRef,
		setInputRef,
		setTriggerRef,
		setContentRef,
		setListboxRef,
		open,
		close,
		toggle,
		placeholder: () => mergedProps.placeholder,
		renderItem,
		renderSection,
		removeOptionFromSelection,
		onInputKeyDown: (e) => selectableCollection.onKeyDown(e),
		generateId: (suffix: string) =>
			`${untrack(() => access(formControlProps.id))}-${suffix}`,
		registerListboxId: createRegisterId(setListboxId),
	};

	return (
		<FormControlContext value={formControlContext}>
			<ComboboxContext value={context}>
				<Popper anchorRef={controlRef} contentRef={contentRef} {...popperProps}>
					<Polymorphic<ComboboxBaseRenderProps>
						as="div"
						role="group"
						id={access(formControlProps.id)!}
						{...formControlContext.dataset()}
						{...dataset()}
						{...others}
					/>
				</Popper>
			</ComboboxContext>
		</FormControlContext>
	);
}

/**
 * The option group each filtered group copy was made from. Lets
 * `keepSameOptions` tell a fresh copy of the same group (which filtering makes
 * on every run) from a different group that only has equal fields.
 */
const filteredGroupSources = new WeakMap<object, object>();

const groupSource = (group: object) => filteredGroupSources.get(group) ?? group;

/**
 * Returns `prev` when `next` lists the same options (and option groups with the
 * same options), so a change that leaves the list as it was, like typing a
 * character that matches the same options, keeps the memo's output stable.
 *
 * Two groups that aren't the same object only count as the same when they come
 * from the same source group and list the same children, so groups the app
 * recreates with equal fields still reach `sectionComponent` as new objects.
 */
function keepSameOptions<T extends unknown[]>(
	prev: T | undefined,
	next: T,
	optionGroupChildren: PropertyKey | undefined,
): T {
	if (prev === undefined || prev === next || prev.length !== next.length) {
		return next;
	}

	const isSameItem = (a: any, b: any) => {
		if (a === b) return true;
		if (optionGroupChildren == null || a == null || b == null) return false;
		if (groupSource(a) !== groupSource(b)) return false;

		const aChildren = a[optionGroupChildren] as unknown[];
		const bChildren = b[optionGroupChildren] as unknown[];
		return (
			aChildren.length === bChildren.length &&
			aChildren.every((child, index) => child === bChildren[index])
		);
	};

	return prev.every((item, index) => isSameItem(item, next[index]))
		? prev
		: next;
}
