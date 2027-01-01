import type { ValidComponent } from "@solidjs/web";
import {
	type Component,
	createEffect,
	createSignal,
	omit,
	untrack,
} from "solid-js";

import { useMenubarContext } from "../menubar/menubar-context.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import type {
	PopperArrowCommonProps,
	PopperArrowOptions,
	PopperArrowRenderProps,
} from "../popper/index.tsx";
import { PopperArrow } from "../popper/popper-arrow.tsx";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";

export interface NavigationMenuArrowOptions extends PopperArrowOptions {}

export interface NavigationMenuArrowCommonProps<
	T extends HTMLElement = HTMLElement,
> extends PopperArrowCommonProps<T> {}

export interface NavigationMenuArrowRenderProps
	extends NavigationMenuArrowCommonProps,
		PopperArrowRenderProps {}

export type NavigationMenuArrowProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = NavigationMenuArrowOptions &
	Partial<NavigationMenuArrowCommonProps<ElementOf<T>>>;

/**
 * An optional arrow element to render alongside the viewport content.
 * Must be rendered in the viewport.
 */
export function NavigationMenuArrow<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, NavigationMenuArrowProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const menubarContext = useMenubarContext();

	const mergedProps = mergeDefaults(
		{
			size: 15,
		},
		props as NavigationMenuArrowProps,
	);

	const others = omit(mergedProps, "ref");

	const [offset, setOffset] = createSignal(0);

	const horizontal = () => menubarContext.orientation() === "horizontal";

	createEffect(
		() => menubarContext.value(),
		(value) => {
			if (!value || (value as string).includes("link-trigger-")) return;

			const timeoutId = setTimeout(() => {
				const triggerRef = document.querySelector(
					`[data-kb-menu-value-trigger="${value}"]`,
				);
				const arrowRef = untrack(ref);
				if (!triggerRef || !arrowRef) return;

				const isHorizontal = untrack(horizontal);
				const triggerRect = triggerRef.getBoundingClientRect();
				const arrowRect = arrowRef.getBoundingClientRect();

				const middle =
					(isHorizontal ? triggerRect.x : triggerRect.y) +
					(isHorizontal ? triggerRect.width : triggerRect.height) / 2;

				const computed = window.getComputedStyle(arrowRef);

				const initialArrowPos =
					(isHorizontal ? arrowRect.x : arrowRect.y) +
					(isHorizontal ? arrowRect.width : arrowRect.height) / 2 -
					Number.parseFloat(
						computed.transform.split(",")[isHorizontal ? 4 : 5],
					);

				setOffset(middle - initialArrowPos);
			});

			return () => clearTimeout(timeoutId);
		},
	);

	return (
		<PopperArrow<
			Component<
				Omit<NavigationMenuArrowRenderProps, keyof PopperArrowRenderProps>
			>
		>
			ref={[setRef, untrack(() => mergedProps.ref)]}
			style={{
				transform: `translate${horizontal() ? "X" : "Y"}(${offset()}px)`,
				color: "red",
			}}
			{...others}
		/>
	);
}
