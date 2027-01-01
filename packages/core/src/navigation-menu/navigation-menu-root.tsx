import { createControllableSignal } from "@solid-primitives/controlled-signal";
import { createPresence } from "@solid-primitives/presence";
import type { ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	type Component,
	createEffect,
	createMemo,
	createSignal,
	omit,
	onCleanup,
	type Ref,
	type Setter,
	untrack,
} from "solid-js";
import type {
	MenubarRootCommonProps,
	MenubarRootOptions,
	MenubarRootRenderProps,
} from "../menubar/index.tsx";
import { MenubarRoot } from "../menubar/menubar-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { Popper, type PopperRootOptions } from "../popper/index.tsx";
import type { Placement } from "../popper/utils.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import {
	NavigationMenuContext,
	type NavigationMenuContextValue,
	type NavigationMenuDataSet,
} from "./navigation-menu-context.tsx";

export interface NavigationMenuRootOptions
	extends MenubarRootOptions,
		Omit<
			PopperRootOptions,
			"anchorRef" | "contentRef" | "onCurrentPlacementChange"
		> {
	/**
	 * Delay before the menu opens on hover (default 200).
	 */
	delayDuration?: number;

	/**
	 * Open immediately if hovered again within delay (default 300).
	 */
	skipDelayDuration?: number;

	/**
	 * Used to force mounting when more control is needed.
	 * Useful when controlling animation with SolidJS animation libraries.
	 */
	forceMount?: boolean;

	autoFocusMenu?: boolean;
	onAutoFocusMenuChange?: Setter<boolean>;
}

export interface NavigationMenuRootCommonProps<
	T extends HTMLElement = HTMLElement,
> extends MenubarRootCommonProps<T> {
	ref: Ref<T>;
}

export interface NavigationMenuRootRenderProps
	extends NavigationMenuRootCommonProps,
		MenubarRootRenderProps {}

export type NavigationMenuRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = NavigationMenuRootOptions &
	Partial<NavigationMenuRootCommonProps<ElementOf<T>>>;

/**
 * A visually persistent menu common in desktop applications that provides quick access to a consistent set of commands.
 */
export function NavigationMenuRoot<T extends ValidComponent = "ul">(
	props: PolymorphicProps<T, NavigationMenuRootProps<T>>,
) {
	const mergedProps = mergeDefaults(
		{
			delayDuration: 200,
			skipDelayDuration: 300,
		},
		props as NavigationMenuRootProps,
	);

	const popperProps = omit(
		mergedProps,
		"ref",
		"delayDuration",
		"skipDelayDuration",
		"autoFocusMenu",
		"onAutoFocusMenuChange",
		"defaultValue",
		"value",
		"onValueChange",
		"forceMount",
	);
	const others = omit(
		mergedProps,
		"ref",
		"delayDuration",
		"skipDelayDuration",
		"autoFocusMenu",
		"onAutoFocusMenuChange",
		"defaultValue",
		"value",
		"onValueChange",
		"forceMount",
		"getAnchorRect",
		"placement",
		"gutter",
		"shift",
		"flip",
		"slide",
		"overlap",
		"sameWidth",
		"fitViewport",
		"hideWhenDetached",
		"detachedPadding",
		"arrowPadding",
		"overflowPadding",
		"boundary",
	);

	const [value, setValue] = createControllableSignal<string | undefined | null>(
		{
			value: () => mergedProps.value,
			defaultValue: () => mergedProps.defaultValue,
			onChange: (value) => mergedProps.onValueChange?.(value),
		},
	);
	const [autoFocusMenu, setAutoFocusMenu] = createControllableSignal({
		value: () => mergedProps.autoFocusMenu,
		defaultValue: () => false,
		onChange: (value) => mergedProps.onAutoFocusMenuChange?.(value),
	});

	const [viewportRef, setViewportRef] = createSignal<HTMLElement>();
	const [rootRef, setRootRef] = createSignal<HTMLElement>();

	const [currentPlacement, setCurrentPlacement] = createSignal<Placement>(
		untrack(
			() =>
				popperProps.placement ??
				(others.orientation === "vertical" ? "right" : "bottom"),
		),
	);

	createEffect(
		() => (others.orientation === "vertical" ? "right" : "bottom") as Placement,
		(placement) => {
			setCurrentPlacement(placement);
		},
	);

	let timeoutId: number | undefined;

	onCleanup(() => {
		if (timeoutId !== undefined) {
			clearTimeout(timeoutId);
			timeoutId = undefined;
		}
	});

	const [previousMenu, setPreviousMenu] = createSignal<string>();

	const expanded = createMemo(
		() => !!(value() && !value()!.includes("link-trigger-") && autoFocusMenu()),
	);

	const [openedByHover, setOpenedByHover] = createSignal(false);

	createEffect(value, (current) => {
		if (current == null) setOpenedByHover(false);
	});

	const dataset: Accessor<NavigationMenuDataSet> = createMemo(() => ({
		"data-expanded": expanded() ? "" : undefined,
		"data-closed": !expanded() ? "" : undefined,
	}));

	const { isMounted: viewportPresent } = createPresence(
		() => mergedProps.forceMount || expanded() || undefined,
		{ transitionDuration: 0, animations: true, element: viewportRef },
	);

	createEffect(
		() => viewportPresent(),
		(isPresent) => {
			if (!isPresent) context.setPreviousMenu(undefined);
		},
	);

	const context: NavigationMenuContextValue = {
		dataset,
		delayDuration: () => mergedProps.delayDuration!,
		skipDelayDuration: () => mergedProps.skipDelayDuration!,
		autoFocusMenu: autoFocusMenu as Accessor<boolean>,
		setAutoFocusMenu: setAutoFocusMenu as Setter<boolean>,
		openedByHover,
		setOpenedByHover: setOpenedByHover as Setter<boolean>,
		startLeaveTimer: () => {
			if (timeoutId !== undefined) clearTimeout(timeoutId);
			timeoutId = window.setTimeout(() => {
				timeoutId = undefined;
				context.setAutoFocusMenu(false);
				setValue(undefined);
			}, context.skipDelayDuration());
		},
		cancelLeaveTimer: () => {
			if (timeoutId !== undefined) {
				clearTimeout(timeoutId);
				timeoutId = undefined;
			}
		},
		rootRef,
		setRootRef: setRootRef as Setter<HTMLElement>,
		viewportRef,
		setViewportRef: setViewportRef as Setter<HTMLElement>,
		viewportPresent,
		currentPlacement,
		previousMenu,
		setPreviousMenu,
	};

	return (
		<NavigationMenuContext value={context}>
			<Popper
				anchorRef={rootRef}
				contentRef={viewportRef}
				placement={currentPlacement()}
				onCurrentPlacementChange={setCurrentPlacement}
				{...popperProps}
			>
				<nav>
					<MenubarRoot<
						Component<
							Omit<NavigationMenuRootRenderProps, keyof MenubarRootRenderProps>
						>
					>
						as="ul"
						ref={[context.setRootRef, untrack(() => mergedProps.ref)]}
						value={value() ?? null}
						onValueChange={setValue}
						autoFocusMenu={autoFocusMenu()}
						onAutoFocusMenuChange={setAutoFocusMenu as Setter<boolean>}
						{...others}
					/>
				</nav>
			</Popper>
		</NavigationMenuContext>
	);
}
