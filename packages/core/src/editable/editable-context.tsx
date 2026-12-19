import type { JSX } from "@solidjs/web";
import { type Accessor, createContext, useContext } from "solid-js";

/** The interaction on `Editable.Preview` that enters edit mode. */
export type EditableActivationMode = "focus" | "click" | "dblclick" | "none";

/** The interactions that submit the value while editing. */
export type EditableSubmitMode = "enter" | "blur" | "both" | "none";

export interface EditableContextValue {
	/** The current value. */
	value: Accessor<string>;

	/** Whether the editable is in edit mode. */
	isEditing: Accessor<boolean>;

	/** Whether the current value is empty, so the placeholder is shown. */
	isValueEmpty: Accessor<boolean>;

	/** Whether the user can enter edit mode (not disabled or read only). */
	isInteractive: Accessor<boolean>;

	activationMode: Accessor<EditableActivationMode>;
	submitMode: Accessor<EditableSubmitMode>;
	selectOnFocus: Accessor<boolean>;
	placeholder: Accessor<string | undefined>;

	/** Enters edit mode, snapshotting the current value. */
	edit: () => void;

	/** Leaves edit mode and commits the current value. */
	submit: () => void;

	/** Leaves edit mode and reverts to the value from when editing started. */
	cancel: () => void;

	/** Updates the current value. */
	setValue: (value: string) => void;

	onInput: JSX.EventHandler<HTMLInputElement, InputEvent>;

	inputRef: Accessor<HTMLInputElement | undefined>;
	setInputRef: (el: HTMLInputElement) => void;
	setPreviewRef: (el: HTMLElement) => void;

	/**
	 * Whether focus is being returned to the preview after leaving edit mode,
	 * so `activationMode="focus"` must not re-enter it.
	 */
	isRestoringFocus: () => boolean;

	generateId: (part: string) => string;
}

export const EditableContext = createContext<EditableContextValue>();

export function useEditableContext() {
	const context = useContext(EditableContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useEditableContext` must be used within an `Editable` component",
		);
	}

	return context;
}
