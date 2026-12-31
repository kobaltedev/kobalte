import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import {
	ButtonRoot,
	type ButtonRootProps,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { usePaginationContext } from "./pagination-context.tsx";

export interface PaginationNextOptions {}

export interface PaginationNextCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface PaginationNextRenderProps
	extends PaginationNextCommonProps,
		ButtonRootRenderProps {}

export type PaginationNextProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = PaginationNextOptions & Partial<PaginationNextCommonProps<ElementOf<T>>>;

export function PaginationNext<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, PaginationNextProps<T>>,
) {
	const context = usePaginationContext();

	const others = omit(
		props as PaginationNextProps & ButtonRootProps,
		"onClick",
		"disabled",
	);

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (event) => {
		if (context.isDisabled()) {
			// A link would still navigate.
			event.preventDefault();
			return;
		}

		context.setPage(context.page() + 1);
	};

	const isDisabled = () =>
		context.isDisabled() || context.page() === context.count();

	return (
		<li>
			<ButtonRoot<
				Component<Omit<PaginationNextRenderProps, keyof ButtonRootRenderProps>>
			>
				tabindex={isDisabled() ? -1 : undefined}
				disabled={context.isDisabled() || (props.disabled ?? isDisabled())}
				aria-disabled={isDisabled() ? "true" : undefined}
				data-disabled={isDisabled() ? "" : undefined}
				onClick={composeEventHandlers([props.onClick, onClick])}
				{...others}
			/>
		</li>
	);
}
