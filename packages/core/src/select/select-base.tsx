/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/5c1920e50d4b2b80c826ca91aff55c97350bf9f9/packages/@react-aria/select/src/useSelect.ts
 */

import type { ValidationState } from "@kobalte/utils";
import { createFormResetListener } from "@solid-primitives/form";
import { createPresence } from "@solid-primitives/presence";
import { access } from "@solid-primitives/utils";
import { isServer, type JSX, type ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	type Component,
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	omit,
	type Setter,
	untrack,
} from "solid-js";
import {
	createFormControl,
	FORM_CONTROL_PROP_NAMES,
	FormControlContext,
	type FormControlDataSet,
} from "../form-control/index.ts";
import { createCollator } from "../i18n/create-collator.ts";
import { createListState, ListKeyboardDelegate } from "../list/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { Popper, type PopperRootOptions } from "../popper/index.tsx";
import type { CollectionNode } from "../primitives/create-collection/index.ts";
import { createDisclosureState } from "../primitives/create-disclosure-state/index.ts";
import { createRegisterId } from "../primitives/create-register-id/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	type FocusStrategy,
	type KeyboardDelegate,
	Selection,
	type SelectionBehavior,
	type SelectionMode,
} from "../selection/index.ts";
import {
	SelectContext,
	type SelectContextValue,
	type SelectDataSet,
} from "./select-context.tsx";

export interface SelectBaseItemComponentProps<T> {
	/** The item to render. */
	item: CollectionNode<T>;
}

export interface SelectBaseSectionComponentProps<T> {
	/** The section to render. */
	section: CollectionNode<T>;
}

export interface SelectBaseOptions<Option, OptGroup = never>
	extends Omit<
		PopperRootOptions,
		"anchorRef" | "contentRef" | "onCurrentPlacementChange"
	> {
	/** The controlled open state of the select. */
	open?: boolean;

	/**
	 * The default open state when initially rendered.
	 * Useful when you do not need to control the open state.
	 */
	defaultOpen?: boolean;

	/** Event handler called when the open state of the select changes. */
	onOpenChange?: (isOpen: boolean) => void;

	/** The controlled value of the select. */
	value?: Option[];

	/**
	 * The value of the select when initially rendered.
	 * Useful when you do not need to control the value.
	 */
	defaultValue?: Option[];

	/** Event handler called when the value changes. */
	onChange?: (value: Option[]) => void;

	/** The content that will be rendered when no value or defaultValue is set. */
	placeholder?: JSX.Element;

	/** An array of options to display as the available options. */
	options: Array<Option | OptGroup>;

	/**
	 * Property name or getter function to use as the value of an option.
	 * This is the value that will be submitted when the select is part of a `<form>`.
	 */
	optionValue?:
		| keyof Exclude<Option, null>
		| ((option: Exclude<Option, null>) => string | number);

	/** Property name or getter function to use as the text value of an option for typeahead purpose. */
	optionTextValue?:
		| keyof Exclude<Option, null>
		| ((option: Exclude<Option, null>) => string);

	/** Property name or getter function to use as the disabled flag of an option. */
	optionDisabled?:
		| keyof Exclude<Option, null>
		| ((option: Exclude<Option, null>) => boolean);

	/** Property name that refers to the children options of an option group. */
	optionGroupChildren?: keyof Exclude<OptGroup, null>;

	/** An optional keyboard delegate implementation for type to select, to override the default. */
	keyboardDelegate?: KeyboardDelegate;

	/** Whether focus should wrap around when the end/start is reached. */
	shouldFocusWrap?: boolean;

	/** The type of selection that is allowed in the select. */
	selectionMode?: Exclude<SelectionMode, "none">;

	/** How multiple selection should behave in the select. */
	selectionBehavior?: SelectionBehavior;

	/** Whether onValueChange should fire even if the new set of keys is the same as the last. */
	allowDuplicateSelectionEvents?: boolean;

	/** Whether the select allows empty selection. */
	disallowEmptySelection?: boolean;

	/** Whether the select closes after selection. */
	closeOnSelection?: boolean;

	/** Whether typeahead is disabled. */
	disallowTypeAhead?: boolean;

	/** Whether the select uses virtual scrolling. */
	virtualized?: boolean;

	/** When NOT virtualized, the component to render as an item in the `Select.Listbox`. */
	itemComponent?: Component<SelectBaseItemComponentProps<Option>>;

	/** When NOT virtualized, the component to render as a section in the `Select.Listbox`. */
	sectionComponent?: Component<SelectBaseSectionComponentProps<OptGroup>>;

	/**
	 * Whether the select should be the only visible content for screen readers.
	 * When set to `true`:
	 * - interaction with outside elements will be disabled.
	 * - scroll will be locked.
	 * - focus will be locked inside the select content.
	 * - elements outside the select content will not be visible for screen readers.
	 */
	modal?: boolean;

	/** Whether the scroll should be locked even if the select is not modal. */
	preventScroll?: boolean;

	/**
	 * Used to force mounting the select (portal, positioner and content) when more control is needed.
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
	 * The name of the select.
	 * Submitted with its owning form as part of a name/value pair.
	 */
	name?: string;

	/** Whether the select should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must select an item before the owning form can be submitted. */
	required?: boolean;

	/** Whether the select is disabled. */
	disabled?: boolean;

	/** Whether the select is read only. */
	readOnly?: boolean;
}

