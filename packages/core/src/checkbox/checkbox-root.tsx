/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/3155e4db7eba07cf06525747ce0adb54c1e2a086/packages/@react-aria/checkbox/src/useCheckbox.ts
 */

import { callHandler, type ValidationState } from "@kobalte/utils";
import { createFormResetListener } from "@solid-primitives/form";
import { access } from "@solid-primitives/utils";
import { isDev, type JSX, type ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	children,
	createMemo,
	createSignal,
	createUniqueId,
	flush,
	merge,
	omit,
	type Ref,
	untrack,
	useContext,
} from "solid-js";
import { CheckboxGroupContext } from "../checkbox-group/checkbox-group-context.tsx";
import {
	createFormControl,
	FormControlContext,
	type FormControlDataSet,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createToggleState } from "../primitives/index.ts";
import {
	CheckboxContext,
	type CheckboxContextValue,
	type CheckboxDataSet,
} from "./checkbox-context.tsx";

interface CheckboxRootState {
	/** Whether the checkbox is checked or not. */
	checked: Accessor<boolean>;

	/** Whether the checkbox is in an indeterminate state. */
	indeterminate: Accessor<boolean>;
}

export interface CheckboxRootOptions {
	/** The controlled checked state of the checkbox. */
	checked?: boolean;

	/**
	 * The default checked state when initially rendered.
	 * Useful when you do not need to control the checked state.
	 */
	defaultChecked?: boolean;

	/** Event handler called when the checked state of the checkbox changes. */
	onChange?: (checked: boolean) => void;

	/**
	 * Whether the checkbox is in an indeterminate state.
	 * Indeterminism is presentational only.
	 * The indeterminate visual representation remains regardless of user interaction.
	 */
	indeterminate?: boolean;

	/**
	 * The value of the checkbox, used when submitting an HTML form.
	 * See [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefvalue).
	 */
	value?: string;

	/**
	 * The name of the checkbox, used when submitting an HTML form.
	 * See [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname).
	 */
	name?: string;

	/** Whether the checkbox should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must check the checkbox before the owning form can be submitted. */
	required?: boolean;

	/** Whether the checkbox is disabled. */
	disabled?: boolean;

	/** Whether the checkbox is read only. */
	readOnly?: boolean;

	/**
	 * Whether the checkbox is a "select all" checkbox of its `CheckboxGroup`.
	 * Its checked and indeterminate states are derived from the group's `allValues`,
	 * toggling it checks or unchecks all of them, and it submits nothing with the form.
	 */
	parent?: boolean;

	/**
	 * The children of the checkbox.
	 * Can be a `JSX.Element` or a _render prop_ for having access to the internal state.
	 */
	children?: JSX.Element | ((state: CheckboxRootState) => JSX.Element);
}

export interface CheckboxRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
}

export interface CheckboxRootRenderProps
	extends CheckboxRootCommonProps,
		FormControlDataSet,
		CheckboxDataSet {
	children: JSX.Element;
	role: "group";
}

export type CheckboxRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CheckboxRootOptions & Partial<CheckboxRootCommonProps<ElementOf<T>>>;

/**
 * A control that allows the user to toggle between checked and not checked.
 */
