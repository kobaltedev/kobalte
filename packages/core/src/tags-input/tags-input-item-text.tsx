import type { ValidComponent } from "@solidjs/web";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useTagsInputItemContext } from "./tags-input-item-context.tsx";

export interface TagsInputItemTextOptions {}

export interface TagsInputItemTextCommonProps<
	_T extends HTMLElement = HTMLElement,
> {}

export interface TagsInputItemTextRenderProps
	extends TagsInputItemTextCommonProps {
	children: string;
	"data-highlighted": "" | undefined;
	"data-disabled": "" | undefined;
}

export type TagsInputItemTextProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TagsInputItemTextOptions &
	Partial<TagsInputItemTextCommonProps<ElementOf<T>>>;

/**
 * Displays the current value of the tag.
 */
export function TagsInputItemText<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, TagsInputItemTextProps<T>>,
) {
	const itemContext = useTagsInputItemContext();

	return (
		<Polymorphic<TagsInputItemTextRenderProps>
			as="span"
			data-highlighted={itemContext.isHighlighted() ? "" : undefined}
			data-disabled={itemContext.isDisabled() ? "" : undefined}
			{...(props as TagsInputItemTextProps)}
		>
			{itemContext.value()}
		</Polymorphic>
	);
}
