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

import { callHandler } from "@kobalte/utils";
import { createPresence } from "@solid-primitives/presence";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	omit,
	onCleanup,
	onSettled,
	type Ref,
	Show,
	untrack,
} from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createRegisterId } from "../primitives/create-register-id/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	TOAST_INTL_TRANSLATIONS,
	type ToastIntlTranslations,
} from "./toast.intl.ts";
import { ToastContext, type ToastContextValue } from "./toast-context.tsx";
import { useToastRegionContext } from "./toast-region-context.tsx";
import { toastStore } from "./toast-store.ts";
import type { ToastSwipeDirection } from "./types.ts";

const TOAST_SWIPE_START_EVENT = "toast.swipeStart";
const TOAST_SWIPE_MOVE_EVENT = "toast.swipeMove";
const TOAST_SWIPE_CANCEL_EVENT = "toast.swipeCancel";
const TOAST_SWIPE_END_EVENT = "toast.swipeEnd";

export type SwipeEvent = { currentTarget: EventTarget & HTMLElement } & Omit<
	CustomEvent<{ originalEvent: PointerEvent; delta: { x: number; y: number } }>,
	"currentTarget"
>;

export interface ToastRootOptions {
	/** The localized strings of the component. */
	translations?: ToastIntlTranslations;

	/** The id of the toast provided by the `toaster`. */
	toastId: number;

	/**
	 * Control the sensitivity of the toast for accessibility purposes.
	 * For toasts that are the result of a user action, choose `high`.
	 * Toasts generated from background tasks should use `low`.
	 */
	priority?: "high" | "low";

	/**
	 * The time in milliseconds that should elapse before automatically closing the toast.
	 * This will override the value supplied to `Toast.Region`.
	 */
	duration?: number;

	/** Whether the toast should ignore duration and disappear only by a user action. */
	persistent?: boolean;

	/**
	 * Event handler called when the dismiss timer is paused.
	 * This occurs when the pointer is moved over the region or the region is focused.
	 */
	onPause?: () => void;

	/**
	 * Event handler called when the dismiss timer is resumed.
	 * This occurs when the pointer is moved away from the region or the region is blurred.
	 */
	onResume?: () => void;

	/** Event handler called when starting a swipe interaction. */
	onSwipeStart?: (event: SwipeEvent) => void;

	/** Event handler called during a swipe interaction. */
	onSwipeMove?: (event: SwipeEvent) => void;

	/** Event handler called when a swipe interaction is cancelled. */
	onSwipeCancel?: (event: SwipeEvent) => void;

	/** Event handler called at the end of a swipe interaction. */
	onSwipeEnd?: (event: SwipeEvent) => void;

