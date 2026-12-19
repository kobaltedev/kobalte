import { callHandler } from "@kobalte/utils";
import { isDev, type JSX, type ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	type Component,
	createEffect,
	createSignal,
	flush,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import * as Badge from "../badge/index.tsx";
import * as Button from "../button/index.tsx";
import * as Checkbox from "../checkbox/index.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import * as RadioGroup from "../radio-group/index.tsx";
import {
	CHIP_INTL_TRANSLATIONS,
	type ChipIntlTranslations,
} from "./chip.intl.ts";
import { ChipContext, type ChipContextValue } from "./chip-context.tsx";
import { useOptionalChipGroupContext } from "./chip-group-context.tsx";

export interface ChipRootOptions {
	/**
	 * The value of the chip. Required inside a `Chip.Group`; submitted with
	 * the form when the chip is checked.
	 */
	value?: string;

	/** The controlled checked state of a standalone chip. Makes the chip a checkbox. */
	checked?: boolean;

	/**
	 * The checked state of a standalone chip when initially rendered. Makes the
	 * chip a checkbox.
	 */
	defaultChecked?: boolean;

	/**
	 * Event handler called when the checked state of a standalone chip
	 * changes. Makes the chip a checkbox.
	 */
	onChange?: (checked: boolean) => void;

	/**
	 * The name of a standalone checkable chip, used when submitting an HTML
	 * form. Inside a `Chip.Group`, the group's `name` is used.
	 */
	name?: string;

	/** Whether the chip is disabled. */
	disabled?: boolean;

	/** The localized strings of the component. */
	translations?: ChipIntlTranslations;

	/** The content of the chip. */
	children?: JSX.Element;
}

export interface ChipRootCommonProps<T extends HTMLElement = HTMLElement> {
	ref: Ref<T>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onKeyUp: JSX.EventHandlerUnion<T, KeyboardEvent>;
}

export interface ChipRootRenderProps extends ChipRootCommonProps {
	children: JSX.Element;
	"data-clickable": string | undefined;
	"data-disabled": string | undefined;
	"data-checked"?: string | undefined;
}

export type ChipRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ChipRootOptions & Partial<ChipRootCommonProps<ElementOf<T>>>;

/** Which existing component a chip is rendered with. */
type ChipKind = "radio" | "checkbox" | "button" | "static";

const DELETE_KEYS = new Set(["Delete", "Backspace"]);

// `Checkbox.Root` and `RadioGroup.Item` render `role="group"`, which would
// stop the chip's `<label>` from labelling its input. An explicit `undefined`
// overrides it.
const NO_ROLE = { role: undefined };

// The chip forwards its own props to whichever component it renders, so the
// underlying components are typed loosely here; `ChipRootProps` is the
// public contract.
const RadioItem = RadioGroup.Item as Component<any>;
const CheckboxRoot = Checkbox.Root as Component<any>;
const ButtonRoot = Button.Root as Component<any>;
const BadgeRoot = Badge.Root as Component<any>;

/**
 * A compact element for tags, filters and actions. A chip is a thin layer over
 * existing components, picked from how it is used:
 *
 * - inside a single selection `Chip.Group`: a `RadioGroup.Item`;
 * - inside a `multiple` `Chip.Group`, or with `checked`, `defaultChecked` or
 *   `onChange`: a `Checkbox`;
 * - with `onClick`: a `Button`;
 * - otherwise: a `Badge`.
 */
export function ChipRoot<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, ChipRootProps<T>>,
) {
	const group = useOptionalChipGroupContext();

	const mergedProps = merge(
		{ translations: CHIP_INTL_TRANSLATIONS },
		props as ChipRootProps,
	);

	const resolveKind = (): ChipKind => {
		if (group) {
			return group.isMultiple() ? "checkbox" : "radio";
		}
		if (
			mergedProps.checked !== undefined ||
			mergedProps.defaultChecked !== undefined ||
			mergedProps.onChange !== undefined
		) {
			return "checkbox";
		}
		return mergedProps.onClick !== undefined ? "button" : "static";
	};

	// The kind is fixed at creation: changing it would swap the underlying
	// component and its semantics.
	const kind: ChipKind = untrack(resolveKind);

	if (isDev) {
		if (group) {
			let warnedValue = false;
			createEffect(
				() => mergedProps.value,
				(value) => {
					if (warnedValue) return;
					if (value === undefined) {
						warnedValue = true;
						console.warn(
							"[kobalte]: A `Chip` inside a `Chip.Group` must have a `value`.",
						);
					} else if (!group.isMultiple() && value === "") {
						warnedValue = true;
						console.warn(
							"[kobalte]: A `Chip` inside a single selection `Chip.Group` must have a non-empty `value`.",
						);
					}
				},
			);
		} else {
			let warnedKindChange = false;
			createEffect(
				() => resolveKind(),
				(nextKind) => {
					if (nextKind === kind || warnedKindChange) return;
					warnedKindChange = true;
					console.warn(
						`[kobalte]: A \`Chip\` chooses its kind once at creation (currently "${kind}") and cannot switch to "${nextKind}" afterwards. Pass \`checked\`, \`defaultChecked\`, \`onChange\`, or \`onClick\` on the initial render, or mount a new \`Chip\`.`,
					);
				},
			);
		}
	}

	const isInteractive = kind !== "static";

	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const isDisabled: Accessor<boolean> = () =>
		(mergedProps.disabled ?? false) || (group?.isDisabled() ?? false);

	// The `Chip.Delete` inside this chip, if any.
	const [deleteButton, setDeleteButton] = createSignal<
		{ element: HTMLElement; disabled: Accessor<boolean> } | undefined
	>(undefined, { ownedWrite: true });

	const canDelete = () => {
		const del = deleteButton();
		return del != null && !del.disabled();
	};

	const context: ChipContextValue = {
		translations: () => mergedProps.translations,
		disabled: isDisabled,
		isInteractive: () => isInteractive,
		registerDelete: (element, disabled) => {
			setDeleteButton({ element, disabled });
			return () => {
				if (untrack(deleteButton)?.element === element) {
					setDeleteButton(undefined);
				}
			};
		},
		onDeleteClick: () => {
			// Once the click handler has removed the chip, drop its value from
			// the group, as a native control that left the form would.
			const value = untrack(() => mergedProps.value);
			if (group == null || value == null) {
				return;
			}
			flush();
			if (!untrack(ref)?.isConnected) {
				group.removeValue(value);
			}
		},
	};

	// Delete/Backspace on an interactive chip triggers its `Chip.Delete`.
	// Inside a group, focus then moves to the next chip, or the previous one
	// when the last chip was removed.
	const onDeleteKey = (
		e: KeyboardEvent,
		target: HTMLElement = e.currentTarget as HTMLElement,
	) => {
		if (!DELETE_KEYS.has(e.key) || !canDelete()) {
			return false;
		}
		e.preventDefault();

		const chips = group ? focusableChips(group.ref()) : [];
		const index = chips.indexOf(target);

		untrack(deleteButton)!.element.click();
		flush();

		if (!target.isConnected) {
			(chips[index + 1] ?? chips[index - 1])?.focus();
		}
		return true;
	};

	const keyShortcuts = () => (canDelete() ? "Delete Backspace" : undefined);

	const others = omit(
		mergedProps,
		"ref",
		"value",
		"checked",
		"defaultChecked",
		"onChange",
		"name",
		"disabled",
		"translations",
		"children",
		"onClick",
		"onKeyDown",
		"onKeyUp",
	);

	const content = () => (
		<ChipContext value={context}>{mergedProps.children}</ChipContext>
	);

	if (kind === "radio" || kind === "checkbox") {
		let inputEl: HTMLInputElement | undefined;
		let ignoreNextInputClick = false;

		// Clicking a `<label>` dispatches a second synthetic click to its nested
		// `<input>`, which bubbles back up to the `<label>`. Deduplicate that
		// forwarded click so `onClick` runs once per user interaction.
		const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
			if (e.target === inputEl && ignoreNextInputClick) {
				ignoreNextInputClick = false;
				return;
			}

			callHandler(e, mergedProps.onClick);

			if (kind === "radio" && group?.isReadOnly()) {
				// Prevent the browser from unchecking the selected sibling radio
				// before `RadioGroup`'s read-only guard rejects the change.
				e.preventDefault();
			}

			if (e.target !== inputEl && !e.defaultPrevented && !inputEl?.disabled) {
				ignoreNextInputClick = true;
				queueMicrotask(() => {
					ignoreNextInputClick = false;
				});
			}
		};

		const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (
			e,
		) => {
			callHandler(e, mergedProps.onKeyDown);
			if (!e.defaultPrevented && e.target === inputEl) {
				onDeleteKey(e, inputEl);
			}
		};

		const onRadioInputChange = () => {
			if (group?.isReadOnly()) {
				queueMicrotask(() => group.syncCheckedInputs?.());
			}
		};

		// The whole chip is a `<label>` around a visually hidden native input,
		// so a click anywhere on it toggles it and the input gets the chip's
		// text as its accessible name.
		const input = (Input: Component<any>, onChange?: () => void) => (
			<Input
				ref={(el: HTMLInputElement) => {
					inputEl = el;
				}}
				data-kb-chip-input=""
				aria-keyshortcuts={keyShortcuts()}
				onChange={onChange}
			/>
		);

		if (kind === "radio") {
			return (
				<RadioItem
					as="label"
					ref={[setRef, untrack(() => mergedProps.ref)]}
					value={mergedProps.value ?? ""}
					disabled={mergedProps.disabled}
					data-clickable=""
					onClick={onClick}
					onKeyDown={onKeyDown}
					onKeyUp={mergedProps.onKeyUp}
					{...NO_ROLE}
					{...others}
				>
					{input(RadioGroup.ItemInput, onRadioInputChange)}
					{content()}
				</RadioItem>
			);
		}

		return (
			<CheckboxRoot
				as="label"
				ref={[setRef, untrack(() => mergedProps.ref)]}
				value={mergedProps.value}
				checked={group ? undefined : mergedProps.checked}
				defaultChecked={group ? undefined : mergedProps.defaultChecked}
				onChange={group ? undefined : mergedProps.onChange}
				name={group ? undefined : mergedProps.name}
				disabled={mergedProps.disabled}
				data-clickable=""
				onClick={onClick}
				onKeyDown={onKeyDown}
				onKeyUp={mergedProps.onKeyUp}
				{...NO_ROLE}
				{...others}
			>
				{input(Checkbox.Input)}
				{content()}
			</CheckboxRoot>
		);
	}

	if (kind === "button") {
		// Not a native `<button>`: a `Chip.Delete` button may sit inside it.
		const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
			if (isDisabled()) {
				return;
			}
			callHandler(e, mergedProps.onClick);
		};

		const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (
			e,
		) => {
			callHandler(e, mergedProps.onKeyDown);
			if (
				e.defaultPrevented ||
				e.target !== e.currentTarget ||
				onDeleteKey(e)
			) {
				return;
			}
			if (e.key === "Enter") {
				e.preventDefault();
				e.currentTarget.click();
			} else if (e.key === " ") {
				// Activate on keyup, like a native button; don't scroll.
				e.preventDefault();
			}
		};

		const onKeyUp: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
			callHandler(e, mergedProps.onKeyUp);
			if (
				!e.defaultPrevented &&
				e.target === e.currentTarget &&
				e.key === " "
			) {
				e.currentTarget.click();
			}
		};

		return (
			<ButtonRoot
				as="span"
				ref={[setRef, untrack(() => mergedProps.ref)]}
				disabled={isDisabled()}
				aria-keyshortcuts={keyShortcuts()}
				data-clickable=""
				onClick={onClick}
				onKeyDown={onKeyDown}
				onKeyUp={onKeyUp}
				{...others}
			>
				{content()}
			</ButtonRoot>
		);
	}

	return (
		<BadgeRoot
			ref={[setRef, untrack(() => mergedProps.ref)]}
			data-disabled={isDisabled() ? "" : undefined}
			onKeyDown={mergedProps.onKeyDown}
			onKeyUp={mergedProps.onKeyUp}
			{...others}
		>
			{content()}
		</BadgeRoot>
	);
}

/** The enabled chip inputs of a group, in DOM order. */
function focusableChips(root: HTMLElement | undefined): HTMLElement[] {
	if (root == null) {
		return [];
	}
	return Array.from(
		root.querySelectorAll<HTMLInputElement>("input[data-kb-chip-input]"),
	).filter((input) => !input.disabled);
}
