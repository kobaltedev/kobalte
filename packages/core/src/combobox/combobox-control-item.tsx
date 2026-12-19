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
import { useComboboxContext } from "./combobox-context.tsx";
import { useComboboxControlContext } from "./combobox-control-context.tsx";

export interface ComboboxControlItemOptions<Option> {
	/** The selected option this chip represents. */
	option: Option;

	/** The index of this chip within the list of selected options. */
	index: number;

	/** A string value for the chip, used for features like typeahead. */
	textValue: string;
}

export interface ComboboxControlItemCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
	onBlur: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface ComboboxControlItemRenderProps
	extends ComboboxControlItemCommonProps {
	tabindex: number | undefined;
	"aria-disabled": "true" | undefined;
	"data-highlighted": "" | undefined;
	"data-disabled": "" | undefined;
}

export type ComboboxControlItemProps<
	Option,
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ComboboxControlItemOptions<Option> &
	Partial<ComboboxControlItemCommonProps<ElementOf<T>>>;

/**
 * A removable, keyboard-navigable chip for a single selected option, rendered
 * inside `Combobox.Control`. Opt-in: only mount it if you want arrow-key
 * navigation and Backspace/Delete removal between already-selected chips —
 * `Combobox.Control`'s `remove`/`selectedOptions` render-prop state works
 * without it.
 *
 * Render these with `<For each={state.selectedOptions()} keyed={false}>` (not
 * the default keyed mode). Chips are identified by their position, and
 * roving focus/removal moves an existing chip's index rather than remounting
 * it — with the default keyed `<For>`, removing a chip briefly unregisters
 * the index of every chip after it, and focus is lost instead of landing on
 * a neighbor.
 */
export function ComboboxControlItem<Option, T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ComboboxControlItemProps<Option, T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const formControlContext = useFormControlContext();
	const context = useComboboxContext();
	const controlContext = useComboboxControlContext();
	const { direction: localeDirection } = useLocale();

	const defaultId = context.generateId(`control-item-${createUniqueId()}`);

	const mergedProps = merge(
		{ id: defaultId },
		props as ComboboxControlItemProps<Option>,
	);

	const others = omit(
		mergedProps,
		"ref",
		"option",
		"index",
		"textValue",
		"id",
		"onKeyDown",
		"onMouseDown",
		"onFocus",
		"onBlur",
	);

	const isDisabled = () => context.isDisabled();

	const key = () => String(mergedProps.index);

	const selectableItem = createRovingCollectionItem(
		{
			listState: controlContext.rovingListState,
			key,
			textValue: () => mergedProps.textValue,
			disabled: isDisabled,
		},
		ref,
	);

	// Highlighted while the element itself has focus. The roving focused key
	// is kept after focus leaves the tags (it decides which one is tabbable),
	// so it can't be used for this.
	const [isHighlighted, setIsHighlighted] = createSignal(false);

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		callHandler(e, mergedProps.onKeyDown as typeof onKeyDown);

		if (e.defaultPrevented || isDisabled()) {
			return;
		}

		const selectedCount = context.selectedOptions().length;
		const isRtl =
			getElementDirection(e.currentTarget, localeDirection()) === "rtl";
		const prevKey = isRtl ? "ArrowRight" : "ArrowLeft";
		const nextKey = isRtl ? "ArrowLeft" : "ArrowRight";

		switch (e.key) {
			case "Backspace":
			case "Delete": {
				if (
					formControlContext.isReadOnly() ||
					(context.listState().selectionManager().disallowEmptySelection() &&
						selectedCount <= 1)
				) {
					break;
				}

				e.preventDefault();

				const index = mergedProps.index;
				const remaining = selectedCount - 1;

				context.removeOptionFromSelection(mergedProps.option, remaining <= 0);

				if (remaining <= 0) {
					context.inputRef()?.focus();
				} else {
					controlContext.focusItemAt(String(Math.min(index, remaining - 1)));
				}

				break;
			}
			case prevKey:
				if (mergedProps.index > 0) {
					e.preventDefault();
					controlContext.focusItemAt(String(mergedProps.index - 1));
				}

				break;
			case nextKey:
				e.preventDefault();

				if (mergedProps.index < selectedCount - 1) {
					controlContext.focusItemAt(String(mergedProps.index + 1));
				} else {
					context.inputRef()?.focus();
				}

				break;
		}
	};

	return (
		<Polymorphic<ComboboxControlItemRenderProps>
			as="div"
			ref={[setRef, untrack(() => mergedProps.ref)]}
			id={mergedProps.id}
			tabindex={selectableItem.tabIndex()}
			aria-disabled={isDisabled() ? "true" : undefined}
			data-highlighted={isHighlighted() && !isDisabled() ? "" : undefined}
			data-disabled={isDisabled() ? "" : undefined}
			onKeyDown={onKeyDown}
			onMouseDown={composeEventHandlers([
				mergedProps.onMouseDown,
				selectableItem.onMouseDown,
			])}
			onFocus={composeEventHandlers([
				mergedProps.onFocus,
				selectableItem.onFocus,
				() => {
					if (!isDisabled()) {
						setIsHighlighted(true);
					}
				},
			])}
			onBlur={composeEventHandlers([
				mergedProps.onBlur,
				() => setIsHighlighted(false),
			])}
			{...others}
		/>
	);
}
