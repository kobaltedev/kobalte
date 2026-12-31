/**
 * Whether focus is on an element outside a closing layer, so returning focus to
 * the layer's trigger would take it away from where it was moved.
 * Focus on the page body doesn't count: it lands there when the focused element
 * is removed.
 */
export function hasFocusMovedOutside(
	content: Element | undefined,
	nestedContents: Element[] = [],
) {
	const doc = content?.ownerDocument ?? document;
	const root = content?.getRootNode();
	const activeElement =
		root instanceof ShadowRoot && root.activeElement != null
			? root.activeElement
			: doc.activeElement;

	return (
		activeElement != null &&
		activeElement !== doc.body &&
		activeElement !== doc.documentElement &&
		!content?.contains(activeElement) &&
		!nestedContents.some((nested) => nested.contains(activeElement))
	);
}
