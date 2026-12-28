import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit, onCleanup } from "solid-js";

import type {
	MenuTriggerCommonProps,
	MenuTriggerOptions,
	MenuTriggerRenderProps,
} from "../menu/index.ts";
import { useOptionalMenuContext } from "../menu/menu-context.tsx";
import { MenubarTrigger } from "../menubar/menubar-trigger.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useNavigationMenuContext } from "./navigation-menu-context.tsx";

export interface NavigationMenuTriggerOptions extends MenuTriggerOptions {}

export interface NavigationMenuTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> extends MenuTriggerCommonProps<T> {
	onPointerEnter: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerLeave: JSX.EventHandlerUnion<T, PointerEvent>;
}

export interface NavigationMenuTriggerRenderProps
	extends NavigationMenuTriggerCommonProps,
		MenuTriggerRenderProps {}

export type NavigationMenuTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = NavigationMenuTriggerOptions &
	Partial<NavigationMenuTriggerCommonProps<ElementOf<T>>>;

/**
 * The button that toggles the menubar menu or a menubar link.
 */
export function NavigationMenuTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, NavigationMenuTriggerProps<T>>,
) {
	const context = useNavigationMenuContext();
	const menuContext = useOptionalMenuContext();

	const others = omit(
		props as NavigationMenuTriggerProps,
		"onPointerEnter",
		"onPointerLeave",
		"onClick",
	);

	let timeoutId: number | undefined;
	let innerTimeoutId: number | undefined;

	const clearTimers = () => {
		if (timeoutId !== undefined) {
			clearTimeout(timeoutId);
			timeoutId = undefined;
		}
		if (innerTimeoutId !== undefined) {
			clearTimeout(innerTimeoutId);
			innerTimeoutId = undefined;
		}
	};

	onCleanup(clearTimers);

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(
			e,
			props.onClick as
				| JSX.EventHandlerUnion<HTMLElement, MouseEvent>
				| undefined,
		);

		clearTimers();
	};

	const onPointerEnter: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(
			e,
			props.onPointerEnter as
				| JSX.EventHandlerUnion<HTMLElement, PointerEvent>
				| undefined,
		);

		if (e.pointerType === "touch") return;

		context.cancelLeaveTimer();

		if (context.dataset()["data-expanded"] === "") return;

		clearTimers();
		timeoutId = window.setTimeout(() => {
			timeoutId = undefined;
			menuContext?.triggerRef()?.focus();
			innerTimeoutId = window.setTimeout(() => {
				innerTimeoutId = undefined;
				context.setAutoFocusMenu(true);
			});
		}, context.delayDuration());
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

		if (e.pointerType === "touch") return;

		context.startLeaveTimer();
		clearTimers();
	};

	return (
		<li role="presentation">
			<MenubarTrigger<
				Component<
					Omit<NavigationMenuTriggerRenderProps, keyof MenuTriggerRenderProps>
				>
			>
				onClick={onClick}
				onPointerEnter={onPointerEnter}
				onPointerLeave={onPointerLeave}
				{...others}
			/>
		</li>
	);
}
