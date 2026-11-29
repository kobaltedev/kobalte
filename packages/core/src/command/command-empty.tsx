import type { ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createSignal,
	omit,
	type Ref,
	Show,
	untrack,
} from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useCommandContext } from "./command-context.tsx";

export interface CommandEmptyOptions {}

export interface CommandEmptyCommonProps<T extends HTMLElement = HTMLElement> {
	ref: Ref<T>;
}

export interface CommandEmptyRenderProps extends CommandEmptyCommonProps {
	role: "presentation";
	"aria-hidden": "true";
}

export type CommandEmptyProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CommandEmptyOptions & Partial<CommandEmptyCommonProps<ElementOf<T>>>;

/**
 * Rendered when no item matches the search query.
 * Items register on the client, so it is never part of the server-rendered HTML.
 * It sits inside the listbox, where only options and groups belong, so it is
 * hidden from assistive technology and its text is announced through the
 * root's live region instead.
 */
export function CommandEmpty<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CommandEmptyProps<T>>,
) {
	const context = useCommandContext();

	const others = omit(props as CommandEmptyProps, "ref");

	const [ref, setRef] = createSignal<HTMLElement>();

	const isShown = () => context.isMounted() && context.filteredCount() === 0;

	// Re-read on search changes, so a message that quotes the search stays current.
	createEffect(
		() => [isShown() ? ref() : undefined, context.search()] as const,
		([el]) => {
			const text = el?.textContent?.trim();

			if (text) {
				return context.registerStatus("empty", text);
			}
		},
	);

	return (
		<Show when={isShown()}>
			<Polymorphic<CommandEmptyRenderProps>
				as="div"
				ref={
					[
						(el: HTMLElement) => setRef(() => el),
						untrack(() => (props as CommandEmptyProps).ref),
					] as any
				}
				role="presentation"
				aria-hidden="true"
				{...others}
			/>
		</Show>
	);
}
