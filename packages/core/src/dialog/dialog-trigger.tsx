/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/810579b671791f1593108f62cdc1893de3a220e3/packages/@react-aria/overlays/src/useOverlayTrigger.ts
 */

import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit, untrack } from "solid-js";

import {
	ButtonRoot,
	type ButtonRootCommonProps,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useDialogContext } from "./dialog-context.tsx";

export interface DialogTriggerOptions {}

export interface DialogTriggerCommonProps<T extends HTMLElement = HTMLElement>
	extends ButtonRootCommonProps<T> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface DialogTriggerRenderProps
	extends DialogTriggerCommonProps,
		ButtonRootRenderProps {
	"aria-haspopup": "dialog";
	"aria-expanded": "true" | "false";
	"aria-controls": string | undefined;
	"data-expanded": string | undefined;
	"data-closed": string | undefined;
}

export type DialogTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = DialogTriggerOptions & Partial<DialogTriggerCommonProps<ElementOf<T>>>;

/**
 * The button that opens the dialog.
 */
export function DialogTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, DialogTriggerProps<T>>,
) {
	const context = useDialogContext();

	const p = props as DialogTriggerProps;
	const others = omit(p, "ref", "onClick");

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, p.onClick);
		context.toggle();
	};

	return (
		<ButtonRoot<
			Component<Omit<DialogTriggerRenderProps, keyof ButtonRootRenderProps>>
		>
			ref={[context.setTriggerRef, untrack(() => p.ref)]}
			aria-haspopup="dialog"
			aria-expanded={context.isOpen() ? "true" : "false"}
			aria-controls={context.isOpen() ? context.contentId() : undefined}
			data-expanded={context.isOpen() ? "" : undefined}
			data-closed={!context.isOpen() ? "" : undefined}
			onClick={onClick}
			{...others}
		/>
	);
}
