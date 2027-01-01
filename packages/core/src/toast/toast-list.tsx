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
import { isServer, type JSX, type ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	omit,
	type Ref,
	untrack,
} from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";

import { useToastRegionContext } from "./toast-region-context.tsx";

export interface ToastListOptions {}

export interface ToastListCommonProps<T extends HTMLElement = HTMLElement> {
	ref: Ref<T>;
	onFocusIn: JSX.EventHandlerUnion<T, FocusEvent>;
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerLeave: JSX.EventHandlerUnion<T, PointerEvent>;
}

export interface ToastListRenderProps extends ToastListCommonProps {
	children: JSX.Element;
	tabindex: -1;
}

export type ToastListProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ToastListOptions & Partial<ToastListCommonProps<ElementOf<T>>>;

/**
 * The list containing all rendered toasts.
 * Must be inside a `Toast.Region`.
 */
export function ToastList<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ToastListProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const context = useToastRegionContext();

	const others = omit(
		props as ToastListProps,
		"ref",
		"onFocusIn",
		"onFocusOut",
		"onPointerDown",
		"onPointerMove",
		"onPointerLeave",
	);

	// A touch pointer is gone once lifted, but `:hover` can stay set after a tap.
	let isTouchPointer = false;
	let lastPointer: { x: number; y: number } | undefined;

	// Whether `pauseOnPageIdle` is currently holding the timers.
	let isWindowBlurred = false;

	const isFocusInside = (el: HTMLElement | undefined) =>
		Boolean(el?.contains((el.ownerDocument ?? document).activeElement));

	const isPointerInside = (
		el: HTMLElement | undefined,
		hasOpenToasts: boolean,
	) => {
		if (!el || !hasOpenToasts || isTouchPointer || !el.matches(":hover")) {
			return false;
		}

		// `:hover` can remain stale synchronously right after a toast is removed
		// before the browser re-runs hit testing. When layout bounds and pointer
		// coordinates are available, check whether the pointer is still in the list.
		if (lastPointer) {
			const rect = el.getBoundingClientRect();
			if (rect.width > 0 || rect.height > 0) {
				return (
					lastPointer.x >= rect.left &&
					lastPointer.x <= rect.right &&
					lastPointer.y >= rect.top &&
					lastPointer.y <= rect.bottom
				);
			}
		}

		return true;
	};

	const onFocusIn: JSX.EventHandlerUnion<HTMLElement, FocusEvent> = (e) => {
		callHandler(
			e,
			props.onFocusIn as
				| JSX.EventHandlerUnion<HTMLElement, FocusEvent>
				| undefined,
		);

		if (context.pauseOnInteraction() && !context.isPaused()) {
			context.pauseAllTimer();
		}
	};

	const onFocusOut: JSX.EventHandlerUnion<HTMLElement, FocusEvent> = (e) => {
		callHandler(
			e,
			props.onFocusOut as
				| JSX.EventHandlerUnion<HTMLElement, FocusEvent>
				| undefined,
		);

		// The newly focused element isn't inside the toast list.
		if (!isWindowBlurred && !ref()?.contains(e.relatedTarget as HTMLElement)) {
			context.resumeAllTimer();
		}
	};

	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(
			e,
			props.onPointerDown as
				| JSX.EventHandlerUnion<HTMLElement, PointerEvent>
				| undefined,
		);

		// A tap may not fire pointermove.
		isTouchPointer = e.pointerType === "touch";
		lastPointer = isTouchPointer ? undefined : { x: e.clientX, y: e.clientY };
	};

	const onPointerMove: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(
			e,
			props.onPointerMove as
				| JSX.EventHandlerUnion<HTMLElement, PointerEvent>
				| undefined,
		);

		isTouchPointer = e.pointerType === "touch";
		lastPointer = isTouchPointer ? undefined : { x: e.clientX, y: e.clientY };

		if (context.pauseOnInteraction() && !context.isPaused()) {
			context.pauseAllTimer();
		}
	};

	const onPointerLeave: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(
			e,
			props.onPointerLeave as
				| JSX.EventHandlerUnion<HTMLElement, PointerEvent>
				| undefined,
		);

		lastPointer = undefined;

		// The current active element isn't inside the toast list.
		if (!isWindowBlurred && !isFocusInside(ref())) {
			context.resumeAllTimer();
		}
	};

	const hasToasts = createMemo(() => context.toasts().length > 0);

	// Removing the hovered or focused toast doesn't fire pointerleave or focusout
	// on the list, so resume the timers when a toast is removed and neither focus
	// nor the pointer is still inside the list. While the window is blurred, they
	// resume on window focus instead.
	createEffect(
		() => context.toasts().map((toast) => toast.id),
		(ids, prevIds) => {
			if (!prevIds?.some((id) => !ids.includes(id))) return;

			if (
				isWindowBlurred ||
				!untrack(context.isPaused) ||
				!untrack(context.pauseOnInteraction)
			) {
				return;
			}

			const el = untrack(ref);

			if (!isFocusInside(el) && !isPointerInside(el, ids.length > 0)) {
				context.resumeAllTimer();
			}
		},
	);

	createEffect(
		() => [context.hotkey(), ref()] as const,
		([hotkey, el]) => {
			if (isServer || !el || hotkey.length === 0) return;

			const doc = el.ownerDocument ?? document;

			const onKeyDown = (event: KeyboardEvent) => {
				const isHotkeyPressed = hotkey.every(
					(key) => (event as any)[key] || event.code === key,
				);

				if (isHotkeyPressed) {
					el.focus({ preventScroll: true });
				}
			};

			doc.addEventListener("keydown", onKeyDown);

			return () => doc.removeEventListener("keydown", onKeyDown);
		},
	);

	createEffect(
		() => [context.pauseOnPageIdle(), hasToasts()] as const,
		([pauseOnPageIdle, active]) => {
			if (isServer || !pauseOnPageIdle || !active) return;

			const win = untrack(ref)?.ownerDocument?.defaultView ?? window;

			const onBlur = () => {
				isWindowBlurred = true;
				context.pauseAllTimer();
			};

			const onFocus = () => {
				isWindowBlurred = false;
				context.resumeAllTimer();
			};

			win.addEventListener("blur", onBlur);
			win.addEventListener("focus", onFocus);

			return () => {
				win.removeEventListener("blur", onBlur);
				win.removeEventListener("focus", onFocus);

				// The window focus event would be missed from here on.
				if (isWindowBlurred) {
					isWindowBlurred = false;

					const el = untrack(ref);
					const open = untrack(hasToasts);
					if (
						!open ||
						!untrack(context.pauseOnInteraction) ||
						(!isFocusInside(el) && !isPointerInside(el, open))
					) {
						context.resumeAllTimer();
					}
				}
			};
		},
	);

	return (
		<Polymorphic<ToastListRenderProps>
			as="div"
			ref={[setRef, untrack(() => (props as ToastListProps).ref)]}
			tabindex={-1}
			onFocusIn={onFocusIn}
			onFocusOut={onFocusOut}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerLeave={onPointerLeave}
			{...others}
		>
			<For each={context.toasts()}>
				{(toast) => {
					const Component = untrack(() => toast.toastComponent);
					const id = untrack(() => toast.id);
					return Component({ toastId: id });
				}}
			</For>
		</Polymorphic>
	);
}
