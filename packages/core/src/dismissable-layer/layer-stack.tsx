/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/81b25f4b40c54f72aeb106ca0e64e1e09655153e/packages/react/dismissable-layer/src/DismissableLayer.tsx
 *
 * Portions of this file are based on code from zag.
 * MIT Licensed, Copyright (c) 2021 Chakra UI.
 *
 * Credits to the Chakra UI team:
 * https://github.com/chakra-ui/zag/blob/d1dbf9e240803c9e3ed81ebef363739be4273de0/packages/utilities/dismissable/src/layer-stack.ts
 */

export interface LayerModel {
	node: HTMLElement;
	isPointerBlocking?: boolean;
	isClosed: boolean;
	dismiss?: VoidFunction;
}

export const DATA_TOP_LAYER_ATTR = "data-kb-top-layer";

export function isInTopLayer(element: Element) {
	let node = element;
	for (;;) {
		if (node.closest(`[${DATA_TOP_LAYER_ATTR}]`)) {
			return true;
		}

		// The interaction primitive stops retargeting at the layer's own tree.
		const root = node.getRootNode();
		if (root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE || !("host" in root)) {
			return false;
		}
		node = (root as ShadowRoot).host;
	}
}

let originalBodyPointerEvents: string;
let hasDisabledBodyPointerEvents = false;

const layers: Array<LayerModel> = [];

function indexOf(node: HTMLElement | undefined) {
	return layers.findIndex((layer) => layer.node === node);
}

function find(node: HTMLElement | undefined): LayerModel | undefined {
	return layers[indexOf(node)];
}

function isTopMostLayer(node: HTMLElement | null) {
	return layers.length > 0 && layers[layers.length - 1].node === node;
}

function getPointerBlockingLayers() {
	return layers.filter((layer) => layer.isPointerBlocking);
}

function getTopMostPointerBlockingLayer() {
	return [...getPointerBlockingLayers()].slice(-1)[0] as LayerModel | undefined;
}

function hasPointerBlockingLayer() {
	return getPointerBlockingLayers().length > 0;
}

function isBelowPointerBlockingLayer(node: HTMLElement) {
	const highestBlockingIndex = indexOf(getTopMostPointerBlockingLayer()?.node);
	return indexOf(node) < highestBlockingIndex;
}

function addLayer(layer: LayerModel) {
	layers.push(layer);
}

function removeLayer(node: HTMLElement) {
	const index = indexOf(node);

	if (index < 0) {
		return;
	}

	layers.splice(index, 1);
}

function assignPointerEventToLayer({ node, isClosed }: LayerModel) {
	node.style.pointerEvents =
		isClosed || isBelowPointerBlockingLayer(node) ? "none" : "auto";
}

function assignPointerEventToLayers() {
	for (const layer of layers) {
		assignPointerEventToLayer(layer);
	}
}

/**
 * Disable body `pointer-events` if there are "pointer blocking" layers in the stack,
 * and body `pointer-events` has not been disabled yet.
 */
function disableBodyPointerEvents(node: HTMLElement) {
	if (hasPointerBlockingLayer() && !hasDisabledBodyPointerEvents) {
		const ownerDocument = node.ownerDocument;

		originalBodyPointerEvents = document.body.style.pointerEvents;
		ownerDocument.body.style.pointerEvents = "none";

		hasDisabledBodyPointerEvents = true;
	}
}

/**
 * Restore body `pointer-events` style if there is no "pointer blocking" layer in the stack.
 */
function restoreBodyPointerEvents(node: HTMLElement) {
	if (hasPointerBlockingLayer()) {
		return;
	}

	const ownerDocument = node.ownerDocument;

	ownerDocument.body.style.pointerEvents = originalBodyPointerEvents;

	if (ownerDocument.body.style.length === 0) {
		ownerDocument.body.removeAttribute("style");
	}

	hasDisabledBodyPointerEvents = false;
}

export const layerStack = {
	layers,
	isTopMostLayer,
	hasPointerBlockingLayer,
	isBelowPointerBlockingLayer,
	addLayer,
	removeLayer,
	indexOf,
	find,
	assignPointerEventToLayer,
	assignPointerEventToLayers,
	disableBodyPointerEvents,
	restoreBodyPointerEvents,
};
