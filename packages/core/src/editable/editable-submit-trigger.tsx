import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import * as Button from "../button/index.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useEditableContext } from "./editable-context.tsx";

export interface EditableSubmitTriggerOptions {}

export interface EditableSubmitTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface EditableSubmitTriggerRenderProps
	extends EditableSubmitTriggerCommonProps,
		Button.ButtonRootRenderProps {
	hidden: boolean | undefined;
}

export type EditableSubmitTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = EditableSubmitTriggerOptions &
	Partial<EditableSubmitTriggerCommonProps<ElementOf<T>>>;

/**
 * A button that submits the value and leaves edit mode. Hidden while not editing.
 */
export function EditableSubmitTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, EditableSubmitTriggerProps<T>>,
) {
	const context = useEditableContext();

	const local = props as EditableSubmitTriggerProps;

	const others = omit(local, "onClick", "onMouseDown");

	const onMouseDown: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, local.onMouseDown);

		// Keep focus in the input, so pressing the button doesn't count as
		// focus leaving the editable (some browsers don't focus buttons on click).
		e.preventDefault();
	};

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, local.onClick);
		context.submit();
	};

	return (
		<Button.Root<
			Component<
				Omit<
					EditableSubmitTriggerRenderProps,
					keyof Button.ButtonRootRenderProps
				>
			>
		>
			hidden={!context.isEditing()}
			disabled={!context.isInteractive()}
			onMouseDown={onMouseDown}
			onClick={onClick}
			{...others}
		/>
	);
}
