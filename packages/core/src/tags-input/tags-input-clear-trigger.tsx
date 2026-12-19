import { composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";

import * as Button from "../button/index.tsx";
import { useFormControlContext } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { useTagsInputContext } from "./tags-input-context.tsx";

export interface TagsInputClearTriggerOptions {}

export interface TagsInputClearTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	"aria-label": string | undefined;
}

export interface TagsInputClearTriggerRenderProps
	extends TagsInputClearTriggerCommonProps,
		Button.ButtonRootRenderProps {
	disabled: boolean | undefined;
	"data-readonly": "" | undefined;
}

export type TagsInputClearTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TagsInputClearTriggerOptions &
	Partial<TagsInputClearTriggerCommonProps<ElementOf<T>>>;

/**
 * Removes every tag, then moves focus to the input.
 * Disabled while there are no tags.
 */
export function TagsInputClearTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, TagsInputClearTriggerProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useTagsInputContext();

	const others = omit(
		props as TagsInputClearTriggerProps,
		"onClick",
		"aria-label",
	);

	const isDisabled = () =>
		(formControlContext.isDisabled() ?? false) ||
		(formControlContext.isReadOnly() ?? false) ||
		context.isEmpty();

	const handleClear = () => {
		context.clearTags();
		context.focusInput();
	};

	return (
		<Button.Root<
			Component<
				Omit<
					TagsInputClearTriggerRenderProps,
					keyof Button.ButtonRootRenderProps
				>
			>
		>
			onClick={composeEventHandlers([props.onClick, handleClear])}
			disabled={isDisabled()}
			aria-label={
				props["aria-label"] ?? context.translations().clearTriggerLabel
			}
			data-readonly={formControlContext.isReadOnly() ? "" : undefined}
			{...others}
		/>
	);
}
