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
 * https://github.com/chakra-ui/zag/blob/d1dbf9e240803c9e3ed81ebef363739be4273de0/packages/utilities/dismissable/src/dismissable-layer.ts
 */

import {
	type FocusOutsideEvent,
	type InteractOutsideEvent,
	makeInteractOutside,
	type PointerDownOutsideEvent,
} from "@solid-primitives/interaction";
import type { ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	createEffect,
	createMemo,
	createSignal,
	omit,
	onSettled,
	type Ref,
	untrack,
} from "solid-js";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { createInsertionSignal } from "../primitives/create-insertion-signal/index.ts";
import {
	DismissableLayerContext,
	type DismissableLayerContextValue,
	useOptionalDismissableLayerContext,
} from "./dismissable-layer-context.tsx";
import { isInTopLayer, layerStack } from "./layer-stack.tsx";

export interface DismissableLayerOptions {
	/** Closed content can remain mounted during its exit animation or with forceMount. */
	"data-closed"?: string;

	/**
	 * When `true`, hover/focus/click interactions will be disabled on elements outside
	 * the layer. Users will need to click twice on outside elements to
	 * interact with them: once to close the layer, and again to trigger the element.
	 */
	disableOutsidePointerEvents?: boolean;

	/** A list of elements that should not dismiss the layer when interacted with. */
	excludedElements?: Array<Accessor<HTMLElement | undefined>>;

	/**
	 * Event handler called when the escape key is down.
	 * Can be prevented.
	 */
	onEscapeKeyDown?: (event: KeyboardEvent) => void;

	/**
	 * Event handler called when a `pointerdown` event happens outside the layer.
	 * Can be prevented.
	 */
	onPointerDownOutside?: (event: PointerDownOutsideEvent) => void;

	/**
	 * Event handler called when the focus moves outside the layer.
	 * Can be prevented.
	 */
	onFocusOutside?: (event: FocusOutsideEvent) => void;

	/**
	 * Event handler called when an interaction happens outside the layer.
	 * Specifically, when a `pointerdown` event happens outside or focus moves outside of it.
	 * Can be prevented.
	 */
	onInteractOutside?: (event: InteractOutsideEvent) => void;

	/** Handler called when the layer should be dismissed. */
	onDismiss?: () => void;

	/** Whether to ignore the "top most layer" check on interact outside. */
	bypassTopMostLayerCheck?: boolean;

	/**
	 * Called with the current nested layers whenever a child DismissableLayer
	 * registers or unregisters. Use to include portalled child overlays in
	 * `createInertOthers` targets. Internal use only.
	 */
	_nestedLayersSetter?: (layers: Element[]) => void;

	/**
	 * Whether the closed layer is only mounted to finish its exit animation.
	 * Layers nested in it then let clicks through too, even if they are still
	 * open. Leave unset for force-mounted content, which can hold open layers
	 * after it closes. Internal use only.
	 */
	_isExiting?: boolean;
}

export interface DismissableLayerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	ref: Ref<T>;
}

export interface DismissableLayerRenderProps
	extends DismissableLayerCommonProps {}

export type DismissableLayerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = DismissableLayerOptions &
	Partial<DismissableLayerCommonProps<ElementOf<T>>>;

