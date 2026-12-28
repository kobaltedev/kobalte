/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/21a7c97dc8efa79fecca36428eec49f187294085/packages/react/collapsible/src/Collapsible.tsx
 */

import { createPresence } from "@solid-primitives/presence";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createSignal,
	merge,
	omit,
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
import {
	type CollapsibleDataSet,
	useCollapsibleContext,
} from "./collapsible-context.tsx";

export interface CollapsibleContentOptions {}

export interface CollapsibleContentCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	style: JSX.CSSProperties | string;
}

export interface CollapsibleContentRenderProps
	extends CollapsibleContentCommonProps,
		CollapsibleDataSet {}

export type CollapsibleContentProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CollapsibleContentOptions &
	Partial<CollapsibleContentCommonProps<ElementOf<T>>>;

/**
 * Contains the content to be rendered when the collapsible is expanded.
 */
export function CollapsibleContent<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CollapsibleContentProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement>();

	const context = useCollapsibleContext();

	const mergedProps = merge(
		{ id: context.generateId("content") },
		props as CollapsibleContentProps,
	);

	const others = omit(mergedProps, "ref", "id", "style");

	const { isMounted: present } = createPresence(
		() => context.shouldMount() || undefined,
		{ transitionDuration: 0, animations: true, element: ref },
	);

	const [height, setHeight] = createSignal(0);
	const [width, setWidth] = createSignal(0);

	// When opening we want it to immediately open to retrieve dimensions.
	// When closing we delay `present` to retrieve dimensions before closing.
	const isOpen = () => context.isOpen() || present();
	let isMountAnimationPrevented = untrack(isOpen);

	onSettled(() => {
		if (!isMountAnimationPrevented) return;

		const raf = requestAnimationFrame(() => {
			isMountAnimationPrevented = false;
		});

		return () => {
			cancelAnimationFrame(raf);
		};
	});

	createEffect(
		/**
		 * depends on `present` because it will be `false` on
		 * animation end (so when close finishes). This allows us to
		 * retrieve the dimensions *before* closing.
		 */
		() => present(),
		() => {
			const el = untrack(ref);
			if (!el) {
				return;
			}

			// block any animations/transitions so the element renders at its full dimensions
			el.style.transitionDuration = "0s";
			el.style.animationName = "none";

			// get width and height from full dimensions
			const rect = el.getBoundingClientRect();
			setHeight(rect.height);
			setWidth(rect.width);

			// kick off any animations/transitions that were originally set up if it isn't the initial mount
			if (!isMountAnimationPrevented) {
				el.style.transitionDuration = "";
				el.style.animationName = "";
			}
		},
	);

	createEffect(
		() => context.isOpen(),
		(open) => {
			const el = untrack(ref);
			if (!open && el) {
				el.style.transitionDuration = "";
				el.style.animationName = "";
			}
		},
	);

	createEffect(
		() => mergedProps.id,
		(id) => context.registerContentId(id),
	);

	return (
		<Show when={present()}>
			<Polymorphic<CollapsibleContentRenderProps>
				as="div"
				ref={[setRef, untrack(() => mergedProps.ref)]}
				id={mergedProps.id}
				style={combineStyle(
					{
						"--kb-collapsible-content-height": height()
							? `${height()}px`
							: undefined,
						"--kb-collapsible-content-width": width()
							? `${width()}px`
							: undefined,
					},
					mergedProps.style,
				)}
				{...context.dataset()}
				{...others}
			/>
		</Show>
	);
}
