import type { InteractOutsideEvent } from "@solid-primitives/interaction";
import type { ValidComponent } from "@solidjs/web";
import { type Component, omit, untrack } from "solid-js";
import {
	MenuContent,
	type MenuContentCommonProps,
	type MenuContentOptions,
	type MenuContentRenderProps,
} from "../menu/index.ts";
import { useMenuContext } from "../menu/menu-context.tsx";
import { useMenuRootContext } from "../menu/menu-root-context.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { hasFocusMovedOutside } from "../primitives/has-focus-moved-outside/index.ts";

export interface DropdownMenuContentOptions extends MenuContentOptions {}

export interface DropdownMenuContentCommonProps<
	T extends HTMLElement = HTMLElement,
> extends MenuContentCommonProps<T> {}

export interface DropdownMenuContentRenderProps
	extends DropdownMenuContentCommonProps,
		MenuContentRenderProps {}

export type DropdownMenuContentProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = DropdownMenuContentOptions &
	Partial<DropdownMenuContentCommonProps<ElementOf<T>>>;

/**
 * Contains the content to be rendered when the dropdown menu is open.
 */
export function DropdownMenuContent<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, DropdownMenuContentProps<T>>,
) {
	const rootContext = useMenuRootContext();
	const context = useMenuContext();

	const others = omit(props, "onCloseAutoFocus", "onInteractOutside");

	let hasInteractedOutside = false;

	const onCloseAutoFocus = (e: Event) => {
		props.onCloseAutoFocus?.(e);

		// Selecting an item can move focus, e.g. to a dialog it opens. Leave it there.
		if (
			!e.defaultPrevented &&
			!hasInteractedOutside &&
			!untrack(() =>
				hasFocusMovedOutside(context.contentRef(), context.nestedMenus()),
			)
		) {
			context.triggerRef()?.focus({ preventScroll: true });
		}

		hasInteractedOutside = false;

		// Always prevent autofocus because we either focus manually or want user agent focus
		e.preventDefault();
	};

	const onInteractOutside = (e: InteractOutsideEvent) => {
		props.onInteractOutside?.(e);

		if (!rootContext.isModal() || e.detail.isContextMenu) {
			hasInteractedOutside = true;
		}
	};

	return (
		<MenuContent<
			Component<
				Omit<DropdownMenuContentRenderProps, keyof MenuContentRenderProps>
			>
		>
			onCloseAutoFocus={onCloseAutoFocus}
			onInteractOutside={onInteractOutside}
			{...others}
		/>
	);
}
