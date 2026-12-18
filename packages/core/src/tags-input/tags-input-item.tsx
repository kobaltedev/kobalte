import { callHandler, composeEventHandlers } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";
import { useFormControlContext } from "../form-control/index.ts";
import { getElementDirection } from "../i18n/get-element-direction.ts";
import { useLocale } from "../i18n/index.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createRovingCollectionItem } from "../primitives/create-roving-collection/index.ts";
import {
	findNextEnabledTagIndex,
	findPreviousEnabledTagIndex,
	useTagsInputContext,
} from "./tags-input-context.tsx";
import { TagsInputItemContext } from "./tags-input-item-context.tsx";

export interface TagsInputItemOptions {
	/** The current value of the tag. */
	value: string;

	/** The index of the tag within the list of tags. */
	index: number;

	/** Whether the tag is disabled: it can't be edited or removed. */
	disabled?: boolean;
}

export interface TagsInputItemCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
	onBlur: JSX.EventHandlerUnion<T, FocusEvent>;
	onDblClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface TagsInputItemRenderProps extends TagsInputItemCommonProps {
	tabindex: number | undefined;
	"aria-disabled": "true" | undefined;
	"data-highlighted": "" | undefined;
	"data-disabled": "" | undefined;
	"data-value": string;
}

export type TagsInputItemProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TagsInputItemOptions & Partial<TagsInputItemCommonProps<ElementOf<T>>>;

/**
 * The container for a single tag. Establishes the item context consumed by
 * `TagsInput.ItemPreview`, `TagsInput.ItemText`, `TagsInput.ItemInput` and
 * `TagsInput.ItemDeleteTrigger`.
 */
export function TagsInputItem<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TagsInputItemProps<T>>,
) {
	let ref: HTMLElement | undefined;

	const formControlContext = useFormControlContext();
	const context = useTagsInputContext();
	const { direction: localeDirection } = useLocale();

	const defaultId = context.generateId(`item-${createUniqueId()}`);

	const mergedProps = merge({ id: defaultId }, props as TagsInputItemProps);

	const others = omit(
		mergedProps,
		"ref",
		"value",
		"index",
		"disabled",
		"id",
		"onKeyDown",
		"onFocus",
		"onBlur",
		"onDblClick",
	);

	const isDisabled = () =>
		(mergedProps.disabled ?? false) ||
		(formControlContext.isDisabled() ?? false);

	const key = () => String(mergedProps.index);

	const selectableItem = createRovingCollectionItem(
		{
			listState: context.listState,
			key,
			textValue: () => mergedProps.value,
			disabled: isDisabled,
		},
		() => ref,
	);

	// Highlighted while the element itself has focus. The roving focused key
	// is kept after focus leaves the tags (it decides which one is tabbable),
	// so it can't be used for this.
	const [isHighlighted, setIsHighlighted] = createSignal(false);

	const startEditing = () => {
		if (
			!isDisabled() &&
			!formControlContext.isReadOnly() &&
			context.isEditable()
		) {
			context.setEditingIndex(mergedProps.index);
		}
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		callHandler(e, mergedProps.onKeyDown as typeof onKeyDown);

		// While this tag is being edited, its `TagsInput.ItemInput` owns all
		// keyboard handling (typing, cursor movement, commit/cancel) — don't
		// also interpret the same keys as tag-level shortcuts.
		if (context.editingIndex() === mergedProps.index) {
			return;
		}

		const isRtl =
			getElementDirection(e.currentTarget, localeDirection()) === "rtl";
		const prevKey = isRtl ? "ArrowRight" : "ArrowLeft";
		const nextKey = isRtl ? "ArrowLeft" : "ArrowRight";

		switch (e.key) {
			case "Enter":
				if (isDisabled()) {
					break;
				}

				e.preventDefault();
				startEditing();
				break;
			case "Backspace":
			case "Delete": {
				if (isDisabled() || formControlContext.isReadOnly()) {
					break;
				}

				e.preventDefault();

				const index = mergedProps.index;
				const collection = context.listState().collection();
				const length = context.value().length;
				const nextIndex = findNextEnabledTagIndex(collection, length, index);
				const prevIndex = findPreviousEnabledTagIndex(collection, index);

				context.removeTagAt(index);

				if (nextIndex !== undefined) {
					context.focusItemAt(nextIndex - 1);
				} else if (prevIndex !== undefined) {
					context.focusItemAt(prevIndex);
				} else {
					context.focusInput();
				}

				break;
			}
			case prevKey: {
				const prevIndex = findPreviousEnabledTagIndex(
					context.listState().collection(),
					mergedProps.index,
				);

				if (prevIndex !== undefined) {
					e.preventDefault();
					context.focusItemAt(prevIndex);
				}

				break;
			}
			case nextKey: {
				e.preventDefault();

				const nextIndex = findNextEnabledTagIndex(
					context.listState().collection(),
					context.value().length,
					mergedProps.index,
				);

				if (nextIndex !== undefined) {
					context.focusItemAt(nextIndex);
				} else {
					context.focusInput();
				}

				break;
			}
		}
	};

	const onDblClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, mergedProps.onDblClick);
		startEditing();
	};

	return (
		<TagsInputItemContext
			value={{
				value: () => mergedProps.value,
				index: () => mergedProps.index,
				isDisabled,
				isHighlighted,
			}}
		>
			<Polymorphic<TagsInputItemRenderProps>
				as="div"
				ref={[(el) => (ref = el), untrack(() => mergedProps.ref)]}
				id={mergedProps.id}
				tabindex={selectableItem.tabIndex()}
				aria-disabled={isDisabled() ? "true" : undefined}
				data-highlighted={isHighlighted() ? "" : undefined}
				data-disabled={isDisabled() ? "" : undefined}
				data-value={mergedProps.value}
				onKeyDown={onKeyDown}
				onFocus={composeEventHandlers([
					mergedProps.onFocus,
					selectableItem.onFocus,
					() => setIsHighlighted(true),
				])}
				onBlur={composeEventHandlers([
					mergedProps.onBlur,
					() => setIsHighlighted(false),
				])}
				onDblClick={onDblClick}
				{...others}
			/>
		</TagsInputItemContext>
	);
}
