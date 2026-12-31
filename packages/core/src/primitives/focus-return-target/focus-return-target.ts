/**
 * Where focus should go once a piece of transient content (e.g. a menu) is gone,
 * keyed by its content element. A dialog opened from a menu item can't return
 * focus to that item, so it uses the menu's trigger instead.
 */
const focusReturnTargets = new WeakMap<
	Element,
	() => HTMLElement | undefined
>();

export function setFocusReturnTarget(
	content: Element,
	target: () => HTMLElement | undefined,
) {
	focusReturnTargets.set(content, target);
}

/** The return target of the closest registered content containing `element`. */
export function getFocusReturnTarget(element: Element | null) {
	for (let el = element; el; el = el.parentElement) {
		const target = focusReturnTargets.get(el);
		if (target) return target();
	}
	return undefined;
}

/** The focused element, looking inside open shadow roots. */
export function getDeepActiveElement() {
	let active = document.activeElement;
	while (active?.shadowRoot?.activeElement) {
		active = active.shadowRoot.activeElement;
	}
	return active;
}
