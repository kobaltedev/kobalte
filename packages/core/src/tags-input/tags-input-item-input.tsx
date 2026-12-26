import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createSignal,
	omit,
	onSettled,
	type Ref,
	Show,
	untrack,
} from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useTagsInputContext } from "./tags-input-context.tsx";
import { useTagsInputItemContext } from "./tags-input-item-context.tsx";

export interface TagsInputItemInputOptions {}

export interface TagsInputItemInputCommonProps<
	T extends HTMLElement = HTMLInputElement,
> {
	ref: Ref<T>;
	onInput: JSX.EventHandlerUnion<T, InputEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onBlur: JSX.EventHandlerUnion<T, FocusEvent>;
	"aria-label": string | undefined;
}

export interface TagsInputItemInputRenderProps
	extends TagsInputItemInputCommonProps {
	value: string;
	type: "text";
}

export type TagsInputItemInputProps<
	T extends ValidComponent | HTMLElement = HTMLInputElement,
> = TagsInputItemInputOptions &
	Partial<TagsInputItemInputCommonProps<ElementOf<T>>>;

/**
 * The text field used to edit an existing tag's value. Only rendered while
 * that tag is being edited (see `TagsInput.Root`'s `editable` option).
 * Enter saves the change, Escape cancels it, and so does losing focus with an
 * invalid value.
 */
export function TagsInputItemInput<T extends ValidComponent = "input">(
	props: PolymorphicProps<T, TagsInputItemInputProps<T>>,
) {
	const context = useTagsInputContext();
	const itemContext = useTagsInputItemContext();

	return (
		<Show when={context.editingIndex() === itemContext.index()}>
			<TagsInputItemInputField {...(props as TagsInputItemInputProps)} />
		</Show>
	);
}

function TagsInputItemInputField(props: TagsInputItemInputProps) {
	let ref: HTMLInputElement | undefined;

	const context = useTagsInputContext();
	const itemContext = useTagsInputItemContext();

	const others = omit(
		props,
		"ref",
		"onInput",
		"onKeyDown",
		"onBlur",
		"aria-label",
	);

	// The edit buffer is seeded from the tag's value; the tag keeps its
	// committed value until the edit is saved.
	const [draft, setDraft] = createSignal(() => itemContext.value());

	const finish = () => {
		context.setEditingIndex(undefined);
		context.focusItemAt(itemContext.index());
	};

	const commit = () => {
		context.editTagAt(itemContext.index(), draft());
		finish();
	};

	const onInput: JSX.EventHandlerUnion<HTMLInputElement, InputEvent> = (e) => {
		callHandler(e, props.onInput);
		setDraft(e.currentTarget.value);
	};

	const onKeyDown: JSX.EventHandlerUnion<HTMLInputElement, KeyboardEvent> = (
		e,
	) => {
		callHandler(e, props.onKeyDown);

		// Keep Enter/Escape (and every other key) away from `TagsInput.Item`'s
		// own keydown handler, which would otherwise re-interpret them (e.g.
		// re-open edit mode right after Enter saved it).
		e.stopPropagation();

		if (e.isComposing) {
			return;
		}

		if (e.key === "Enter") {
			e.preventDefault();
			commit();
		} else if (e.key === "Escape") {
			e.preventDefault();
			finish();
		}
	};

	const onBlur: JSX.EventHandlerUnion<HTMLInputElement, FocusEvent> = (e) => {
		callHandler(e, props.onBlur);

		// Enter/Escape already left edit mode, and moving focus back to the tag
		// blurs this input: only commit if we are still editing.
		if (context.editingIndex() === itemContext.index()) {
			context.editTagAt(itemContext.index(), draft());
			context.setEditingIndex(undefined);
		}
	};

	onSettled(() => {
		ref?.focus();
		ref?.select();
	});

	return (
		<Polymorphic<TagsInputItemInputRenderProps>
			as="input"
			ref={[(el: HTMLInputElement) => (ref = el), untrack(() => props.ref)]}
			value={draft()}
			type="text"
			aria-label={
				props["aria-label"] ??
				context.translations().editTagInputLabel(itemContext.value())
			}
			onInput={onInput}
			onKeyDown={onKeyDown}
			onBlur={onBlur}
			{...others}
		/>
	);
}
