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

export interface PaginationItemOptions {
	/** The page number of this item. (1-indexed) */
	page: number;
}

export interface PaginationItemCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface PaginationItemRenderProps
	extends PaginationItemCommonProps,
		ButtonRootRenderProps {
	"aria-current": "page" | undefined;
	"data-current": "" | undefined;
}

export type PaginationItemProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = PaginationItemOptions & Partial<PaginationItemCommonProps<ElementOf<T>>>;

export function PaginationItem<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, PaginationItemProps<T>>,
) {
	const context = usePaginationContext();

	const others = omit(
		props as PaginationItemProps & ButtonRootProps,
		"page",
		"onClick",
		"disabled",
	);

	const isCurrent = () => {
		return context.page() === props.page;
	};

	const onClick: JSX.EventHandlerUnion<HTMLButtonElement, MouseEvent> = (
		event,
	) => {
		if (context.isDisabled()) {
			// A link would still navigate.
			event.preventDefault();
			return;
		}

		context.setPage(props.page);
	};

	return (
		<li>
			<ButtonRoot<
				Component<Omit<PaginationItemRenderProps, keyof ButtonRootRenderProps>>
			>
				aria-current={isCurrent() ? "page" : undefined}
				data-current={isCurrent() ? "" : undefined}
				disabled={context.isDisabled() || props.disabled}
				onClick={composeEventHandlers([props.onClick, onClick])}
				{...others}
			/>
		</li>
	);
}
