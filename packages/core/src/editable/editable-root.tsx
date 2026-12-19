import { composeEventHandlers, type ValidationState } from "@kobalte/utils";
import { createFormResetListener } from "@solid-primitives/form";
import { access } from "@solid-primitives/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import {
	createFormControl,
	FORM_CONTROL_PROP_NAMES,
	FormControlContext,
	type FormControlDataSet,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createControllableSignal } from "../primitives/index.ts";
import {
	type EditableActivationMode,
	EditableContext,
	type EditableContextValue,
	type EditableSubmitMode,
} from "./editable-context.tsx";

export interface EditableRootOptions {
	/** The controlled value of the editable. */
	value?: string;

	/**
	 * The default value when initially rendered.
	 * Useful when you do not need to control the value.
	 */
	defaultValue?: string;

	/** Event handler called on every change of the value, including while typing. */
	onChange?: (value: string) => void;

	/** The controlled edit state of the editable. */
	edit?: boolean;

	/**
	 * The default edit state when initially rendered.
	 * Useful when you do not need to control the edit state.
	 */
	defaultEdit?: boolean;

	/** Event handler called when the editable enters or leaves edit mode. */
	onEditChange?: (edit: boolean) => void;

	/**
	 * The interaction on `Editable.Preview` that enters edit mode.
	 * - `focus`: when the preview receives focus.
	 * - `click`: when the preview is clicked.
	 * - `dblclick`: when the preview is double clicked.
	 * - `none`: only through `Editable.EditTrigger` or the `edit` prop.
	 * Except with `none`, the preview is a tab stop and Enter or Space on it
	 * also enters edit mode.
	 * @defaultValue "focus"
	 */
	activationMode?: EditableActivationMode;

	/**
	 * The interactions that submit the value while editing.
	 * - `enter`: pressing Enter in the input.
	 * - `blur`: focus leaving the editable.
	 * - `both`: either of the above.
	 * - `none`: only through `Editable.SubmitTrigger`.
	 * When focus leaves the editable and `blur` isn't part of the submit mode,
	 * the edit is cancelled.
	 * @defaultValue "both"
	 */
	submitMode?: EditableSubmitMode;

	/**
	 * Whether the input text is selected when entering edit mode.
	 * @defaultValue true
	 */
	selectOnFocus?: boolean;

	/** The text shown in the preview and input when the value is empty. */
	placeholder?: string;

	/** Event handler called with the value when it is submitted. */
	onSubmit?: (value: string) => void;

	/** Event handler called with the restored value when editing is cancelled. */
	onCancel?: (value: string) => void;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/**
	 * The name of the editable, used when submitting an HTML form.
	 * See [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname).
	 */
	name?: string;

	/** Whether the editable should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the user must fill the editable before the owning form can be submitted. */
	required?: boolean;

	/** Whether the editable is disabled. */
	disabled?: boolean;

	/** Whether the editable is read only. */
	readOnly?: boolean;
}

export interface EditableRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface EditableRootRenderProps
	extends EditableRootCommonProps,
		FormControlDataSet {
	"data-editing": string | undefined;
	"data-placeholder-shown": string | undefined;
}

export type EditableRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = EditableRootOptions & Partial<EditableRootCommonProps<ElementOf<T>>>;

/**
 * Displays a value as text and lets the user switch to an input to edit it in place.
 */
