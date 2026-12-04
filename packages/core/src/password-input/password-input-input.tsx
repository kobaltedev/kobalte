import type { ValidComponent } from "@solidjs/web";
import { omit } from "solid-js";

import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import {
	TextFieldInputBase,
	type TextFieldInputCommonProps,
	type TextFieldInputOptions,
	type TextFieldInputProps,
	type TextFieldInputRenderProps,
} from "../text-field/text-field-input.tsx";
import { usePasswordInputContext } from "./password-input-context.tsx";

export interface PasswordInputInputOptions extends TextFieldInputOptions {}

export interface PasswordInputInputCommonProps<
	T extends HTMLElement = HTMLElement,
> extends TextFieldInputCommonProps<T> {
	autocomplete: string;
	autocapitalize: string;
	spellcheck: "true" | "false";
}

export interface PasswordInputInputRenderProps
	extends PasswordInputInputCommonProps,
		TextFieldInputRenderProps {
	type: "password" | "text";
	"data-visible": string | undefined;
}

export type PasswordInputInputProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = PasswordInputInputOptions &
	Partial<PasswordInputInputCommonProps<ElementOf<T>>>;

/**
 * The native input of the password input. Its `type` switches between
 * `password` and `text` depending on the visibility state.
 */
export function PasswordInputInput<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, PasswordInputInputProps<T>>,
) {
	const context = usePasswordInputContext();

	const others = omit(
		props as PasswordInputInputProps,
		"autocomplete",
		"autocapitalize",
		"spellcheck",
	);

	// Defaults are applied with `??` rather than `merge()` so an explicitly
	// passed `undefined` (e.g. a forwarded optional prop) keeps them.
	return (
		<TextFieldInputBase
			type={context.visible() ? "text" : "password"}
			data-visible={context.visible() ? "" : undefined}
			autocomplete={props.autocomplete ?? "current-password"}
			autocapitalize={props.autocapitalize ?? "off"}
			// An enumerated attribute: `false` would remove it instead of disabling spellcheck.
			spellcheck={props.spellcheck ?? "false"}
			{...(others as TextFieldInputProps)}
		/>
	);
}
