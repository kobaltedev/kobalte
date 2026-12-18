import type { ValidComponent } from "@solidjs/web";
import {
	type Component,
	createEffect,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import { useFormControlContext } from "../form-control/index.ts";
import {
	ListboxRoot,
	type ListboxRootOptions,
	type ListboxRootRenderProps,
} from "../listbox/listbox-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useComboboxContext } from "./combobox-context.tsx";

export interface ComboboxListboxOptions<Option, OptGroup = never>
	extends Pick<
		ListboxRootOptions<Option, OptGroup>,
		"scrollRef" | "scrollToItem" | "children"
	> {}

export interface ComboboxListboxCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
}

export interface ComboboxListboxRenderProps
	extends ComboboxListboxCommonProps,
		ListboxRootRenderProps {
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
}

export type ComboboxListboxProps<
	Option,
	OptGroup = never,
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ComboboxListboxOptions<Option, OptGroup> &
	Partial<ComboboxListboxCommonProps<ElementOf<T>>>;

/**
 * Contains all the items of a `Combobox`.
 */
export function ComboboxListbox<
	Option = any,
	OptGroup = never,
	T extends ValidComponent = "ul",
>(props: PolymorphicProps<T, ComboboxListboxProps<Option, OptGroup, T>>) {
	const formControlContext = useFormControlContext();
	const context = useComboboxContext();

	const mergedProps = merge(
		{
			id: context.generateId("listbox"),
		},
		props as ComboboxListboxProps<Option, OptGroup>,
	);

	const others = omit(mergedProps, "ref");

	const ariaLabelledBy = () => {
		return formControlContext.getAriaLabelledBy(
			others.id,
			context.listboxAriaLabel(),
			undefined,
		);
	};

	createEffect(
		() => others.id!,
		(id) => context.registerListboxId(id),
	);

	return (
		<ListboxRoot<
			Option,
			OptGroup,
			Component<Omit<ComboboxListboxRenderProps, keyof ListboxRootRenderProps>>
		>
			ref={[context.setListboxRef, untrack(() => mergedProps.ref)]}
			state={context.listState()}
			autoFocus={context.autoFocus()}
			shouldUseVirtualFocus
			shouldSelectOnPressUp
			shouldFocusOnHover
			aria-label={context.listboxAriaLabel()}
			aria-labelledby={ariaLabelledBy()}
			renderItem={context.renderItem}
			renderSection={context.renderSection}
			virtualized={context.isVirtualized()}
			{...others}
		/>
	);
}
