import type { Direction } from "./utils.ts";

/**
 * Returns the layout direction of an element from the `dir` attribute on the
 * element or its nearest ancestor that has one. Uses `fallback`, usually the
 * locale's direction, when the element is missing or no ancestor has a `dir`
 * of `"ltr"` or `"rtl"`. `dir="auto"` is ignored.
 *
 * Use this for keyboard navigation and positioning that must match how the
 * element is laid out on screen, which follows `dir` rather than the locale.
 */
export function getElementDirection(
	element: Element | null | undefined,
	fallback: Direction,
): Direction {
	const dir = element?.closest("[dir]")?.getAttribute("dir")?.toLowerCase();

	return dir === "rtl" || dir === "ltr" ? dir : fallback;
}
