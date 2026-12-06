import type { JSX, ValidComponent } from "@solidjs/web";
import { omit, Show } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { usePasswordInputContext } from "./password-input-context.tsx";

export interface PasswordInputIndicatorOptions {
	/** The content rendered while the password is hidden. */
	fallback?: JSX.Element;
}

export interface PasswordInputIndicatorCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	/** The content rendered while the password is visible. */
	children: JSX.Element;
}

export interface PasswordInputIndicatorRenderProps
	extends PasswordInputIndicatorCommonProps {
	"aria-hidden": "true";
	"data-visible": string | undefined;
}

export type PasswordInputIndicatorProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = PasswordInputIndicatorOptions &
	Partial<PasswordInputIndicatorCommonProps<ElementOf<T>>>;

/**
 * A decorative element that renders its children while the password is
 * visible and its `fallback` while it is hidden. Typically an eye icon placed
 * inside the `PasswordInput.VisibilityTrigger`.
 */
export function PasswordInputIndicator<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, PasswordInputIndicatorProps<T>>,
) {
	const context = usePasswordInputContext();

	const others = omit(
		props as PasswordInputIndicatorProps,
		"fallback",
		"children",
	);

	return (
		<Polymorphic<PasswordInputIndicatorRenderProps>
			as="span"
			aria-hidden="true"
			data-visible={context.visible() ? "" : undefined}
			{...others}
		>
			<Show when={context.visible()} fallback={props.fallback}>
				{props.children}
			</Show>
		</Polymorphic>
	);
}
