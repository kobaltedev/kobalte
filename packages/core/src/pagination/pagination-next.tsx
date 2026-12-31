import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import {
	ButtonRoot,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { usePaginationContext } from "./pagination-context.tsx";

export interface PaginationNextOptions {
	/** Whether the control is disabled. By default, it is on the last page. */
	disabled?: boolean;
}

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

	const others = omit(props as PaginationNextProps, "onClick", "disabled");

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (event) => {
		if (isDisabled()) {
			// A link would still navigate.
			event.preventDefault();
			return;
		}

		context.setPage(context.page() + 1);
	};

	const isDisabled = () =>
		context.isDisabled() ||
		(props.disabled ?? context.page() === context.count());
	const disabledAttributes = () =>
		isDisabled()
			? { tabindex: -1, "aria-disabled": "true" as const, "data-disabled": "" }
			: {};

	return (
		<li>
			<ButtonRoot<
				Component<Omit<PaginationNextRenderProps, keyof ButtonRootRenderProps>>
			>
				disabled={isDisabled()}
				onClick={composeEventHandlers([props.onClick, onClick])}
				{...disabledAttributes}
				{...others}
			/>
		</li>
	);
}
