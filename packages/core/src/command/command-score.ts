import type { Filter } from "../i18n/index.tsx";

/**
 * Scores how well an item matches the search query.
 * Returns a number between 0 and 1: 1 is the best match and 0 hides the item.
 */
export type CommandFilter = (
	value: string,
	search: string,
	keywords?: string[],
) => number;

const WORD_SEPARATOR = /[\s\-_/.:,()[\]]+/;

/** Whether every character of `query` appears in `text`, in order. */
function isSubsequence(filter: Filter, text: string, query: string) {
	let index = 0;

	for (const char of query) {
		if (/\s/.test(char)) {
			continue;
		}

		let found = false;

		while (index < text.length) {
			const candidate = text.slice(index, index + char.length);
			index += char.length;

			if (filter.startsWith(candidate, char)) {
				found = true;
				break;
			}
		}

		if (!found) {
			return false;
		}
	}

	return true;
}

function scoreText(filter: Filter, text: string, query: string) {
	if (!text) {
		return 0;
	}

	if (filter.startsWith(text, query)) {
		return text.normalize("NFC").length === query.normalize("NFC").length
			? 1
			: 0.9;
	}

	if (
		text
			.split(WORD_SEPARATOR)
			.some((word) => word && filter.startsWith(word, query))
	) {
		return 0.8;
	}

	if (filter.contains(text, query)) {
		return 0.6;
	}

	return 0;
}

/**
 * Creates the default `Command` filter on top of a locale-aware `Filter`
 * (see `createFilter` from `@kobalte/core/i18n`). Matches rank as follows:
 *
 * - exact match: 1
 * - prefix match: 0.9
 * - match at the start of a word: 0.8
 * - substring match: 0.6
 * - every word of the query found somewhere in the value or keywords: 0.4
 * - the query's characters appear in order (e.g. "gco" in "git checkout"): 0.2
 *
 * Keyword matches score slightly lower (x0.95) than the same match on the value.
 */
export function createCommandFilter(filter: Filter): CommandFilter {
	return (value, search, keywords = []) => {
		const query = search.trim();

		if (!query) {
			return 1;
		}

		let best = scoreText(filter, value, query);

		for (const keyword of keywords) {
			best = Math.max(best, scoreText(filter, keyword, query) * 0.95);
		}

		if (best > 0) {
			return best;
		}

		const texts = [value, ...keywords].filter(Boolean);
		const tokens = query.split(/\s+/).filter(Boolean);

		if (
			tokens.length > 1 &&
			tokens.every((token) =>
				texts.some((text) => filter.contains(text, token)),
			)
		) {
			return 0.4;
		}

		if (texts.some((text) => isSubsequence(filter, text, query))) {
			return 0.2;
		}

		return 0;
	};
}
