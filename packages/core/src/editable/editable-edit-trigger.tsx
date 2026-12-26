import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import * as Button from "../button/index.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useEditableContext } from "./editable-context.tsx";

export interface EditableEditTriggerOptions {}

export interface EditableEditTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface EditableEditTriggerRenderProps
	extends EditableEditTriggerCommonProps,
		Button.ButtonRootRenderProps {
	hidden: boolean | undefined;
}

export type EditableEditTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = EditableEditTriggerOptions &
	Partial<EditableEditTriggerCommonProps<ElementOf<T>>>;

/**
 * A button that enters edit mode. Hidden while editing.
 */
export function EditableEditTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, EditableEditTriggerProps<T>>,
) {
	const context = useEditableContext();

	const local = props as EditableEditTriggerProps;

	const others = omit(local, "onClick");

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, local.onClick);
		context.edit();
	};

	return (
		<Button.Root<
			Component<
				Omit<EditableEditTriggerRenderProps, keyof Button.ButtonRootRenderProps>
			>
		>
			hidden={context.isEditing()}
			disabled={!context.isInteractive()}
			onClick={onClick}
			{...others}
		/>
	);
}