export function DismissableLayer<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, DismissableLayerProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const parentContext = useOptionalDismissableLayerContext();
	const others = omit(
		props as DismissableLayerProps,
		"ref",
		"disableOutsidePointerEvents",
		"excludedElements",
		"onEscapeKeyDown",
		"onPointerDownOutside",
		"onFocusOutside",
		"onInteractOutside",
		"onDismiss",
		"bypassTopMostLayerCheck",
		"_nestedLayersSetter",
		"_isExiting",
	);
	const isExiting = (): boolean =>
		!!props._isExiting || !!parentContext?.isExiting();
	const isClosed = () => props["data-closed"] != null || isExiting();
	const isPointerBlocking = createMemo(() => props.disableOutsidePointerEvents);
	// Child layers registered with this one. Every change is also handed to the
	// owning content component through `_nestedLayersSetter`, so it can keep
	// portalled child overlays among its `createInertOthers` targets (#766).
	let nestedLayers: Element[] = [];
	let isDisposed = false;

	const setNestedLayers = (layers: Element[]) => {
		nestedLayers = layers;

		if (!isDisposed) {
			untrack(() => props._nestedLayersSetter)?.(layers);
		}
	};

	// The owning content component outlives this layer (it unmounts with the
	// content's presence), so don't leave it holding detached child elements.
	// Teardown goes through onSettled's cleanup: Solid 2.0.5 throws
	// REACTIVE_WRITE_IN_OWNED_SCOPE for a signal write inside `onCleanup`.
	onSettled(() => () => {
		untrack(() => props._nestedLayersSetter)?.([]);
		isDisposed = true;
	});

	const registerNestedLayer = (element: Element) => {
		setNestedLayers([...nestedLayers, element]);

		const parentUnregister = parentContext?.registerNestedLayer(element);

		return () => {
			setNestedLayers(nestedLayers.filter((e) => e !== element));
			parentUnregister?.();
		};
	};

	const shouldExcludeElement = (element: Element) => {
		return untrack(() => {
			if (!ref()) {
				return false;
			}

			return (
				isInTopLayer(element) ||
				props.excludedElements?.some((node) => node()?.contains(element)) ||
				nestedLayers.some((layer) => layer.contains(element))
			);
		});
	};

	const onPointerDownOutside = (e: PointerDownOutsideEvent) => {
		untrack(() => {
			if (!ref() || layerStack.isBelowPointerBlockingLayer(ref()!)) {
				return;
			}

			if (
				!props.bypassTopMostLayerCheck &&
				!layerStack.isTopMostLayer(ref()!)
			) {
				return;
			}

			props.onPointerDownOutside?.(e);
			props.onInteractOutside?.(e);

			if (!e.defaultPrevented) {
				props.onDismiss?.();
			}
		});
	};

	const onFocusOutside = (e: FocusOutsideEvent) => {
		untrack(() => {
			props.onFocusOutside?.(e);
			props.onInteractOutside?.(e);

			if (!e.defaultPrevented) {
				props.onDismiss?.();
			}
		});
	};

	const [insertedElement, waitForInsertion] = createInsertionSignal();

	// Register the layer whenever the element becomes available. This must react
	// to `ref()` instead of running once on settle: when the content mounts late
	// (e.g. Drawer opens after a state-machine step) the ref write has not landed
	// yet at settle time, so a one-shot registration would be skipped for good and
	// the layer would ignore Escape and outside interactions.
	createEffect(
		() => [ref(), insertedElement()] as const,
		([element]) => {
			if (!element) {
				return;
			}

			if (!element.isConnected) {
				return waitForInsertion(element);
			}

			const doc = element.ownerDocument ?? document;

			const onKeyDown = (e: KeyboardEvent) => {
				if (
					e.key !== "Escape" ||
					e.repeat ||
					e.shiftKey ||
					e.ctrlKey ||
					e.altKey ||
					e.metaKey
				) {
					return;
				}

				untrack(() => {
					if (!layerStack.isTopMostLayer(element)) {
						return;
					}

					props.onEscapeKeyDown?.(e);

					if (!e.defaultPrevented && props.onDismiss) {
						e.preventDefault();
						props.onDismiss();
					}
				});
			};

			doc.addEventListener("keydown", onKeyDown);

			// Listens on the element's document, so it has to be inserted by now.
			const stopInteractOutside = makeInteractOutside(element, {
				shouldExcludeElement,
				onPointerDownOutside,
				onFocusOutside,
			});

			untrack(() => {
				layerStack.addLayer({
					node: element,
					isPointerBlocking: isPointerBlocking(),
					isClosed: isClosed(),
					dismiss: props.onDismiss,
				});

				layerStack.assignPointerEventToLayers();

				layerStack.disableBodyPointerEvents(element);
			});

			const unregisterFromParentLayer =
				parentContext?.registerNestedLayer(element);

			return () => {
				doc.removeEventListener("keydown", onKeyDown);
				stopInteractOutside();

				layerStack.removeLayer(element);

				unregisterFromParentLayer?.();

				// Re-assign pointer event to remaining layers.
				layerStack.assignPointerEventToLayers();

				layerStack.restoreBodyPointerEvents(element);
			};
		},
	);

	// A non-modal layer can close without changing the body's pointer lock.
	createEffect(
		isClosed,
		(closed) => {
			const layer = layerStack.find(untrack(ref));
			if (layer) {
				layer.isClosed = closed;
				layerStack.assignPointerEventToLayer(layer);
			}
		},
		{ defer: true },
	);

	createEffect(
		() => ({ ref: ref(), disabled: isPointerBlocking() }),
		({ ref, disabled: disableOutsidePointerEvents }) => {
			// A detached layer isn't registered yet, see above.
			if (!ref?.isConnected) return;

			const layer = layerStack.find(ref);

			if (layer && layer.isPointerBlocking !== disableOutsidePointerEvents) {
				// Keep layer in sync with the prop.
				layer.isPointerBlocking = disableOutsidePointerEvents;

				// Update layers pointer-events since this layer "isPointerBlocking" has changed.
				layerStack.assignPointerEventToLayers();
			}

			if (disableOutsidePointerEvents) {
				layerStack.disableBodyPointerEvents(ref);
			} else {
				// The previous run's cleanup ran while this layer was still pointer
				// blocking, so it kept the body blocked. A closing layer stays mounted
				// during its exit animation, so release the body now.
				layerStack.restoreBodyPointerEvents(ref);
			}

			return () => {
				layerStack.restoreBodyPointerEvents(ref);
			};
		},
		{ defer: true },
	);

	const context: DismissableLayerContextValue = {
		registerNestedLayer,
		isExiting,
	};

	// TODO: restore <Polymorphic> once @solidjs/web Dynamic/spread passes ref callbacks correctly
	return (
		<DismissableLayerContext value={context}>
			<div ref={[setRef, untrack(() => props.ref)]} {...(others as any)}>
				{(others as any).children}
			</div>
		</DismissableLayerContext>
	);
}
