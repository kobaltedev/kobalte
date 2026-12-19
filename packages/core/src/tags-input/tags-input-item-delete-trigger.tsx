import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import * as Button from "../button/index.tsx";
import { useFormControlContext } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useTagsInputContext } from "./tags-input-context.tsx";
import { useTagsInputItemContext } from "./tags-input-item-context.tsx";

export interface TagsInputItemDeleteTriggerOptions {}

export interface TagsInputItemDeleteTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	"aria-label": string | undefined;
}

export interface TagsInputItemDeleteTriggerRenderProps
	extends TagsInputItemDeleteTriggerCommonProps,
		Button.ButtonRootRenderProps {
	disabled: boolean | undefined;
	tabindex: number;
	"data-highlighted": "" | undefined;
	"data-disabled": "" | undefined;
}

export type TagsInputItemDeleteTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TagsInputItemDeleteTriggerOptions &
	Partial<TagsInputItemDeleteTriggerCommonProps<ElementOf<T>>>;

/**
 * Removes the tag it belongs to. It is skipped by the Tab key: a focused tag
 * is removed with Backspace or Delete instead.
 */
export function TagsInputItemDeleteTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, TagsInputItemDeleteTriggerProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useTagsInputContext();
	const itemContext = useTagsInputItemContext();

	const others = omit(
		props as TagsInputItemDeleteTriggerProps,
		"onClick",
		"aria-label",
	);

	const isDisabled = () =>
		itemContext.isDisabled() || (formControlContext.isReadOnly() ?? false);

	const handleDelete = () => {
		context.removeTagAt(itemContext.index());
		context.focusInput();
	};

	return (
		<Button.Root<
			Component<
				Omit<
					TagsInputItemDeleteTriggerRenderProps,
					keyof Button.ButtonRootRenderProps
				>
			>
		>
			onClick={composeEventHandlers([props.onClick, handleDelete])}
			disabled={isDisabled()}
			tabindex={-1}
			aria-label={
				props["aria-label"] ??
				context.translations().deleteTagTriggerLabel(itemContext.value())
			}
			data-highlighted={itemContext.isHighlighted() ? "" : undefined}
			data-disabled={isDisabled() ? "" : undefined}
			{...others}
		/>
	);
}
