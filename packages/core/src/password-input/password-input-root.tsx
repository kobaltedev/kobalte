import { createControllableBooleanSignal } from "@solid-primitives/controlled-signal";
import type { ValidComponent } from "@solidjs/web";
import { omit } from "solid-js";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import {
	TextFieldRoot,
	type TextFieldRootCommonProps,
	type TextFieldRootOptions,
	type TextFieldRootRenderProps,
} from "../text-field/text-field-root.tsx";
import {
	PASSWORD_INPUT_INTL_TRANSLATIONS,
	type PasswordInputIntlTranslations,
} from "./password-input.intl.ts";
import {
	PasswordInputContext,
	type PasswordInputContextValue,
} from "./password-input-context.tsx";

export interface PasswordInputRootOptions extends TextFieldRootOptions {
	/** Whether the password is shown as plain text (controlled). */
	visible?: boolean;

	/**
	 * Whether the password is shown as plain text when initially rendered.
	 * Useful when you do not need to control the visibility.
	 */
	defaultVisible?: boolean;

	/** Event handler called when the visibility of the password changes. */
	onVisibleChange?: (visible: boolean) => void;

	/** The localized strings of the component. */
	translations?: PasswordInputIntlTranslations;
}

export interface PasswordInputRootCommonProps<
	T extends HTMLElement = HTMLElement,
> extends TextFieldRootCommonProps<T> {}

export interface PasswordInputRootRenderProps
	extends PasswordInputRootCommonProps,
		TextFieldRootRenderProps {
	"data-visible": string | undefined;
}

export type PasswordInputRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = PasswordInputRootOptions &
	Partial<PasswordInputRootCommonProps<ElementOf<T>>>;

/**
 * A text field for entering a password, with a button to toggle its visibility.
 */
export function PasswordInputRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, PasswordInputRootProps<T>>,
) {
	const others = omit(
		props as PasswordInputRootProps,
		"visible",
		"defaultVisible",
		"onVisibleChange",
		"translations",
	);

	const [visible, setVisible] = createControllableBooleanSignal({
		value: () => (props as PasswordInputRootProps).visible,
		defaultValue: () => !!(props as PasswordInputRootProps).defaultVisible,
		onChange: (value) =>
			(props as PasswordInputRootProps).onVisibleChange?.(value),
	});

	const context: PasswordInputContextValue = {
		visible,
		setVisible: (next) => setVisible(next),
		toggleVisible: () => setVisible(!visible()),
		translations: () =>
			(props as PasswordInputRootProps).translations ??
			PASSWORD_INPUT_INTL_TRANSLATIONS,
	};

	return (
		<PasswordInputContext value={context}>
			<TextFieldRoot
				data-visible={context.visible() ? "" : undefined}
				{...(others as PolymorphicProps<"div", TextFieldRootOptions>)}
			/>
		</PasswordInputContext>
	);
}
