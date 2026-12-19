/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/b35d5c02fe900badccd0cf1a8f23bb593419f238/packages/@react-aria/i18n/src/useDefaultLocale.ts
 */

import { isServer } from "@solidjs/web";
import { createSignal, getOwner, onCleanup } from "solid-js";

import { type Direction, getReadingDirection } from "./utils.ts";

interface Locale {
	/** The [BCP47](https://www.ietf.org/rfc/bcp/bcp47.txt) language code for the locale. */
	locale: string;

	/** The writing direction for the locale. */
	direction: Direction;
}

const DEFAULT_SSR_LOCALE: Locale = {
	locale: "en-US",
	direction: "ltr",
};

/**
 * Gets the locale setting of the browser.
 */
export function getDefaultLocale(): Locale {
	let locale =
		(typeof navigator !== "undefined" &&
			// @ts-expect-error
			(navigator.language || navigator.userLanguage)) ||
		"en-US";

	try {
		Intl.DateTimeFormat.supportedLocalesOf([locale]);
	} catch (_err) {
		locale = "en-US";
	}

	return {
		locale,
		direction: getReadingDirection(locale),
	};
}

let currentLocale: Locale | undefined;
const listeners = new Set<(locale: Locale) => void>();

function updateLocale() {
	currentLocale = getDefaultLocale();

	for (const listener of listeners) {
		listener(currentLocale);
	}
}

/**
 * Returns an accessor for the current browser/system language, and updates when it changes.
 */
export function createDefaultLocale() {
	// ssrSource: "client" serves DEFAULT_SSR_LOCALE during SSR and hydration claiming
	// so server and client always agree, then reads navigator.language once hydrated,
	// while client-only renders read navigator.language immediately on first read.
	const [defaultLocale, setDefaultLocale] = createSignal<Locale>(
		() => getDefaultLocale(),
		{
			ssrSource: "client",
			loadingValue: DEFAULT_SSR_LOCALE,
			equals: (prev, next) =>
				prev.locale === next.locale && prev.direction === next.direction,
		},
	);

	if (!isServer && getOwner() && typeof window !== "undefined") {
		if (listeners.size === 0) {
			window.addEventListener("languagechange", updateLocale);
		}

		listeners.add(setDefaultLocale);

		onCleanup(() => {
			listeners.delete(setDefaultLocale);

			if (listeners.size === 0) {
				window.removeEventListener("languagechange", updateLocale);
			}
		});
	}

	return {
		locale: () => defaultLocale().locale,
		direction: () => defaultLocale().direction,
	};
}
