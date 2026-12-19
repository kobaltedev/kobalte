import { composeEventHandlers, type Orientation } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import {
	LinkRoot,
	type LinkRootOptions,
	type LinkRootRenderProps,
} from "../link/link-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { createToolbarItem } from "./toolbar-item.ts";

export interface ToolbarLinkOptions extends LinkRootOptions {}

export interface ToolbarLinkCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	href: string | undefined;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface ToolbarLinkRenderProps
	extends ToolbarLinkCommonProps,
		LinkRootRenderProps {
	"data-orientation": Orientation;
	"data-key": string | undefined;
}

export type ToolbarLinkProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ToolbarLinkOptions & Partial<ToolbarLinkCommonProps<ElementOf<T>>>;

/**
 * A link inside a toolbar. Participates in the toolbar's roving focus.
 */
export function ToolbarLink<T extends ValidComponent = "a">(
	props: PolymorphicProps<T, ToolbarLinkProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const mergedProps = merge(
		{
			id: `toolbar-link-${createUniqueId()}`,
		},
		props as ToolbarLinkProps,
	);

	const others = omit(mergedProps, "ref", "disabled", "onClick", "onFocus");

	const { context, isDisabled, rovingItem, onClick } = createToolbarItem(
		{
			disabled: () => mergedProps.disabled,
			onClick: () => mergedProps.onClick,
		},
		ref,
	);

	return (
		<LinkRoot<
			Component<
				Omit<
					ToolbarLinkRenderProps,
					Exclude<
						keyof LinkRootRenderProps,
						"tabindex" | "aria-disabled" | "data-disabled"
					>
				>
			>
		>
			{...others}
			ref={[setRef, untrack(() => mergedProps.ref)]}
			disabled={isDisabled()}
			tabindex={rovingItem.tabIndex()}
			aria-disabled={isDisabled() ? "true" : undefined}
			data-disabled={isDisabled() ? "" : undefined}
			data-orientation={context.orientation()}
			data-key={rovingItem.dataKey()}
			onClick={onClick}
			onFocus={composeEventHandlers([mergedProps.onFocus, rovingItem.onFocus])}
		/>
	);
}
