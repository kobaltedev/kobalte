import { createInertOthers } from "@solid-primitives/interaction";
import { type Accessor, createEffect, untrack } from "solid-js";

import { createInsertionSignal } from "../create-insertion-signal/index.ts";

/**
 * Hides everything outside the targets of a modal layer from assistive
 * technology, including when its content is inserted after effects ran.
 */
export function createInertOutside(
	contentRef: Accessor<HTMLElement | undefined>,
	targets: Accessor<HTMLElement[]>,
	enabled: Accessor<boolean>,
) {
	const [insertedContent, waitForInsertion] = createInsertionSignal();

	// The content can also change while the layer is open.
	createEffect(contentRef, (content) => {
		if (content && !content.isConnected) waitForInsertion(content);
	});

	createInertOthers(
		() => {
			// Look for the elements to hide again once the content is in the page.
			insertedContent();
			return targets();
		},
		enabled,
		{
			ignoreSelector: "[data-kb-top-layer], [data-live-announcer]",
			// Read when the layer opens. It defaults to the `body` of the content's
			// document, which a detached element doesn't have.
			get root() {
				const content = untrack(contentRef);

				if (content && !content.isConnected) {
					waitForInsertion(content);
					return document.body;
				}

				return content?.ownerDocument.body ?? document.body;
			},
		},
	);
}