	/**
	 * Event handler called when the escape key is down.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onEscapeKeyDown?: (event: KeyboardEvent) => void;
}

export interface ToastRootCommonProps<T extends HTMLElement = HTMLElement> {
	style?: JSX.CSSProperties | string;
	id: string;
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
}

export interface ToastRootRenderProps extends ToastRootCommonProps {
	role: "status";
	tabindex: 0;
}

export type ToastRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ToastRootOptions & Partial<ToastRootCommonProps<ElementOf<T>>>;

export function ToastRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ToastRootProps<T>>,
) {
	const rootContext = useToastRegionContext();

	const mergedProps = mergeDefaults(
		{
			id: `toast-${createUniqueId()}`,
			priority: "high",
			translations: TOAST_INTL_TRANSLATIONS,
		},
		props as ToastRootProps,
	);

	const others = omit(
		mergedProps as typeof mergedProps & { toastId: string; id: string },
		"ref",
		"translations",
		"toastId",
		"style",
		"priority",
		"duration",
		"persistent",
		"onPause",
		"onResume",
		"onSwipeStart",
		"onSwipeMove",
		"onSwipeCancel",
		"onSwipeEnd",
		"onEscapeKeyDown",
		"onKeyDown",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
	);

	const [isOpen, setIsOpen] = createSignal(true);
	const [titleId, setTitleId] = createSignal<string | undefined>(undefined, {
		ownedWrite: true,
	});
	const [descriptionId, setDescriptionId] = createSignal<string | undefined>(
		undefined,
		{ ownedWrite: true },
	);
	const [isAnimationEnabled, setIsAnimationEnabled] = createSignal(true);
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const { isMounted: present } = createPresence(() => isOpen() || undefined, {
		transitionDuration: 0,
		animations: true,
		element: ref,
	});

	const duration = createMemo(
		() => mergedProps.duration || rootContext.duration(),
	);

	let closeTimerId: number;
	let closeTimerStartTime = 0;
	let closeTimerRemainingTime = untrack(duration);

	let pointerStart: { x: number; y: number } | null = null;
	let swipeDelta: { x: number; y: number } | null = null;

	const close = () => {
		setIsOpen(false);

		// Restore animation for the exit phase, which have been disabled if it's a toast update.
		setIsAnimationEnabled(true);
	};

	// The timer and removal helpers below run from effect callbacks, which are
	// untracked by design, so the props they consult are read untracked.
	const deleteToast = () => {
		toastStore.remove(untrack(() => mergedProps.toastId!));
	};

	const startTimer = (duration: number) => {
		if (!duration || untrack(() => mergedProps.persistent)) {
			return;
		}

		window.clearTimeout(closeTimerId);

		closeTimerStartTime = Date.now();
		closeTimerId = window.setTimeout(close, duration);
	};

	const resumeTimer = () => {
		startTimer(closeTimerRemainingTime);

		untrack(() => mergedProps.onResume?.());
	};

	const pauseTimer = () => {
		const elapsedTime = Date.now() - closeTimerStartTime;
		closeTimerRemainingTime = closeTimerRemainingTime - elapsedTime;

		window.clearTimeout(closeTimerId);

		untrack(() => mergedProps.onPause?.());
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		callHandler(e, mergedProps.onKeyDown);

		if (e.key !== "Escape") {
			return;
		}

		mergedProps.onEscapeKeyDown?.(e);

		if (!e.defaultPrevented) {
			close();
		}
	};

	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerDown);

		if (e.button !== 0) {
			return;
		}

		pointerStart = { x: e.clientX, y: e.clientY };
	};

	const onPointerMove: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerMove);

		if (!pointerStart) {
			return;
		}

		const x = e.clientX - pointerStart.x;
		const y = e.clientY - pointerStart.y;

		const hasSwipeMoveStarted = Boolean(swipeDelta);

		const swipeDirection = rootContext.swipeDirection();
		const isHorizontalSwipe =
			swipeDirection === "left" || swipeDirection === "right";

		const clamp =
			swipeDirection === "left" || swipeDirection === "up"
				? Math.min
				: Math.max;

		const clampedX = isHorizontalSwipe ? clamp(0, x) : 0;
		const clampedY = !isHorizontalSwipe ? clamp(0, y) : 0;

		const moveStartBuffer = e.pointerType === "touch" ? 10 : 2;
		const delta = { x: clampedX, y: clampedY };

		const eventDetail = { originalEvent: e, delta };

		if (hasSwipeMoveStarted) {
			swipeDelta = delta;

			handleAndDispatchCustomEvent(
				TOAST_SWIPE_MOVE_EVENT,
				mergedProps.onSwipeMove,
				eventDetail,
			);

			const { x, y } = delta;
			e.currentTarget.setAttribute("data-swipe", "move");
			e.currentTarget.style.setProperty("--kb-toast-swipe-move-x", `${x}px`);
			e.currentTarget.style.setProperty("--kb-toast-swipe-move-y", `${y}px`);
		} else if (isDeltaInDirection(delta, swipeDirection, moveStartBuffer)) {
			swipeDelta = delta;

			handleAndDispatchCustomEvent(
				TOAST_SWIPE_START_EVENT,
				mergedProps.onSwipeStart,
				eventDetail,
			);
			e.currentTarget.setAttribute("data-swipe", "start");

			(e.target as HTMLElement).setPointerCapture(e.pointerId);
		} else if (Math.abs(x) > moveStartBuffer || Math.abs(y) > moveStartBuffer) {
			// User is swiping in wrong direction, so we disable swipe gesture
			// for the current pointer down interaction
			pointerStart = null;
		}
	};

	const onPointerUp: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (e) => {
		callHandler(e, mergedProps.onPointerUp);

		const delta = swipeDelta;
		const target = e.target as HTMLElement;

		if (target.hasPointerCapture(e.pointerId)) {
			target.releasePointerCapture(e.pointerId);
		}

		swipeDelta = null;
		pointerStart = null;

		if (delta) {
			const toast = e.currentTarget;

			const eventDetail = { originalEvent: e, delta };
			if (
				isDeltaInDirection(
					delta,
					rootContext.swipeDirection(),
					rootContext.swipeThreshold(),
				)
			) {
				handleAndDispatchCustomEvent(
					TOAST_SWIPE_END_EVENT,
					mergedProps.onSwipeEnd,
					eventDetail,
				);

				const { x, y } = delta;
				e.currentTarget.setAttribute("data-swipe", "end");
				e.currentTarget.style.removeProperty("--kb-toast-swipe-move-x");
				e.currentTarget.style.removeProperty("--kb-toast-swipe-move-y");
				e.currentTarget.style.setProperty("--kb-toast-swipe-end-x", `${x}px`);
				e.currentTarget.style.setProperty("--kb-toast-swipe-end-y", `${y}px`);

				close();
			} else {
				handleAndDispatchCustomEvent(
					TOAST_SWIPE_CANCEL_EVENT,
					mergedProps.onSwipeCancel,
					eventDetail,
				);

				e.currentTarget.setAttribute("data-swipe", "cancel");
				e.currentTarget.style.removeProperty("--kb-toast-swipe-move-x");
				e.currentTarget.style.removeProperty("--kb-toast-swipe-move-y");
				e.currentTarget.style.removeProperty("--kb-toast-swipe-end-x");
				e.currentTarget.style.removeProperty("--kb-toast-swipe-end-y");
			}

			// Prevent click event from triggering on items within the toast when
			// pointer up is part of a swipe gesture
			toast.addEventListener("click", (event) => event.preventDefault(), {
				once: true,
			});
		}
	};

	onSettled(() => {
		// Disable animation for updated toast.
		if (
			rootContext
				.toasts()
				.find((toast) => toast.id === mergedProps.toastId && toast.update)
		) {
			setIsAnimationEnabled(false);
		}
	});

	onCleanup(() => {
		if (closeTimerId !== -1) {
			window.clearTimeout(closeTimerId);
		}
	});

	let hasPauseInitialized = false;
	createEffect(
		() => rootContext.isPaused(),
		(isPaused) => {
			if (!hasPauseInitialized) {
				hasPauseInitialized = true;
				return;
			}
			if (!untrack(isOpen)) {
				return;
			}
			if (isPaused) {
				pauseTimer();
			} else {
				resumeTimer();
			}
		},
	);

	// start timer when toast opens or duration changes.
	// we include `open` in deps because closed !== unmounted when animating,
	// so it could reopen before being completely unmounted
	createEffect(
		() => [isOpen(), duration()] as const,
		([isOpenVal, durationVal]) => {
			if (isOpenVal) {
				closeTimerRemainingTime = durationVal;
				if (!untrack(rootContext.isPaused)) {
					startTimer(durationVal);
				}
			} else {
				window.clearTimeout(closeTimerId);
			}
		},
	);

	createEffect(
		() => rootContext.getToast(mergedProps.toastId!)?.dismiss,
		(dismiss) => {
			if (dismiss) close();
		},
	);

	createEffect(
		() => present(),
		(isPresent) => {
			if (!isPresent) deleteToast();
		},
	);

	const context: ToastContextValue = {
		translations: () => mergedProps.translations!,
		close,
		duration,
		isPersistent: () => mergedProps.persistent ?? false,
		closeTimerStartTime: () => closeTimerStartTime,
		generateId: (suffix: string) => `${untrack(() => others.id)}-${suffix}`,
		registerTitleId: createRegisterId(setTitleId),
		registerDescriptionId: createRegisterId(setDescriptionId),
	};

	return (
		<Show when={present()}>
			<ToastContext value={context}>
				<Polymorphic<ToastRootRenderProps>
					as="div"
					ref={[setRef, untrack(() => mergedProps.ref)]}
					role="status"
					tabindex={0}
					style={combineStyle(
						{
							animation: isAnimationEnabled() ? undefined : "none",
							"user-select": "none",
							"touch-action": "none",
						},
						mergedProps.style,
					)}
					aria-live={mergedProps.priority === "high" ? "assertive" : "polite"}
					aria-atomic="true"
					aria-labelledby={titleId()}
					aria-describedby={descriptionId()}
					data-opened={isOpen() ? "" : undefined}
					data-closed={!isOpen() ? "" : undefined}
					data-swipe-direction={rootContext.swipeDirection()}
					onKeyDown={onKeyDown}
					onPointerDown={onPointerDown}
					onPointerMove={onPointerMove}
					onPointerUp={onPointerUp}
					{...others}
				/>
			</ToastContext>
		</Show>
	);
}

function isDeltaInDirection(
	delta: { x: number; y: number },
	direction: ToastSwipeDirection,
	threshold = 0,
) {
	const deltaX = Math.abs(delta.x);
	const deltaY = Math.abs(delta.y);
	const isDeltaX = deltaX > deltaY;

	if (direction === "left" || direction === "right") {
		return isDeltaX && deltaX > threshold;
	}
	return !isDeltaX && deltaY > threshold;
}

function handleAndDispatchCustomEvent<C extends CustomEvent, E extends Event>(
	name: string,
	handler: ((event: C) => void) | undefined,
	detail: { originalEvent: E } & (C extends CustomEvent<infer D> ? D : never),
) {
	const currentTarget = detail.originalEvent.currentTarget as HTMLElement;
	const event = new CustomEvent(name, {
		bubbles: true,
		cancelable: true,
		detail,
	});

	if (handler) {
		currentTarget.addEventListener(name, handler as EventListener, {
			once: true,
		});
	}

	currentTarget.dispatchEvent(event);
}
