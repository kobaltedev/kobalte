import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import * as Button from "../button/index.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useEditableContext } from "./editable-context.tsx";

export interface EditableCancelTriggerOptions {}

export interface EditableCancelTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface EditableCancelTriggerRenderProps
	extends EditableCancelTriggerCommonProps,
		Button.ButtonRootRenderProps {
	hidden: boolean | undefined;
}

export type EditableCancelTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = EditableCancelTriggerOptions &
	Partial<EditableCancelTriggerCommonProps<ElementOf<T>>>;

/**
 * A button that reverts the value and leaves edit mode. Hidden while not editing.
 */
export function EditableCancelTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, EditableCancelTriggerProps<T>>,
) {
	const context = useEditableContext();

	const local = props as EditableCancelTriggerProps;

	const others = omit(local, "onClick", "onMouseDown");

	const onMouseDown: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, local.onMouseDown);

		// Keep focus in the input, so pressing the button doesn't count as
		// focus leaving the editable (some browsers don't focus buttons on click).
		e.preventDefault();
	};

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, local.onClick);
		context.cancel();
	};

	return (
		<Button.Root<
			Component<
				Omit<
					EditableCancelTriggerRenderProps,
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
