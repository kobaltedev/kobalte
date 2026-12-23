/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/8f2f2acb3d5850382ebe631f055f88c704aa7d17/packages/@react-aria/utils/src/scrollIntoView.ts
 */

/**
 * Scrolls `scrollView` so that `element` is visible.
 * Similar to `element.scrollIntoView({block: 'nearest'})`,
 * but doesn't affect parents above `scrollView` (e.g. the window).
 */
export function scrollIntoView(scrollView: HTMLElement, element: HTMLElement) {
	const [offsetX, offsetY] = relativeOffset(scrollView, element);
	const width = element.offsetWidth;
	const height = element.offsetHeight;
	const initialX = scrollView.scrollLeft;
	const initialY = scrollView.scrollTop;
	let x = initialX;
	let y = initialY;
	const maxX = x + scrollView.offsetWidth;
	const maxY = y + scrollView.offsetHeight;

	if (offsetX <= x) {
		x = offsetX;
	} else if (offsetX + width > maxX) {
		x += offsetX + width - maxX;
	}
	if (offsetY <= y) {
		y = offsetY;
	} else if (offsetY + height > maxY) {
		y += offsetY + height - maxY;
	}

	if (x !== initialX) {
		scrollView.scrollLeft = x;
	}
	if (y !== initialY) {
		scrollView.scrollTop = y;
	}
}

/**
 * Computes the offset left and top from child to ancestor by accumulating
 * offsetLeft and offsetTop in a single traversal through intervening offsetParents.
 */
function relativeOffset(
	ancestor: HTMLElement,
	child: HTMLElement,
): [number, number] {
	let sumX = 0;
	let sumY = 0;
	while (child.offsetParent) {
		sumX += child.offsetLeft;
		sumY += child.offsetTop;
		if (child.offsetParent === ancestor) {
			// Stop once we have found the ancestor we are interested in.
			break;
		}
		if (child.offsetParent.contains(ancestor)) {
			// If the ancestor is not `position:relative`, then we stop at
			// _its_ offset parent, and we subtract off _its_ offset, so that
			// we end up with the proper offset from child to ancestor.
			sumX -= ancestor.offsetLeft;
			sumY -= ancestor.offsetTop;
			break;
		}
		child = child.offsetParent as HTMLElement;
	}
	return [sumX, sumY];
}
