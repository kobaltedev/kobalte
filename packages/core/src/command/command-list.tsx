import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createSignal,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useCommandContext } from "./command-context.tsx";

export interface CommandListOptions {
	/**
	 * Accessible label for the list of suggestions.
	 * Defaults to the `listboxLabel` translation ("Suggestions").
	 */
	label?: string;
}

export interface CommandListCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	children: JSX.Element;
}

export interface CommandListRenderProps extends CommandListCommonProps {
	role: "listbox";
	tabindex: -1;
	"aria-label": string;
	"aria-activedescendant": string | undefined;
}

export type CommandListProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CommandListOptions & Partial<CommandListCommonProps<ElementOf<T>>>;

/**
 * Contains the items, groups, separators, `Command.Empty` and `Command.Loading`.
 * Exposes the height of its content as the `--kb-command-list-height` CSS
 * variable so it can be animated.
 */
export function CommandList<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CommandListProps<T>>,
) {
	const context = useCommandContext();

	const mergedProps = merge(
		{ id: context.generateId("list") },
		props as CommandListProps,
	);

	const others = omit(mergedProps, "id", "ref", "label", "children");

	const [ref, setRef] = createSignal<HTMLElement>();
	const [sizerRef, setSizerRef] = createSignal<HTMLElement>();

	createEffect(
		() => mergedProps.id,
		(id) => {
			if (id) {
				return context.registerListId(id);
			}
		},
	);

	createEffect(sizerRef, (sizer) => {
		context.setListInnerRef(sizer);
		return () => context.setListInnerRef(undefined);
	});

	createEffect(
		() => [ref(), sizerRef()] as const,
		([wrapper, sizer]) => {
			if (!wrapper || !sizer || typeof ResizeObserver === "undefined") {
				return;
			}

			let frame: number | undefined;

			const observer = new ResizeObserver(() => {
				frame = requestAnimationFrame(() => {
					wrapper.style.setProperty(
						"--kb-command-list-height",
						`${sizer.offsetHeight.toFixed(1)}px`,
					);
				});
			});

			observer.observe(sizer);

			return () => {
				if (frame !== undefined) {
					cancelAnimationFrame(frame);
				}
				observer.disconnect();
			};
		},
	);

	return (
		<Polymorphic<CommandListRenderProps>
			as="div"
			ref={
				[
					(el: HTMLElement) => setRef(() => el),
					untrack(() => mergedProps.ref),
				] as any
			}
			id={mergedProps.id}
			role="listbox"
			tabindex={-1}
			aria-label={mergedProps.label ?? context.translations().listboxLabel}
			aria-activedescendant={context.selectedItemId()}
			{...others}
		>
			<div
				ref={(el: HTMLElement) => setSizerRef(() => el)}
				data-kb-command-list-sizer=""
			>
				{mergedProps.children}
			</div>
		</Polymorphic>
	);
}
