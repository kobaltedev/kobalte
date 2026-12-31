import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import {
	ButtonRoot,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";

import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { usePaginationContext } from "./pagination-context.tsx";

export interface PaginationPreviousOptions {
	/** Whether the control is disabled. By default, it is on the first page. */
	disabled?: boolean;
}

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

	const others = omit(props as PaginationPreviousProps, "onClick", "disabled");

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (event) => {
		if (isDisabled()) {
			// A link would still navigate.
			event.preventDefault();
			return;
		}

		context.setPage(context.page() - 1);
	};

	const isDisabled = () =>
		context.isDisabled() || (props.disabled ?? context.page() === 1);
	const disabledAttributes = () =>
		isDisabled()
			? { tabindex: -1, "aria-disabled": "true" as const, "data-disabled": "" }
			: {};

	return (
		<li>
			<ButtonRoot<
				Component<
					Omit<PaginationPreviousRenderProps, keyof ButtonRootRenderProps>
				>
			>
				disabled={isDisabled()}
				onClick={composeEventHandlers([props.onClick, onClick])}
				{...disabledAttributes}
				{...others}
			/>
		</li>
	);
}