export interface SelectBaseCommonProps<_T extends HTMLElement = HTMLElement> {
	id: string;
}

export interface SelectBaseRenderProps
	extends SelectBaseCommonProps,
		SelectDataSet,
		FormControlDataSet {
	role: "group";
}

export type SelectBaseProps<
	Option,
	OptGroup = never,
	T extends ValidComponent | HTMLElement = HTMLElement,
> = SelectBaseOptions<Option, OptGroup> &
	Partial<SelectBaseCommonProps<ElementOf<T>>>;

/**
 * Base component for a select, provide context for its children.
 * Used to build single and multi-select.
 */
export function SelectBase<
	Option,
	OptGroup = never,
	T extends ValidComponent = "div",
>(props: PolymorphicProps<T, SelectBaseProps<Option, OptGroup, T>>) {
	const defaultId = `select-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{
			id: defaultId,
			selectionMode: "single",
			disallowEmptySelection: false,
			closeOnSelection: untrack(() => props.selectionMode === "single"),
			allowDuplicateSelectionEvents: true,
			gutter: 8,
			sameWidth: true,
			modal: false,
		} as const,
		props as SelectBaseProps<Option, OptGroup>,
	);

	const popperProps = omit(
		mergedProps,
		"itemComponent",
		"sectionComponent",
		"open",
		"defaultOpen",
		"onOpenChange",
		"value",
		"defaultValue",
		"onChange",
		"placeholder",
		"options",
		"optionValue",
		"optionTextValue",
		"optionDisabled",
		"optionGroupChildren",
		"keyboardDelegate",
		"allowDuplicateSelectionEvents",
		"disallowEmptySelection",
		"closeOnSelection",
		"disallowTypeAhead",
		"shouldFocusWrap",
		"selectionBehavior",
		"selectionMode",
		"virtualized",
		"modal",
		"preventScroll",
		"forceMount",
		...FORM_CONTROL_PROP_NAMES,
	);
	const formControlProps = omit(
		mergedProps,
		"itemComponent",
		"sectionComponent",
		"open",
		"defaultOpen",
		"onOpenChange",
		"value",
		"defaultValue",
		"onChange",
		"placeholder",
		"options",
		"optionValue",
		"optionTextValue",
		"optionDisabled",
		"optionGroupChildren",
		"keyboardDelegate",
		"allowDuplicateSelectionEvents",
		"disallowEmptySelection",
		"closeOnSelection",
		"disallowTypeAhead",
		"shouldFocusWrap",
		"selectionBehavior",
		"selectionMode",
		"virtualized",
		"modal",
		"preventScroll",
		"forceMount",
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
		mergedProps,
		"itemComponent",
		"sectionComponent",
		"open",
		"defaultOpen",
		"onOpenChange",
		"value",
		"defaultValue",
		"onChange",
		"placeholder",
		"options",
		"optionValue",
		"optionTextValue",
		"optionDisabled",
		"optionGroupChildren",
		"keyboardDelegate",
		"allowDuplicateSelectionEvents",
		"disallowEmptySelection",
		"closeOnSelection",
		"disallowTypeAhead",
		"shouldFocusWrap",
		"selectionBehavior",
		"selectionMode",
		"virtualized",
		"modal",
		"preventScroll",
		"forceMount",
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

	const [triggerId, setTriggerId] = createSignal<string | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [valueId, setValueId] = createSignal<string | undefined>(undefined, {
		ownedWrite: true,
	});
	const [listboxId, setListboxId] = createSignal<string | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	const [triggerRef, setTriggerRef] = createSignal<
		HTMLButtonElement | undefined
	>(undefined, { ownedWrite: true });
	const [contentRef, setContentRef] = createSignal<HTMLDivElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [listboxRef, setListboxRef] = createSignal<
		HTMLUListElement | undefined
	>(undefined, { ownedWrite: true });

	// Holds a getter, not a value, so the trigger can register a derivation once
	// instead of copying its value here with an effect. The getter is boxed
	// because the setter treats a bare function as an updater.
	const [listboxAriaLabelledByGetter, setListboxAriaLabelledByGetter] =
		createSignal<{ get: Accessor<string | undefined> } | undefined>(undefined, {
			ownedWrite: true,
		});
	// On the server a setter call is a SERVER_WRITE, so the getter goes into a
	// plain slot there instead. The signal is still created on both platforms
	// so hydration ids stay aligned.
	let serverListboxAriaLabelledByGetter:
		| Accessor<string | undefined>
		| undefined;
	const listboxAriaLabelledBy = () =>
		isServer
			? serverListboxAriaLabelledByGetter?.()
			: listboxAriaLabelledByGetter()?.get();
	const registerListboxAriaLabelledBy = (get: Accessor<string | undefined>) => {
		if (isServer) {
			serverListboxAriaLabelledByGetter = get;
			return;
		}
		setListboxAriaLabelledByGetter({ get });
	};
	const setListboxAriaLabelledBy = ((next) => {
		const value =
			typeof next === "function" ? next(untrack(listboxAriaLabelledBy)) : next;
		registerListboxAriaLabelledBy(() => value);
		return value;
	}) as Setter<string | undefined>;
	const [focusStrategy, setFocusStrategy] = createSignal<
		FocusStrategy | boolean
	>(true);

	const getOptionValue = (option: Option): string => {
		const optionValue = mergedProps.optionValue;

		if (optionValue == null) {
			// If no `optionValue`, the option itself is the value (ex: string[] of options)
			return String(option);
		}

		// Get the value from the option object as a string.
		return String(
			typeof optionValue === "function"
				? optionValue(option as any)
				: (option as any)[optionValue],
		);
	};

	// Only options without option groups.
	const flattenOptions = createMemo(() => {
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

	// Only option keys without option groups.
	const flattenOptionKeys = createMemo(() => {
		return flattenOptions().map((option) => getOptionValue(option));
	});

	const getOptionsFromValues = (values: Set<string>): Option[] => {
		return [...values]
			.map((value) =>
				flattenOptions().find((option) => getOptionValue(option) === value),
			)
			.filter((option) => option != null) as Option[];
	};

	const disclosureState = createDisclosureState({
		open: () => mergedProps.open,
		defaultOpen: () => mergedProps.defaultOpen,
		onOpenChange: (isOpen) => mergedProps.onOpenChange?.(isOpen),
	});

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
				close();
			}
		},
		allowDuplicateSelectionEvents: () =>
			access(mergedProps.allowDuplicateSelectionEvents),
		disallowEmptySelection: () => access(mergedProps.disallowEmptySelection),
		selectionBehavior: () => access(mergedProps.selectionBehavior),
		selectionMode: () => mergedProps.selectionMode,
		dataSource: () => mergedProps.options ?? [],
		getKey: () => mergedProps.optionValue as any,
		getTextValue: () => mergedProps.optionTextValue as any,
		getDisabled: () => mergedProps.optionDisabled as any,
		getSectionChildren: () => mergedProps.optionGroupChildren as any,
	});

	const selectedOptions = createMemo(() => {
		return getOptionsFromValues(listState.selectionManager().selectedKeys());
	});

	const removeOptionFromSelection = (option: Option) => {
		listState.selectionManager().toggleSelection(getOptionValue(option));
	};

	const { isMounted: contentPresent } = createPresence(
		() => mergedProps.forceMount || disclosureState.isOpen() || undefined,
		{ transitionDuration: 0, animations: true, element: contentRef },
	);

	const focusListbox = () => {
		const listboxEl = listboxRef();

		if (listboxEl) {
			listboxEl.focus({ preventScroll: true });
		}
	};

	const open = (focusStrategy: FocusStrategy | boolean) => {
		// Don't open if there is no option.
		if (mergedProps.options!.length <= 0) {
			return;
		}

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

		focusListbox();
		listState.selectionManager().setFocused(true);
		listState.selectionManager().setFocusedKey(focusedKey);
	};

	const close = () => {
		disclosureState.close();

		listState.selectionManager().setFocused(false);
		listState.selectionManager().setFocusedKey(undefined);
	};

	const toggle = (focusStrategy: FocusStrategy | boolean) => {
		if (disclosureState.isOpen()) {
			close();
		} else {
			open(focusStrategy);
		}
	};

	const { formControlContext } = createFormControl(formControlProps);

	createFormResetListener(triggerRef, () => {
		const defaultSelectedKeys = mergedProps.defaultValue
			? [...mergedProps.defaultValue].map(getOptionValue)
			: new Selection();

		listState.selectionManager().setSelectedKeys(defaultSelectedKeys);
	});

	const collator = createCollator({ usage: "search", sensitivity: "base" });

	// By default, a KeyboardDelegate is provided which uses the DOM to query layout information (e.g. for page up/page down).
	const delegate = createMemo(() => {
		const keyboardDelegate = access(mergedProps.keyboardDelegate);

		if (keyboardDelegate) {
			return keyboardDelegate;
		}

		return new ListKeyboardDelegate(listState.collection, undefined, collator);
	});

	const renderItem = (item: CollectionNode) => {
		return mergedProps.itemComponent?.({ item });
	};

	const renderSection = (section: CollectionNode) => {
		return mergedProps.sectionComponent?.({ section });
	};

	// Delete selected keys that do not match any option in the listbox.
	createEffect(
		() => flattenOptionKeys(),
		(keys) => {
			const selectionManager = untrack(() => listState.selectionManager());
			const currentSelectedKeys = [
				...untrack(() => selectionManager.selectedKeys()),
			];

			const keysToKeep = currentSelectedKeys.filter((key) =>
				keys.includes(key),
			);

			// Nothing to delete: the selection did not change, so `onChange` must
			// not fire (#639). With `allowDuplicateSelectionEvents` on, which is the
			// default, `setSelectedKeys` would report it anyway.
			if (keysToKeep.length === currentSelectedKeys.length) {
				return;
			}

			// `setSelectedKeys` reads the collection to resolve keys.
			untrack(() => selectionManager.setSelectedKeys(keysToKeep));
		},
		{ defer: true },
	);

	const dataset: Accessor<SelectDataSet> = createMemo(() => ({
		"data-expanded": disclosureState.isOpen() ? "" : undefined,
		"data-closed": !disclosureState.isOpen() ? "" : undefined,
	}));

	const context: SelectContextValue = {
		dataset,
		isOpen: disclosureState.isOpen,
		isDisabled: () => formControlContext.isDisabled() ?? false,
		isMultiple: () => access(mergedProps.selectionMode) === "multiple",
		isVirtualized: () => mergedProps.virtualized ?? false,
		isModal: () => mergedProps.modal ?? false,
		preventScroll: () => mergedProps.preventScroll ?? context.isModal(),
		disallowTypeAhead: () => mergedProps.disallowTypeAhead ?? false,
		shouldFocusWrap: () => mergedProps.shouldFocusWrap ?? false,
		selectedOptions,
		contentPresent,
		autoFocus: focusStrategy,
		triggerRef,
		listState: () => listState,
		keyboardDelegate: delegate,
		triggerId,
		valueId,
		listboxId,
		listboxAriaLabelledBy,
		setListboxAriaLabelledBy,
		registerListboxAriaLabelledBy,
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
		generateId: (suffix: string) =>
			`${untrack(() => access(formControlProps.id))}-${suffix}`,
		registerTriggerId: createRegisterId(setTriggerId),
		registerValueId: createRegisterId(setValueId),
		registerListboxId: createRegisterId(setListboxId),
	};

	return (
		<FormControlContext value={formControlContext}>
			<SelectContext value={context}>
				<Popper anchorRef={triggerRef} contentRef={contentRef} {...popperProps}>
					<Polymorphic<SelectBaseRenderProps>
						as="div"
						role="group"
						id={access(formControlProps.id)!}
						{...formControlContext.dataset()}
						{...dataset()}
						{...others}
					/>
				</Popper>
			</SelectContext>
		</FormControlContext>
	);
}
