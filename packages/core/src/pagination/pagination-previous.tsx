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

export interface PaginationPreviousOptions {}

export interface PaginationPreviousCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface PaginationPreviousRenderProps
	extends PaginationPreviousCommonProps,
		ButtonRootRenderProps {}

export type PaginationPreviousProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = PaginationPreviousOptions &
	Partial<PaginationPreviousCommonProps<ElementOf<T>>>;

export function PaginationPrevious<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, PaginationPreviousProps<T>>,
) {
	const context = usePaginationContext();

	const others = omit(
		props as PaginationPreviousProps & ButtonRootProps,
		"onClick",
		"disabled",
	);

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (event) => {
		if (context.isDisabled()) {
			// A link would still navigate.
			event.preventDefault();
			return;
		}

		context.setPage(context.page() - 1);
	};

	const isDisabled = () => context.isDisabled() || context.page() === 1;

	return (
		<li>
			<ButtonRoot<
				Component<
					Omit<PaginationPreviousRenderProps, keyof ButtonRootRenderProps>
				>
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
