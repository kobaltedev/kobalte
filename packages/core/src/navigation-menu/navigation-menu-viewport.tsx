import { composeEventHandlers, type Orientation } from "@kobalte/utils";
import type {
	FocusOutsideEvent,
	InteractOutsideEvent,
	PointerDownOutsideEvent,
} from "@solid-primitives/interaction";
import { combineStyle } from "@solid-primitives/props";
import { createElementSize } from "@solid-primitives/resize-observer";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createEffect,
	createMemo,
	createSignal,
	omit,
	type Ref,
	Show,
	untrack,
} from "solid-js";
import {
	DismissableLayer,
	type DismissableLayerRenderProps,
} from "../dismissable-layer/index.ts";
import {
	type MenubarDataSet,
	useMenubarContext,
} from "../menubar/menubar-context.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { Popper } from "../popper/index.tsx";
import { useNavigationMenuContext } from "./navigation-menu-context.tsx";

export interface NavigationMenuViewportOptions {
	/**
	 * Event handler called when the escape key is down.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onEscapeKeyDown?: (event: KeyboardEvent) => void;

	/**
	 * Event handler called when a pointer event occurs outside the bounds of the component.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onPointerDownOutside?: (event: PointerDownOutsideEvent) => void;

	/**
	 * Event handler called when the focus moves outside the bounds of the component.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onFocusOutside?: (event: FocusOutsideEvent) => void;

	/**
	 * Event handler called when an interaction (pointer or focus event) happens outside the bounds of the component.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onInteractOutside?: (event: InteractOutsideEvent) => void;
}

export interface NavigationMenuViewportCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	ref: Ref<T>;
	style: JSX.CSSProperties | string;
}

export interface NavigationMenuViewportRenderProps
	extends NavigationMenuViewportCommonProps,
		DismissableLayerRenderProps,
		MenubarDataSet {
	role: "presentation";
	"data-orientation": Orientation;
}

export type NavigationMenuViewportProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = NavigationMenuViewportOptions &
	Partial<NavigationMenuViewportCommonProps<ElementOf<T>>>;

export function NavigationMenuViewport<T extends ValidComponent = "li">(
	props: PolymorphicProps<T, NavigationMenuViewportProps<T>>,
) {
	const context = useNavigationMenuContext();
	const menubarContext = useMenubarContext();

	const [ref, setRef] = createSignal<HTMLElement>();

	const others = omit(
		props as NavigationMenuViewportProps,
		"ref",
		"style",
		"onEscapeKeyDown",
	);

	const close = () => {
		menubarContext.setAutoFocusMenu(false);
		menubarContext.closeMenu();
	};

	const onEscapeKeyDown = (_e: KeyboardEvent) => {
		close();
	};

	const size = createElementSize(ref);

	createEffect(
		() =>
			menubarContext.value()
				? menubarContext.menuRefMap().get(menubarContext.value()!)
				: undefined,
		(menu) => {
			if (menu === undefined || menu[0] === undefined) return;
			setRef(menu[0]);
		},
	);

	const height = createMemo((prev) => {
		if (ref() === undefined || !context.viewportPresent()) return undefined;
		if (size.height === null) return prev;
		return size.height;
	});
	const width = createMemo((prev) => {
		if (ref() === undefined || !context.viewportPresent()) return undefined;
		if (size.width === null) return prev;
		return size.width;
	});

	return (
		<Show when={context.viewportPresent()}>
			<Popper.Positioner
				role="presentation"
				style={{
					"pointer-events":
						context.dataset()["data-closed"] != null ? "none" : undefined,
				}}
			>
				<DismissableLayer<
					Component<
						Omit<
							NavigationMenuViewportRenderProps,
							keyof DismissableLayerRenderProps
						>
					>
				>
					as="li"
					role="presentation"
					ref={[context.setViewportRef, untrack(() => props.ref)]}
					excludedElements={[context.rootRef]}
					bypassTopMostLayerCheck
					style={combineStyle(
						{
							"--kb-menu-content-transform-origin":
								"var(--kb-popper-content-transform-origin)",
							"--kb-navigation-menu-viewport-height": height()
								? `${height()}px`
								: undefined,
							"--kb-navigation-menu-viewport-width": width()
								? `${width()}px`
								: undefined,
							position: "relative",
						},
						props.style,
					)}
					onEscapeKeyDown={composeEventHandlers([
						props.onEscapeKeyDown,
						onEscapeKeyDown,
					])}
					onDismiss={close}
					data-orientation={menubarContext.orientation()}
					{...context.dataset()}
					{...others}
				/>
			</Popper.Positioner>
		</Show>
	);
}
