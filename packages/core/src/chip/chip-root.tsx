import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	createMemo,
	createSignal,
	merge,
	omit,
	onCleanup,
	type Ref,
} from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createDomCollectionItem } from "../primitives/create-dom-collection/index.ts";
import {
	type CollectionItemWithRef,
	createTagName,
	createToggleState,
} from "../primitives/index.ts";
import { createSelectableItem } from "../selection/index.ts";
import {
	CHIP_INTL_TRANSLATIONS,
	type ChipIntlTranslations,
} from "./chip.intl.ts";
import { ChipContext, type ChipContextValue } from "./chip-context.tsx";
import { useOptionalChipGroupContext } from "./chip-group-context.tsx";

export interface ChipRootOptions {
	/**
	 * The value of the chip. Required inside a `Chip.Group`, where it identifies
	 * the chip in the group's `value`.
	 */
	value?: string;

	/**
	 * The controlled checked state of a standalone checkable chip.
	 * Providing `checked`, `defaultChecked` or `onChange` makes the chip a `checkbox`.
	 * Ignored inside a `Chip.Group`, which owns the checked state.
	 */
	checked?: boolean;

	/**
	 * The default checked state of a standalone checkable chip when initially rendered.
	 * Useful when you do not need to control the checked state.
	 */
	defaultChecked?: boolean;

	/** Event handler called when the checked state of a standalone checkable chip changes. */
	onChange?: (checked: boolean) => void;

	/** Whether the chip is disabled. */
	disabled?: boolean;

	/** The localized strings of the component. */
	translations?: ChipIntlTranslations;
}

export interface ChipRootCommonProps<T extends HTMLElement = HTMLElement> {
	ref: Ref<T>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface ChipRootRenderProps extends ChipRootCommonProps {
	role: "button" | "checkbox" | "radio" | undefined;
	type: string | undefined;
	tabindex: number | undefined;
	disabled: boolean | undefined;
	"aria-checked": "true" | "false" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-keyshortcuts": string | undefined;
	"data-key": string | undefined;
	"data-checked": "" | undefined;
	"data-disabled": "" | undefined;
	"data-clickable": "" | undefined;
}

export type ChipRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ChipRootOptions & Partial<ChipRootCommonProps<ElementOf<T>>>;

/**
 * A compact element that represents an input, attribute, filter or action.
 *
 * - Static by default (no role, not focusable).
 * - With `onClick`: a `button` operable with <kbd>Enter</kbd>/<kbd>Space</kbd>.
 * - With `checked`/`defaultChecked`/`onChange`: a `checkbox` toggled with <kbd>Space</kbd> or a click.
 * - Inside a `Chip.Group`: a `radio` (single selection) or `checkbox` (multiple selection).
 */
export function ChipRoot<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, ChipRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const group = useOptionalChipGroupContext();

	let element: HTMLElement | undefined;

	const mergedProps = merge(
		{ translations: CHIP_INTL_TRANSLATIONS },
		// `type` is only read to default a native button to `type="button"`.
		props as ChipRootProps & { type?: string },
	);

	const others = omit(
		mergedProps,
		"ref",
		"value",
		"checked",
		"defaultChecked",
		"onChange",
		"disabled",
		"translations",
		"type",
		"onClick",
		"onKeyDown",
		"onPointerDown",
		"onPointerUp",
		"onMouseDown",
		"onFocus",
	);

	const tagName = createTagName(ref, () => "span");

	const isNativeButton = createMemo(() => tagName() === "button");

	const isNativeLink = createMemo(
		() => tagName() === "a" && ref()?.getAttribute("href") != null,
	);

	const isNativeInteractive = () => isNativeButton() || isNativeLink();

	const isDisabled = () =>
		(mergedProps.disabled ?? false) || (group?.isDisabled() ?? false);

	const key = () => mergedProps.value ?? "";

	const isCheckable = () =>
		group != null ||
		mergedProps.checked !== undefined ||
		mergedProps.defaultChecked !== undefined ||
		mergedProps.onChange !== undefined;

	const isClickable = () => mergedProps.onClick != null;

	const isInteractive = () => isCheckable() || isClickable();

	// Standalone checkable chip state.
	const toggleState = createToggleState({
		isSelected: () => mergedProps.checked,
		defaultIsSelected: () => mergedProps.defaultChecked,
		onSelectedChange: (checked) => mergedProps.onChange?.(checked),
		isDisabled,
	});

	// Chip.Group item state.
	let selectableItem: ReturnType<typeof createSelectableItem> | undefined;

	if (group != null) {
		createDomCollectionItem<CollectionItemWithRef>({
			getItem: () => ({
				ref,
				type: "item",
				key: key(),
				textValue: "",
				disabled: isDisabled(),
			}),
		});

		selectableItem = createSelectableItem(
			{
				key,
				selectionManager: () => group.listState().selectionManager(),
				disabled: isDisabled,
			},
			ref,
		);

		// A chip that is removed while it holds keyboard focus (e.g. through its
		// `Chip.Delete`) hands focus to a neighbour once it is gone. This runs
		// before the chip's element leaves the DOM.
		onCleanup(() => {
			if (element?.contains(document.activeElement)) {
				group.restoreFocusAfterRemoval(key());
			}
		});
	}

