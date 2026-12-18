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
	ButtonRoot,
	type ButtonRootOptions,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { createToolbarItem } from "./toolbar-item.ts";

export interface ToolbarButtonOptions extends ButtonRootOptions {
	/**
	 * Whether the button is disabled.
	 * A disabled toolbar button stays focusable (with `aria-disabled`) but can't be activated.
	 */
	disabled?: boolean;
}

export interface ToolbarButtonCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface ToolbarButtonRenderProps
	extends ToolbarButtonCommonProps,
		ButtonRootRenderProps {
	"aria-disabled": "true" | undefined;
	"data-disabled": string | undefined;
	"data-orientation": Orientation;
	"data-key": string | undefined;
}

export type ToolbarButtonProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ToolbarButtonOptions & Partial<ToolbarButtonCommonProps<ElementOf<T>>>;

/**
 * A button inside a toolbar. Participates in the toolbar's roving focus.
 */
export function ToolbarButton<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, ToolbarButtonProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const mergedProps = merge(
		{
			id: `toolbar-button-${createUniqueId()}`,
		},
		props as ToolbarButtonProps,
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
		<ButtonRoot<
			Component<
				Omit<
					ToolbarButtonRenderProps,
					Exclude<
						keyof ButtonRootRenderProps,
						"tabindex" | "aria-disabled" | "data-disabled"
					>
				>
			>
		>
			{...others}
			ref={[setRef, untrack(() => mergedProps.ref)]}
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
