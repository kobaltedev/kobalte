/*
 * Portions of this file are based on code from ariakit.
 * MIT Licensed, Copyright (c) Diego Haz.
 *
 * Credits to the Ariakit team:
 * https://github.com/ariakit/ariakit/blob/84e97943ad637a582c01c9b56d880cd95f595737/packages/ariakit/src/hovercard/hovercard.tsx
 */

import { isPointInPolygon, type Polygon } from "@kobalte/utils";
import { createPresence } from "@solid-primitives/presence";
import { isServer } from "@solidjs/web";
import {
	type Accessor,
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	omit,
	onCleanup,
	type ParentProps,
	untrack,
} from "solid-js";
import { Popper, type PopperRootOptions } from "../popper/index.tsx";
import { getSafeAreaPolygon } from "../popper/safe-area-polygon.ts";
import type { Placement } from "../popper/utils.ts";
import { createDisclosureState } from "../primitives/create-disclosure-state/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	HoverCardContext,
	type HoverCardContextValue,
	type HoverCardDataSet,
} from "./hover-card-context.tsx";

export interface HoverCardRootOptions
	extends Omit<
		PopperRootOptions,
		"anchorRef" | "contentRef" | "onCurrentPlacementChange"
	> {
	/** The controlled open state of the hovercard. */
	open?: boolean;

	/**
	 * The default open state when initially rendered.
	 * Useful when you do not need to control the open state.
	 */
	defaultOpen?: boolean;

	/** Event handler called when the open state of the hovercard changes. */
	onOpenChange?: (isOpen: boolean) => void;

	/** The duration from when the mouse enters the trigger until the hovercard opens. */
	openDelay?: number;

	/** The duration from when the mouse leaves the trigger or content until the hovercard closes. */
	closeDelay?: number;

	/** Whether to close the hovercard even if the user cursor is inside the safe area between the trigger and hovercard. */
	ignoreSafeArea?: boolean;

	/**
	 * Used to force mounting the hovercard (portal and content) when more control is needed.
	 * Useful when controlling animation with SolidJS animation libraries.
	 */
	forceMount?: boolean;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;
}

export interface HoverCardRootProps extends ParentProps<HoverCardRootOptions> {}

/**
 * A popover that allows sighted users to preview content available behind a link.
 */