	// Checks (multiple) or selects (single) this chip in its group. Unlike a
	// listbox option, a chip never extends a range selection with Shift.
	const selectInGroup = () => {
		if (group == null || selectableItem == null) {
			return;
		}

		if (!selectableItem.allowsSelection()) {
			return;
		}

		const manager = group.listState().selectionManager();

		if (group.isMultiple()) {
			manager.toggleSelection(key());
		} else {
			manager.replaceSelection(key());
		}
	};

	const isChecked = () =>
		selectableItem != null
			? selectableItem.isSelected()
			: toggleState.isSelected();

	// `Chip.Delete` elements rendered inside this chip, with their disabled state.
	const deleteElements = new Map<HTMLElement, Accessor<boolean>>();
	const [deletes, setDeletes] = createSignal<
		{ element: HTMLElement; disabled: Accessor<boolean> }[]
	>([], { ownedWrite: true });

	const syncDeletes = () => {
		setDeletes(
			Array.from(deleteElements, ([element, disabled]) => ({
				element,
				disabled,
			})),
		);
	};

	// The first `Chip.Delete` that is not disabled, triggered by Delete/Backspace.
	const enabledDelete = () =>
		deletes().find(
			(entry) =>
				!entry.disabled() &&
				entry.element.getAttribute("aria-disabled") !== "true",
		)?.element;

	const isFromDelete = (e: Event) => {
		const target = e.target as Node | null;

		if (target == null || target === e.currentTarget) {
			return false;
		}

		for (const el of deleteElements.keys()) {
			if (el.contains(target)) {
				return true;
			}
		}

		return false;
	};

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		if (isFromDelete(e)) {
			return;
		}

		if (isDisabled()) {
			e.preventDefault();
			e.stopPropagation();
			return;
		}

		callHandler(e, mergedProps.onClick);

		if (selectableItem != null) {
			selectInGroup();
		} else if (isCheckable()) {
			toggleState.toggle();
		}
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		callHandler(e, mergedProps.onKeyDown);

		if (isFromDelete(e) || isDisabled() || !isInteractive()) {
			return;
		}

		if (e.key === "Delete" || e.key === "Backspace") {
			const deleteElement = enabledDelete();

			if (deleteElement != null) {
				e.preventDefault();
				// Focus moves to a neighbour only once the chip is actually removed
				// (see `restoreFocusAfterRemoval`), not when removal is cancelled.
				deleteElement.click();
				return;
			}
		}

		if (isCheckable()) {
			// Checkboxes and radios are toggled with Space only. Prevent a native
			// <button> from turning Enter/Space into a click.
			if (e.key === "Enter" && isNativeButton()) {
				e.preventDefault();
			}

			if (e.key === " ") {
				e.preventDefault();

				if (selectableItem != null) {
					selectInGroup();
				} else {
					toggleState.toggle();
				}
			}

			return;
		}

		if (!isNativeInteractive() && (e.key === "Enter" || e.key === " ")) {
			e.preventDefault();
			(e.currentTarget as HTMLElement).click();
		}
	};

	// Group chips are checked on click (like a native checkbox), not on
	// pointer down like listbox options.
	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerDown);
	};

	const onPointerUp: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (e) => {
		callHandler(e, mergedProps.onPointerUp);
	};

	const onMouseDown: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, mergedProps.onMouseDown);
		selectableItem?.onMouseDown(e);
	};

	const onFocus: JSX.EventHandlerUnion<HTMLElement, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onFocus);
		selectableItem?.onFocus(e);
	};

	const role = () => {
		if (group != null) {
			return group.isMultiple() ? "checkbox" : "radio";
		}

		if (isCheckable()) {
			return "checkbox";
		}

		return isClickable() && !isNativeInteractive() ? "button" : undefined;
	};

	const tabindex = () => {
		if (selectableItem != null) {
			return isDisabled() ? undefined : selectableItem.tabIndex();
		}

		if (!isInteractive() || isDisabled() || isNativeInteractive()) {
			return undefined;
		}

		return 0;
	};

	const context: ChipContextValue = {
		translations: () => mergedProps.translations!,
		disabled: isDisabled,
		checked: isChecked,
		isInteractive,
		registerDelete: (element, disabled) => {
			deleteElements.set(element, disabled);
			syncDeletes();

			return () => {
				deleteElements.delete(element);
				syncDeletes();
			};
		},
	};

	return (
		<ChipContext value={context}>
			<Polymorphic<ChipRootRenderProps>
				as="span"
				ref={[
					(el: HTMLElement) => {
						element = el;
						setRef(el);
					},
					mergedProps.ref,
				]}
				role={role()}
				type={
					isNativeButton() ? (mergedProps.type ?? "button") : mergedProps.type
				}
				tabindex={tabindex()}
				disabled={isNativeButton() ? isDisabled() : undefined}
				aria-checked={
					isCheckable() ? (isChecked() ? "true" : "false") : undefined
				}
				aria-disabled={
					isInteractive() && isDisabled() && !isNativeButton()
						? "true"
						: undefined
				}
				aria-keyshortcuts={
					isInteractive() && !isDisabled() && enabledDelete() != null
						? "Delete Backspace"
						: undefined
				}
				data-key={selectableItem?.dataKey()}
				data-checked={isCheckable() && isChecked() ? "" : undefined}
				data-disabled={isDisabled() ? "" : undefined}
				data-clickable={isInteractive() ? "" : undefined}
				onClick={onClick}
				onKeyDown={onKeyDown}
				onPointerDown={onPointerDown}
				onPointerUp={onPointerUp}
				onMouseDown={onMouseDown}
				onFocus={onFocus}
				{...others}
			/>
		</ChipContext>
	);
}
