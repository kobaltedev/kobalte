import { type Accessor, createSignal, onCleanup } from "solid-js";

/**
 * Lets an effect run again once a detached element is in the page.
 *
 * Solid can run effects before it inserts the elements they use. Until then, an
 * element cloned from a `<template>` belongs to the template's document, which
 * has no `body` or window.
 *
 * An effect that needs the element to be in the page should track the returned
 * accessor, and call `waitForInsertion` when it finds `isConnected` is `false`.
 * The effect has to check this itself: effects can run on either side of the
 * insertion, so another one may already find the element in the page.
 */
export function createInsertionSignal(): [
	insertedElement: Accessor<Element | undefined>,
	waitForInsertion: (element: Element) => VoidFunction,
] {
	const [insertedElement, setInsertedElement] = createSignal<
		Element | undefined
	>(undefined);

	let stopWaiting: VoidFunction | undefined;

	const waitForInsertion = (element: Element) => {
		stopWaiting?.();

		let isDone = false;

		const stop = () => {
			isDone = true;
			observer.disconnect();
			resizeObserver?.disconnect();
		};

		const check = () => {
			if (isDone || !element.isConnected) return;
			stop();
			setInsertedElement(() => element);
		};

		const observer = new MutationObserver(check);
		observer.observe(document, { childList: true, subtree: true });

		// The observer above doesn't see insertions inside a shadow root. This one
		// reports the element once it has a size, wherever it was inserted.
		// Waiting a frame keeps the resulting updates out of its notification loop.
		const resizeObserver =
			typeof ResizeObserver === "function"
				? new ResizeObserver(() => requestAnimationFrame(check))
				: undefined;
		resizeObserver?.observe(element);

		// Usually the element is inserted later in the current task.
		queueMicrotask(check);

		stopWaiting = stop;
		return stop;
	};

	onCleanup(() => stopWaiting?.());

	return [insertedElement, waitForInsertion];
}
