import type { ValidComponent } from "@solidjs/web";
import { omit, Show } from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useCommandContext } from "./command-context.tsx";

export interface CommandSeparatorOptions {
	/**
	 * Whether the separator is rendered even while searching.
	 * By default it is only rendered when the search query is empty.
	 */
	alwaysRender?: boolean;
}

export interface CommandSeparatorCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface CommandSeparatorRenderProps
	extends CommandSeparatorCommonProps {
	role: "none";
	"aria-hidden": "true";
	"data-kb-command-separator": "";
}

export type CommandSeparatorProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CommandSeparatorOptions &
	Partial<CommandSeparatorCommonProps<ElementOf<T>>>;

/**
 * A visual separator between items or groups.
 * Rendered while the search query is empty, or always with `alwaysRender`.
 * It sits inside the listbox, where only options and groups belong, so it is
 * presentational and hidden from assistive technology.
 */
export function CommandSeparator<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CommandSeparatorProps<T>>,
) {
	const context = useCommandContext();

	const others = omit(props as CommandSeparatorProps, "alwaysRender");

	return (
		<Show
			when={(props as CommandSeparatorProps).alwaysRender || !context.search()}
		>
			<Polymorphic<CommandSeparatorRenderProps>
				as="div"
				role="none"
				aria-hidden="true"
				data-kb-command-separator=""
				{...others}
			/>
		</Show>
	);
}
