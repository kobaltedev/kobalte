/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/72018163e1fdb79b51d322d471c8fc7d14df2b59/packages/react/toast/src/Toast.tsx
 */

import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import {
	ButtonRoot,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useToastContext } from "./toast-context.tsx";

export interface ToastCloseButtonOptions {}

export interface ToastCloseButtonCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	"aria-label": string;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface ToastCloseButtonRenderProps
	extends ToastCloseButtonCommonProps,
		ButtonRootRenderProps {}

export type ToastCloseButtonProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ToastCloseButtonOptions &
	Partial<ToastCloseButtonCommonProps<ElementOf<T>>>;

/**
 * The button that closes the toast.
 */
export function ToastCloseButton<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, ToastCloseButtonProps<T>>,
) {
	const context = useToastContext();

	const others = omit(props as ToastCloseButtonProps, "aria-label", "onClick");

	const onClick: JSX.EventHandlerUnion<any, MouseEvent> = (e) => {
		callHandler(e, props.onClick);
		context.close();
	};

	return (
		<ButtonRoot<
			Component<Omit<ToastCloseButtonRenderProps, keyof ButtonRootRenderProps>>
		>
			aria-label={props["aria-label"] || context.translations().close}
			onClick={onClick}
			{...others}
		/>
	);
}
