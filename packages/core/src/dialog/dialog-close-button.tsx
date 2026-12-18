import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import {
	ButtonRoot,
	type ButtonRootCommonProps,
	type ButtonRootOptions,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useDialogContext } from "./dialog-context.tsx";

export interface DialogCloseButtonOptions extends ButtonRootOptions {}

export interface DialogCloseButtonCommonProps<
	T extends HTMLElement = HTMLElement,
> extends ButtonRootCommonProps<T> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	"aria-label": string;
}

export interface DialogCloseButtonRenderProps
	extends DialogCloseButtonCommonProps,
		ButtonRootRenderProps {}

export type DialogCloseButtonProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = DialogCloseButtonOptions &
	Partial<DialogCloseButtonCommonProps<ElementOf<T>>>;

/**
 * The button that closes the dialog.
 */
export function DialogCloseButton<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, DialogCloseButtonProps<T>>,
) {
	const context = useDialogContext();

	const p = props as DialogCloseButtonProps;
	const others = omit(p, "aria-label", "onClick");

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, p.onClick);
		context.close();
	};

	return (
		<ButtonRoot<
			Component<Omit<DialogCloseButtonRenderProps, keyof ButtonRootRenderProps>>
		>
			aria-label={p["aria-label"] || context.translations().dismiss}
			onClick={onClick}
			{...others}
		/>
	);
}