export function EditableRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, EditableRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultId = `editable-${createUniqueId()}`;

	const mergedProps = merge({ id: defaultId }, props as EditableRootProps);

	const others = omit(
		mergedProps,
		"ref",
		"onFocusOut",
		"value",
		"defaultValue",
		"onChange",
		"edit",
		"defaultEdit",
		"onEditChange",
		"activationMode",
		"submitMode",
		"selectOnFocus",
		"placeholder",
		"onSubmit",
		"onCancel",
		...FORM_CONTROL_PROP_NAMES,
	);

	// `merge` treats an explicit `undefined` as a value, so fall back to the default when reading.
	const id = () => access(mergedProps.id) ?? defaultId;
	const activationMode = () => mergedProps.activationMode ?? "focus";
	const submitMode = () => mergedProps.submitMode ?? "both";
	const selectOnFocus = () => mergedProps.selectOnFocus ?? true;

	const [value, setValue] = createControllableSignal<string>({
		value: () => mergedProps.value,
		defaultValue: () => mergedProps.defaultValue,
		onChange: (value) => mergedProps.onChange?.(value),
	});

	const [isEditingRaw, setIsEditing] = createControllableSignal<boolean>({
		value: () => mergedProps.edit,
		defaultValue: () => mergedProps.defaultEdit,
		onChange: (edit) => mergedProps.onEditChange?.(edit),
	});

	const { formControlContext } = createFormControl(merge(mergedProps, { id }));

	const isInteractive = () =>
		!formControlContext.isDisabled() && !formControlContext.isReadOnly();

	const isEditing = () => (isEditingRaw() ?? false) && isInteractive();

	const currentValue = () => value() ?? "";
	const isValueEmpty = () => currentValue() === "";

	const [inputRef, setInputRef] = createSignal<HTMLInputElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	let previewRef: HTMLElement | undefined;

	// The value from when editing started, restored on cancel.
	let snapshot = "";

	// The element that had focus when editing started (the preview or an edit
	// trigger), focused again when leaving edit mode.
	let returnFocusTarget: HTMLElement | undefined;

	// Whether leaving edit mode should move focus back into the editable. It
	// shouldn't when the user moved focus out of it.
	let shouldRestoreFocus = false;

	let restoringFocus = false;

	const edit = () => {
		if (!isInteractive() || isEditing()) {
			return;
		}

		const active = ref()?.ownerDocument.activeElement as HTMLElement | null;
		returnFocusTarget = active && ref()?.contains(active) ? active : previewRef;

		setIsEditing(true);
	};

	const leave = (restoreFocus: boolean) => {
		shouldRestoreFocus = restoreFocus;
		setIsEditing(false);
	};

	const submit = (restoreFocus = true) => {
		if (!isEditing()) {
			return;
		}

		leave(restoreFocus);
		mergedProps.onSubmit?.(currentValue());
	};

	const cancel = (restoreFocus = true) => {
		if (!isEditing()) {
			return;
		}

		revert(restoreFocus);
	};

	const revert = (restoreFocus: boolean) => {
		setValue(snapshot);
		leave(restoreFocus);
		mergedProps.onCancel?.(snapshot);
	};

	// Becoming disabled or read only while editing leaves edit mode for real
	// (reverting the pending edit), rather than only hiding it. Otherwise the
	// stored edit state would stay on, and becoming interactive again would
	// re-enter edit mode and take focus from wherever the user is. Only an
	// actual change reverts: when mounted non-interactive in edit mode, editing
	// never started, so there is no snapshot and the value must stay as is.
	createEffect(isInteractive, (interactive, prev) => {
		if (
			prev === true &&
			!interactive &&
			untrack(() => isEditingRaw() ?? false)
		) {
			revert(false);
		}
	});

	// Inputs `value` can be out of sync with the value state (e.g. when it is
	// controlled and the change was rejected), so force the input to match the
	// value once the write has been flushed. Bumped by every input event (and
	// form reset) so it also runs when the value signal doesn't change.
	const [inputEventCount, setInputEventCount] = createSignal(0, {
		ownedWrite: true,
	});

	const onInput: JSX.EventHandler<HTMLInputElement, InputEvent> = (e) => {
		if (!isInteractive()) {
			return;
		}

		setValue(e.currentTarget.value);
		setInputEventCount((count) => count + 1);
	};

	// Solid sets the input's `value` as a property, so its default value (what
	// a native form reset restores) is empty. The reset listener runs before the
	// browser resets the input, so re-sync the input once the reset is done,
	// even when the value signal doesn't change.
	createFormResetListener(ref, () => {
		setValue(mergedProps.defaultValue ?? "");
		setInputEventCount((count) => count + 1);
	});

	createEffect(
		() => ({
			input: inputRef(),
			inputEventCount: inputEventCount(),
			text: currentValue(),
		}),
		({ input, text }) => {
			if (input && input.value !== text) {
				input.value = text;
			}
		},
	);

	// Snapshot the value when editing starts (however it was started, including
	// a controlled `edit` prop), and move focus into the input. When editing
	// ends, move focus back out. This runs after the flush, once the input or
	// preview is no longer hidden.
	createEffect(
		() => ({
			editing: isEditing(),
			input: inputRef(),
			select: selectOnFocus(),
		}),
		({ editing, input, select }, prev) => {
			if (editing === prev?.editing) {
				return;
			}

			if (editing) {
				// A deliberate one-time read: the value to restore on cancel.
				snapshot = untrack(currentValue);

				// Don't steal focus on the first render (`defaultEdit`).
				if (prev === undefined) {
					return;
				}

				input?.focus();

				if (select) {
					input?.select();
				}

				return;
			}

			if (!shouldRestoreFocus) {
				return;
			}

			shouldRestoreFocus = false;

			const target =
				returnFocusTarget?.isConnected && !returnFocusTarget.hidden
					? returnFocusTarget
					: previewRef;

			restoringFocus = true;
			target?.focus();
			restoringFocus = false;
		},
	);

	const onFocusOut: JSX.EventHandler<HTMLElement, FocusEvent> = (e) => {
		if (!isEditing()) {
			return;
		}

		// Elements hidden while switching modes (the preview and edit trigger
		// when editing starts) may lose focus; that isn't the user leaving.
		const target = e.target as HTMLElement | null;
		if (target?.closest("[hidden]")) {
			return;
		}

		const relatedTarget = e.relatedTarget as Node | null;
		if (relatedTarget && ref()?.contains(relatedTarget)) {
			return;
		}

		const mode = submitMode();
		if (mode === "blur" || mode === "both") {
			submit(false);
		} else {
			cancel(false);
		}
	};

	const context: EditableContextValue = {
		value: currentValue,
		isEditing,
		isValueEmpty,
		isInteractive,
		activationMode,
		submitMode,
		selectOnFocus,
		placeholder: () => mergedProps.placeholder,
		edit,
		submit: () => submit(),
		cancel: () => cancel(),
		setValue: (value) => setValue(value),
		onInput,
		inputRef,
		setInputRef,
		setPreviewRef: (el) => {
			previewRef = el;
		},
		isRestoringFocus: () => restoringFocus,
		generateId: (suffix: string) => `${untrack(id)}-${suffix}`,
	};

	return (
		<FormControlContext value={formControlContext}>
			<EditableContext value={context}>
				<Polymorphic<EditableRootRenderProps>
					as="div"
					ref={[setRef, untrack(() => mergedProps.ref)]}
					id={id()}
					onFocusOut={composeEventHandlers([
						mergedProps.onFocusOut,
						onFocusOut as JSX.EventHandlerUnion<HTMLElement, FocusEvent>,
					])}
					data-editing={isEditing() ? "" : undefined}
					data-placeholder-shown={isValueEmpty() ? "" : undefined}
					{...formControlContext.dataset()}
					{...others}
				/>
			</EditableContext>
		</FormControlContext>
	);
}
