import { type Accessor, createContext, useContext } from "solid-js";

import type { PasswordInputIntlTranslations } from "./password-input.intl.ts";

export interface PasswordInputContextValue {
	/** Whether the password is currently shown as plain text. */
	visible: Accessor<boolean>;

	/** Sets whether the password is shown as plain text. */
	setVisible: (visible: boolean) => void;

	/** Toggles the visibility of the password. */
	toggleVisible: () => void;

	translations: Accessor<PasswordInputIntlTranslations>;
}

export const PasswordInputContext = createContext<PasswordInputContextValue>();

export function usePasswordInputContext() {
	const context = useContext(PasswordInputContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `usePasswordInputContext` must be used within a `PasswordInput` component",
		);
	}

	return context;
}
