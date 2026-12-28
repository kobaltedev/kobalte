import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	flush,
	merge,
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
import {
	useCommandContext,
	useOptionalCommandGroupContext,
} from "./command-context.tsx";

export interface CommandItemOptions {
	/**
	 * A unique value for the item, used for filtering and as the highlighted value.
	 * Falls back to the item's trimmed text content. Provide it when the text is
	 * not stable or not unique.
	 */
	value?: string;

	/** Extra words the item can be found by when filtering. */
	keywords?: string[];

	/** Whether the item is disabled. */
	disabled?: boolean;

	/** Whether the item is always rendered, regardless of filtering. */
	forceMount?: boolean;

	/** Event handler called when the item is selected, by click or the Enter key. */
	onSelect?: (value: string) => void;
}

export interface CommandItemCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface CommandItemRenderProps extends CommandItemCommonProps {
	role: "option";
	"aria-selected": "true" | "false";
	"aria-disabled": "true" | undefined;
	"data-value": string | undefined;
	"data-highlighted": "" | undefined;
	"data-disabled": "" | undefined;
	"data-kb-command-item": "";
}

export type CommandItemProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = CommandItemOptions & Partial<CommandItemCommonProps<ElementOf<T>>>;

/**
 * A command menu item. Highlighted on pointer move or keyboard navigation,
 * and selected on click or Enter. Hidden when it does not match the search.
 */
export function CommandItem<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, CommandItemProps<T>>,
) {
	const context = useCommandContext();
	const groupContext = useOptionalCommandGroupContext();

	const defaultId = context.generateId(`item-${createUniqueId()}`);

	const mergedProps = merge({ id: defaultId }, props as CommandItemProps);

	const others = omit(
		mergedProps,
		"id",
		"ref",
		"value",
		"keywords",
		"disabled",
		"forceMount",
		"onSelect",
		"onClick",
		"onPointerMove",
		"onMouseDown",
	);

	const id = () => mergedProps.id ?? defaultId;

	const [ref, setRef] = createSignal<HTMLElement>();
	const [textValue, setTextValue] = createSignal<string>();

	// Without an explicit `value`, use the rendered text: read it once the
	// element exists and again whenever it changes.
	createEffect(
		() => (mergedProps.value === undefined ? ref() : undefined),
		(el) => {
			if (!el) {
				return;
			}

			const read = () => setTextValue(el.textContent?.trim() ?? "");

			read();

			if (typeof MutationObserver === "undefined") {
				return;
			}

			const observer = new MutationObserver(() => flush(read));

			observer.observe(el, {
				characterData: true,
				childList: true,
				subtree: true,
			});

			return () => observer.disconnect();
		},
	);

	const itemValue = () => mergedProps.value?.trim() ?? textValue();

	const keywords = () =>
		(mergedProps.keywords ?? []).map((keyword) => keyword.trim());

	const forceMount = () =>
		mergedProps.forceMount ?? groupContext?.forceMount() ?? false;

	const score = createMemo(() => {
		const value = itemValue();

		// Unknown value (text not read yet, or rendered on the server): keep it visible.
		return value === undefined ? 1 : context.score(value, keywords());
	});

	const isVisible = () => forceMount() || score() > 0;

	const isDisabled = () => mergedProps.disabled ?? false;

	// A disabled item is never highlighted, even when the value points at it.
	const isSelected = () => {
		const value = itemValue();
		return (
			!isDisabled() &&
			value !== undefined &&
			value !== "" &&
			context.value() === value
		);
	};

	createEffect(
		() => ({
			id: id(),
			value: itemValue(),
			keywords: keywords(),
			groupId: groupContext?.id(),
			forceMount: forceMount(),
			disabled: isDisabled(),
		}),
		(entry) => {
			context.upsertItem(entry);
		},
	);

	// Unregister only when the item goes away (or its id changes), so updates
	// keep the item's registration order, which is its source order.
	createEffect(id, (id) => () => context.removeItem(id));

	const select = () => {
		if (isDisabled()) {
			return;
		}

		const value = itemValue() ?? "";

		context.setValue(value);
		mergedProps.onSelect?.(value);
	};

	createEffect(id, (id) => context.registerSelectHandler(id, select));

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, mergedProps.onClick);
		select();
	};

	const onPointerMove: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerMove);

		if (isDisabled() || context.disablePointerSelection()) {
			return;
		}

		const value = itemValue();

		if (value !== undefined && context.value() !== value) {
			context.setValue(value);
		}
	};

	const onMouseDown: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, mergedProps.onMouseDown);

		// Keep focus in the input when clicking an item.
		e.preventDefault();
	};

	return (
		<Show when={isVisible()}>
			<Polymorphic<CommandItemRenderProps>
				as="div"
				ref={
					[
						(el: HTMLElement) => setRef(() => el),
						untrack(() => mergedProps.ref),
					] as any
				}
				id={id()}
				role="option"
				aria-selected={isSelected() ? "true" : "false"}
				aria-disabled={isDisabled() ? "true" : undefined}
				data-value={itemValue()}
				data-highlighted={isSelected() ? "" : undefined}
				data-disabled={isDisabled() ? "" : undefined}
				data-kb-command-item=""
				onClick={onClick}
				onPointerMove={onPointerMove}
				onMouseDown={onMouseDown}
				{...others}
			/>
		</Show>
	);
}