export function CheckboxRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CheckboxRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultId = `checkbox-${createUniqueId()}`;

	// Inside a `CheckboxGroup`, the group owns the checked state.
	const group = useContext(CheckboxGroupContext);

	const mergedProps = merge(
		{
			value: "on",
			id: defaultId,
		},
		props as CheckboxRootProps,
	);

	const ownFormControlProps = omit(
		mergedProps,
		"ref",
		"children",
		"value",
		"checked",
		"defaultChecked",
		"indeterminate",
		"onChange",
		"onPointerDown",
		"parent",
	);

	// A checkbox in a group submits under the group's name and inherits its
	// disabled, read only and validation state. `required` is not inherited:
	// natively it would require every checkbox of the group to be checked.
	const formControlProps = group
		? merge(ownFormControlProps, {
				get name() {
					return group.name();
				},
				get disabled() {
					return ownFormControlProps.disabled || group.isDisabled();
				},
				get readOnly() {
					return ownFormControlProps.readOnly || group.isReadOnly();
				},
				get validationState() {
					return ownFormControlProps.validationState ?? group.validationState();
				},
			})
		: ownFormControlProps;
	const others = omit(
		mergedProps,
		"ref",
		"children",
		"value",
		"checked",
		"defaultChecked",
		"indeterminate",
		"onChange",
		"onPointerDown",
		"id",
		"name",
		"validationState",
		"required",
		"disabled",
		"readOnly",
		"parent",
	);

	const [inputRef, setInputRef] = createSignal<HTMLInputElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [isFocused, setIsFocused] = createSignal(false);

	const { formControlContext } = createFormControl(formControlProps);

	const isParent = () => group != null && (mergedProps.parent ?? false);

	if (isDev) {
		// A one-time snapshot: reading these props tracked would warn
		// STRICT_READ_UNTRACKED when they come from a reactive expression.
		const isParentProp = untrack(() => props.parent);
		if (group && !isParentProp && untrack(() => props.value) === undefined) {
			console.warn(
				"[kobalte]: A `Checkbox` inside a `CheckboxGroup` should have a `value`.",
			);
		}
		if (isParentProp && !group) {
			console.warn(
				"[kobalte]: The `parent` prop of `Checkbox` only works inside a `CheckboxGroup`.",
			);
		}
	}

	const state = createToggleState(
		group
			? {
					// The group is the source of truth, so the toggle state is always controlled.
					isSelected: () =>
						isParent()
							? group.isAllChecked()
							: group.isChecked(mergedProps.value!),
					onSelectedChange: (selected) => {
						if (isParent()) {
							group.setAllChecked(selected);
						} else {
							group.setChecked(mergedProps.value!, selected);
						}
						mergedProps.onChange?.(selected);
					},
					isDisabled: () => formControlContext.isDisabled(),
					isReadOnly: () => formControlContext.isReadOnly(),
				}
			: {
					isSelected: () => mergedProps.checked,
					defaultIsSelected: () => mergedProps.defaultChecked,
					onSelectedChange: (selected) => mergedProps.onChange?.(selected),
					isDisabled: () => formControlContext.isDisabled(),
					isReadOnly: () => formControlContext.isReadOnly(),
				},
	);

	// The `reset` event fires before the browser resets the form controls, which
	// sets every input's `checked` to its `defaultChecked` (always false, since
	// `checked` is set as a property). Sync the input once the native reset is done;
	// standalone checkboxes also reset their own state here (grouped ones defer to the group).
	createFormResetListener(ref, () => {
		if (!group) {
			state.setIsSelected(mergedProps.defaultChecked ?? false);
		}
		queueMicrotask(() => {
			flush();
			const el = untrack(inputRef);
			if (el) {
				el.checked = untrack(() => state.isSelected());
			}
		});
	});

	const isIndeterminate = () => {
		if (mergedProps.indeterminate !== undefined) {
			return mergedProps.indeterminate;
		}

		return isParent() && group!.isSomeChecked() && !group!.isAllChecked();
	};

	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerDown);

		// For consistency with native, prevent the input blurs on pointer down.
		if (isFocused()) {
			e.preventDefault();
		}
	};

	const dataset: Accessor<CheckboxDataSet> = createMemo(() => ({
		"data-checked": state.isSelected() ? "" : undefined,
		"data-indeterminate": isIndeterminate() ? "" : undefined,
	}));

	const context: CheckboxContextValue = {
		value: () => mergedProps.value!,
		dataset,
		checked: () => state.isSelected(),
		indeterminate: isIndeterminate,
		isParent,
		inputRef,
		generateId: (suffix: string) =>
			`${untrack(() => access(formControlProps.id))}-${suffix}`,
		toggle: () => state.toggle(),
		setIsChecked: (isChecked) => state.setIsSelected(isChecked),
		setIsFocused,
		setInputRef,
	};

	return (
		<FormControlContext value={formControlContext}>
			<CheckboxContext value={context}>
				<Polymorphic<CheckboxRootRenderProps>
					as="div"
					ref={[setRef, untrack(() => mergedProps.ref)]}
					role="group"
					id={access(formControlProps.id)}
					onPointerDown={onPointerDown}
					{...formControlContext.dataset()}
					{...dataset()}
					{...others}
				>
					<CheckboxRootChild state={context}>
						{mergedProps.children}
					</CheckboxRootChild>
				</Polymorphic>
			</CheckboxContext>
		</FormControlContext>
	);
}

interface CheckboxRootChildProps extends Pick<CheckboxRootOptions, "children"> {
	state: CheckboxRootState;
}

function CheckboxRootChild(props: CheckboxRootChildProps) {
	const resolvedChildren = children(() => {
		const body = props.children;
		return typeof body === "function" ? body(props.state) : body;
	});

	return <>{resolvedChildren()}</>;
}
