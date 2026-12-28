import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import {
	ButtonRoot,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import { useFormControlContext } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useTextFieldContext } from "../text-field/text-field-context.tsx";
import { usePasswordInputContext } from "./password-input-context.tsx";

export interface PasswordInputVisibilityTriggerOptions {}

export interface PasswordInputVisibilityTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	"aria-label": string | undefined;
}

export interface PasswordInputVisibilityTriggerRenderProps
	extends PasswordInputVisibilityTriggerCommonProps,
		ButtonRootRenderProps {
	"aria-pressed": "true" | "false";
	"aria-controls": string | undefined;
	"data-visible": string | undefined;
}

export type PasswordInputVisibilityTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = PasswordInputVisibilityTriggerOptions &
	Partial<PasswordInputVisibilityTriggerCommonProps<ElementOf<T>>>;

/**
 * A toggle button that shows or hides the password.
 */
export function PasswordInputVisibilityTrigger<
	T extends ValidComponent = "button",
>(props: PolymorphicProps<T, PasswordInputVisibilityTriggerProps<T>>) {
	const context = usePasswordInputContext();
	const textFieldContext = useTextFieldContext();
	const formControlContext = useFormControlContext();

	const others = omit(
		props as PasswordInputVisibilityTriggerProps,
		"onClick",
		"onPointerDown",
		"aria-label",
	);

	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		// Keep focus (and the caret position) in the input when the trigger is
		// pressed with a pointer.
		if (e.button === 0) {
			e.preventDefault();
		}
	};

	const onClick = () => {
		if (formControlContext.isDisabled()) {
			return;
		}

		context.toggleVisible();
	};

	return (
		<ButtonRoot<
			Component<
				Omit<
					PasswordInputVisibilityTriggerRenderProps,
					keyof ButtonRootRenderProps
				>
			>
		>
			aria-label={
				props["aria-label"] ?? context.translations().visibilityTrigger
			}
			aria-pressed={context.visible() ? "true" : "false"}
			aria-controls={
				textFieldContext.inputRef()?.id ?? textFieldContext.generateId("input")
			}
			data-visible={context.visible() ? "" : undefined}
			disabled={formControlContext.isDisabled()}
			onPointerDown={composeEventHandlers([props.onPointerDown, onPointerDown])}
			onClick={composeEventHandlers([props.onClick, onClick])}
			{...others}
		/>
	);
}
