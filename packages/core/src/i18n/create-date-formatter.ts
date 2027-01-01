/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/15e101b74966bd5eb719c6529ce71ce57eaed430/packages/@react-aria/i18n/src/useDateFormatter.ts
 */

import { access, type MaybeAccessor } from "@solid-primitives/utils";
import { type Accessor, createMemo } from "solid-js";

import { useLocale } from "./i18n-provider.tsx";

const dateTimeFormatCache = new Map<string, Intl.DateTimeFormat>();

function getDateTimeFormatCacheKey(
	locale: string,
	options?: Intl.DateTimeFormatOptions,
): string {
	if (!options) {
		return locale;
	}
	const entries = Object.entries(options)
		.filter(([, value]) => value !== undefined)
		.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
	if (entries.length === 0) {
		return locale;
	}
	let key = locale;
	for (let i = 0; i < entries.length; i++) {
		key += `|${entries[i][0]}=${String(entries[i][1])}`;
	}
	return key;
}

export function getCachedDateTimeFormat(
	locale: string,
	options?: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
	const key = getDateTimeFormatCacheKey(locale, options);
	let formatter = dateTimeFormatCache.get(key);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat(locale, options);
		dateTimeFormatCache.set(key, formatter);
	}
	return formatter;
}

/**
 * Provides localized date formatting for the current locale. Automatically updates when the locale changes,
 * and handles caching of the date formatter for performance.
 * @param options - Formatting options.
 */
export function createDateFormatter(
	options: MaybeAccessor<Intl.DateTimeFormatOptions>,
): Accessor<Intl.DateTimeFormat> {
	const { locale } = useLocale();

	return createMemo(() => getCachedDateTimeFormat(locale(), access(options)));
}