export function HoverCardRoot(props: HoverCardRootProps) {
	const defaultId = `hovercard-${createUniqueId()}`;

	const mergedProps = mergeDefaults(
		{
			id: defaultId,
			openDelay: 700,
			closeDelay: 300,
		},
		props,
	);

	const others = omit(
		mergedProps,
		"id",
		"open",
		"defaultOpen",
		"onOpenChange",
		"openDelay",
		"closeDelay",
		"ignoreSafeArea",
		"forceMount",
	);

	let openTimeoutId: number | undefined;
	let closeTimeoutId: number | undefined;

	const [triggerRef, setTriggerRef] = createSignal<HTMLElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [contentRef, setContentRef] = createSignal<HTMLElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	const [currentPlacement, setCurrentPlacement] = createSignal<Placement>(
		untrack(() => others.placement!),
	);

	const disclosureState = createDisclosureState({
		open: () => mergedProps.open,
		defaultOpen: () => mergedProps.defaultOpen,
		onOpenChange: (isOpen) => mergedProps.onOpenChange?.(isOpen),
	});

	const { isMounted: contentPresent } = createPresence(
		() => mergedProps.forceMount || disclosureState.isOpen() || undefined,
		{ transitionDuration: 0, animations: true, element: contentRef },
	);

	const openWithDelay = () => {
		if (isServer) {
			return;
		}

		openTimeoutId = window.setTimeout(() => {
			openTimeoutId = undefined;
			disclosureState.open();
		}, mergedProps.openDelay);
	};

	const closeWithDelay = () => {
		if (isServer) {
			return;
		}

		closeTimeoutId = window.setTimeout(() => {
			closeTimeoutId = undefined;
			disclosureState.close();
		}, mergedProps.closeDelay);
	};

	const cancelOpening = () => {
		if (isServer) {
			return;
		}

		window.clearTimeout(openTimeoutId);
		openTimeoutId = undefined;
	};

	const cancelClosing = () => {
		if (isServer) {
			return;
		}

		window.clearTimeout(closeTimeoutId);
		closeTimeoutId = undefined;
	};

	const isTargetOnHoverCard = (target: Node | null) => {
		return (
			(triggerRef()?.contains(target) ?? false) ||
			(contentRef()?.contains(target) ?? false)
		);
	};

	let cachedPolygon: Polygon | undefined;
	const invalidatePolygon = () => {
		cachedPolygon = undefined;
	};

	const getPolygonSafeArea = (placement: Placement) => {
		if (cachedPolygon) {
			return cachedPolygon;
		}

		const triggerEl = triggerRef();
		const contentEl = contentRef();

		if (!triggerEl || !contentEl) {
			return;
		}

		cachedPolygon = getSafeAreaPolygon(placement, triggerEl, contentEl);
		return cachedPolygon;
	};

	const onHoverOutside = (event: PointerEvent) => {
		const target = event.target as Node | null;

		// Don't close if the mouse is moving through valid hovercard element.
		if (isTargetOnHoverCard(target)) {
			cancelClosing();
			return;
		}

		if (!mergedProps.ignoreSafeArea) {
			const polygon = getPolygonSafeArea(currentPlacement());

			//Don't close if the current's event mouse position is inside the polygon safe area.
			if (
				polygon &&
				isPointInPolygon([event.clientX, event.clientY], polygon)
			) {
				cancelClosing();
				return;
			}
		}

		// If there's already a scheduled timeout to hide the hovercard, we do nothing.
		if (closeTimeoutId) {
			return;
		}

		// Otherwise, hide the hovercard after the close delay.
		closeWithDelay();
	};

	createEffect(
		() => disclosureState.isOpen(),
		(isOpen) => {
			invalidatePolygon();
			if (isServer || !isOpen) return;

			// Checks whether the mouse is moving outside the hovercard.
			// If yes, hide the card after the close delay.
			// Added directly rather than through `createEventListener`: an effect's
			// apply function cannot create owned primitives in Solid 2.
			const doc = document;
			const win = window;
			doc.addEventListener("pointermove", onHoverOutside, {
				capture: true,
				passive: true,
			});
			win.addEventListener("scroll", invalidatePolygon, {
				capture: true,
				passive: true,
			});
			win.addEventListener("resize", invalidatePolygon, { passive: true });
			return () => {
				invalidatePolygon();
				doc.removeEventListener("pointermove", onHoverOutside, {
					capture: true,
				});
				win.removeEventListener("scroll", invalidatePolygon, {
					capture: true,
				});
				win.removeEventListener("resize", invalidatePolygon);
			};
		},
	);

	// cleanup all timeout on unmount.
	onCleanup(() => {
		cancelOpening();
		cancelClosing();
	});

	const dataset: Accessor<HoverCardDataSet> = createMemo(() => ({
		"data-expanded": disclosureState.isOpen() ? "" : undefined,
		"data-closed": !disclosureState.isOpen() ? "" : undefined,
	}));

	const context: HoverCardContextValue = {
		dataset,
		isOpen: disclosureState.isOpen,
		contentPresent,
		openWithDelay,
		closeWithDelay,
		cancelOpening,
		cancelClosing,
		close: disclosureState.close,
		isTargetOnHoverCard,
		setTriggerRef,
		setContentRef,
	};

	return (
		<HoverCardContext value={context}>
			<Popper
				anchorRef={triggerRef}
				contentRef={contentRef}
				onPositionUpdate={invalidatePolygon}
				onCurrentPlacementChange={setCurrentPlacement}
				{...others}
			/>
		</HoverCardContext>
	);
}
