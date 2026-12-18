/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/b35d5c02fe900badccd0cf1a8f23bb593419f238/packages/@react-aria/i18n/src/context.tsx
 */

import {
	type Accessor,
	createContext,
	createMemo,
	type Element,
	useContext,
} from "solid-js";

import {
	createDefaultLocale,
	getCurrentLocale,
} from "./create-default-locale.ts";
import { type Direction, getReadingDirection } from "./utils.ts";

interface I18nProviderProps {
	/** Contents that should have the locale applied. */
	children?: Element;

	/** The locale to apply to the children. */
	locale?: string;
}

interface I18nContextValue {
	/** The [BCP47](https://www.ietf.org/rfc/bcp/bcp47.txt) language code for the locale. */
	locale: Accessor<string>;

	/** The writing direction for the locale. */
	direction: Accessor<Direction>;
}

const I18nContext = createContext<I18nContextValue>({
	locale: () => getCurrentLocale().locale,
	direction: () => getCurrentLocale().direction,
});

/**
 * Provides the locale for the application to all child components.
 */
export function I18nProvider(props: I18nProviderProps) {
	const defaultLocale = createDefaultLocale();

	const direction = createMemo(() =>
		props.locale
			? getReadingDirection(props.locale)
			: defaultLocale.direction(),
	);

	const context: I18nContextValue = {
		locale: () => props.locale ?? defaultLocale.locale(),
		direction,
	};

	return <I18nContext value={context}>{props.children}</I18nContext>;
}

/**
 * Returns an accessor for the current locale and layout direction.
 */
export function useLocale() {
	return useContext(I18nContext);
}
