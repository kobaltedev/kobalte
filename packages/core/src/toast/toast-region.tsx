/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/72018163e1fdb79b51d322d471c8fc7d14df2b59/packages/react/toast/src/Toast.tsx
 *
 * Portions of this file are based on code from sonner.
 * MIT Licensed, Copyright (c) 2023 Emil Kowalski.
 *
 * Credits to the sonner team:
 * https://github.com/emilkowalski/sonner/blob/0d027fd3a41013fada9d8a3ef807bcc87053bde8/src/index.tsx
 */

import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	omit,
	onSettled,
} from "solid-js";
import { DATA_TOP_LAYER_ATTR } from "../dismissable-layer/layer-stack.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	TOAST_HOTKEY_PLACEHOLDER,
	TOAST_REGION_INTL_TRANSLATIONS,
	type ToastRegionIntlTranslations,
} from "./toast.intl.ts";
import {
	ToastRegionContext,
	type ToastRegionContextValue,
} from "./toast-region-context.tsx";
import { toastStore } from "./toast-store.ts";
import type { ToastConfig, ToastSwipeDirection } from "./types.ts";

export interface ToastRegionOptions {
	/** The localized strings of the component. */
	translations?: ToastRegionIntlTranslations;

	/**
	 * A label for the toast region to provide context for screen reader users when navigating page landmarks.
	 * Can contain a `{hotkey}` placeholder which will be replaced for you.
	 * @default "Notifications ({hotkey})"
	 */
	"aria-label"?: string;

	/**
	 * The keys to use as the keyboard shortcut that will move focus to the toast region.
	 * Use `event.code` value for each key from [keycode.info](https://www.toptal.com/developers/keycode).
	 * For meta keys, use `ctrlKey`, `shiftKey`, `altKey` and/or `metaKey`.
	 * @default alt + T
	 */
	hotkey?: string[];

	/** The time in milliseconds that should elapse before automatically closing each toast. */
	duration?: number;

	/** The maximum amount of toasts that can be displayed at the same time. */
	limit?: number;

	/** The direction of the pointer swipe that should close the toast. */
	swipeDirection?: ToastSwipeDirection;

	/** The distance in pixels that the swipe gesture must travel before a close is triggered. */
	swipeThreshold?: number;

	/** Whether the toasts close timeout should pause when a toast is hovered or focused. */
	pauseOnInteraction?: boolean;

	/**
	 * Whether the toasts close timeout should pause when the document loses focus or the page is idle
	 * (e.g. switching to a new browser tab).
	 */
	pauseOnPageIdle?: boolean;

	/**
	 * Whether the toast region is marked as a "top layer", so that it:
	 *  - is not aria-hidden when opening an overlay.
	 *  - allows focus even outside a containing focus scope.
	 *  - doesn’t dismiss overlays when clicking on it, even though it is outside.
	 */
	topLayer?: boolean;

	/** The id of the toast region, used for multiple toast regions. */
	regionId?: string;
}

export interface ToastRegionCommonProps<_T extends HTMLElement = HTMLElement> {
	style?: JSX.CSSProperties | string;
	id: string;
}

export interface ToastRegionRenderProps extends ToastRegionCommonProps {
	role: "region";
	tabindex: -1;
	"aria-label": string;
	"data-kb-top-layer": string | undefined;
}

export type ToastRegionProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ToastRegionOptions & Partial<ToastRegionCommonProps<ElementOf<T>>>;

/**
 * The fixed area where toasts appear. Users can jump to by pressing a hotkey.
 * It is up to you to ensure the discoverability of the hotkey for keyboard users.
 */
export function ToastRegion<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ToastRegionProps<T>>,
) {
	const mergedProps = merge(
		{
			id: `toast-region-${createUniqueId()}`,
			hotkey: ["altKey", "KeyT"],
			duration: 5000,
			limit: 3,
			swipeDirection: "right" as const,
			swipeThreshold: 50,
			pauseOnInteraction: true,
			pauseOnPageIdle: true,
			topLayer: true,
			translations: TOAST_REGION_INTL_TRANSLATIONS,
		},
		props as ToastRegionProps,
	);

	const others = omit(
		mergedProps as typeof mergedProps & { id: string },
		"translations",
		"style",
		"hotkey",
		"duration",
		"limit",
		"swipeDirection",
		"swipeThreshold",
		"pauseOnInteraction",
		"pauseOnPageIdle",
		"topLayer",
		"aria-label",
		"regionId",
	);

	// Seed with [] on both server and client, then subscribe to the module-level
	// toast registry in onSettled so SSR and hydration always agree.
	const [allToasts, setAllToasts] = createSignal<ToastConfig[]>([]);

	onSettled(() => {
		setAllToasts(toastStore.snapshot());
		return toastStore.subscribe(setAllToasts);
	});

	const toasts = createMemo(() =>
		allToasts()
			.filter(
				(toast) =>
					toast.region === mergedProps.regionId && toast.dismiss === false,
			)
			.slice(0, mergedProps.limit!),
	);

	const getToast = (id: number) => allToasts().find((toast) => toast.id === id);

	const [isPaused, setIsPaused] = createSignal(false);

	const hasToasts = () => toasts().length > 0;

	// Removing the hovered or focused toast doesn't fire pointerleave or focusout
	// on the list, so resume the timers once the list is empty.
	createEffect(hasToasts, (hasToasts) => {
		if (!hasToasts) setIsPaused(false);
	});

	const hotkeyLabel = () => {
		return mergedProps
			.hotkey!.join("+")
			.replace(/Key/g, "")
			.replace(/Digit/g, "");
	};

	const ariaLabel = () => {
		const label =
			mergedProps["aria-label"] ||
			mergedProps.translations!.notifications(TOAST_HOTKEY_PLACEHOLDER);

		return label.replace(TOAST_HOTKEY_PLACEHOLDER, hotkeyLabel());
	};

	const topLayerAttr = () => ({
		[DATA_TOP_LAYER_ATTR]: mergedProps.topLayer ? "" : undefined,
	});

	const context: ToastRegionContextValue = {
		isPaused,
		toasts,
		getToast,
		hotkey: () => mergedProps.hotkey!,
		duration: () => mergedProps.duration!,
		swipeDirection: () => mergedProps.swipeDirection!,
		swipeThreshold: () => mergedProps.swipeThreshold!,
		pauseOnInteraction: () => mergedProps.pauseOnInteraction!,
		pauseOnPageIdle: () => mergedProps.pauseOnPageIdle!,
		pauseAllTimer: () => setIsPaused(true),
		resumeAllTimer: () => setIsPaused(false),
		generateId: (suffix: string) => `${others.id}-${suffix}`,
	};

	return (
		<ToastRegionContext value={context}>
			<Polymorphic<ToastRegionRenderProps>
				as="div"
				role="region"
				tabindex={-1}
				aria-label={ariaLabel()}
				// In case it has size when empty (e.g. padding), we remove pointer events,
				// so it doesn't prevent interactions with page elements that it overlays.
				// In case it is a top layer, we explicitly enable pointer-events prevented by a `DismissableLayer`.
				style={combineStyle(
					{
						"pointer-events": hasToasts()
							? mergedProps.topLayer
								? "auto"
								: undefined
							: "none",
					},
					mergedProps.style,
				)}
				{...topLayerAttr()}
				{...others}
			/>
		</ToastRegionContext>
	);
}
