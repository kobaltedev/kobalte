import {
	callHandler,
	composeEventHandlers,
	type Orientation,
} from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";
import { useLocale } from "../i18n/i18n-provider.tsx";
import { createListState } from "../list/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import type { CollectionItemWithRef } from "../primitives/create-collection/index.ts";
import { createDomCollection } from "../primitives/create-dom-collection/index.ts";
import {
	createSelectableCollection,
	type SelectionMode,
} from "../selection/index.ts";
import { TabsKeyboardDelegate } from "../tabs/tabs-keyboard-delegate.ts";
import {
	ToggleGroupContext,
	type ToggleGroupContextValue,
} from "./toggle-group-context.tsx";

export interface ToggleGroupBaseOptions {
	/** The controlled value of the toggle group. */
	value?: string[];

	/**
	 * The value of the select when initially rendered.
	 * Useful when you do not need to control the value.
	 */
	defaultValue?: string[];

	/** Event handler called when the value changes. */
	onChange?: (value: string[]) => void;

	/** The type of selection that is allowed in the toggle group. */
	selectionMode?: Exclude<SelectionMode, "none">;

	/** Whether the toggle group is disabled. */
	disabled?: boolean;

	/** The axis the toggle group items should align with. */
	orientation?: Orientation;
}

export interface ToggleGroupBaseCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocusIn: JSX.EventHandlerUnion<T, FocusEvent>;
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface ToggleGroupBaseRenderProps extends ToggleGroupBaseCommonProps {
	role: "group";
	tabindex: number | undefined;
	"data-orientation": Orientation | undefined;
}

export type ToggleGroupBaseProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ToggleGroupBaseOptions & Partial<ToggleGroupBaseCommonProps<ElementOf<T>>>;

export function ToggleGroupBase<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ToggleGroupBaseProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultId = `group-${createUniqueId()}`;

	const mergedProps = merge(
		{
			id: defaultId,
			selectionMode: "single",
			orientation: "horizontal",
		} as const,
		props as ToggleGroupBaseProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"value",
		"defaultValue",
		"disabled",
		"id",
		"orientation",
		"selectionMode",
		"onChange",
		"onKeyDown",
		"onMouseDown",
		"onFocusIn",
		"onFocusOut",
	);

	// `merge` treats an explicit `undefined` as a value, so fall back to the defaults when reading.
	const id = () => mergedProps.id ?? defaultId;
	const orientation = () => mergedProps.orientation ?? "horizontal";
	const selectionMode = () => mergedProps.selectionMode ?? "single";

	const [items, setItems] = createSignal<CollectionItemWithRef[]>([]);

	const { DomCollectionProvider } = createDomCollection({
		items,
		onItemsChange: setItems,
	});

	const listState = createListState({
		selectedKeys: () => mergedProps.value,
		defaultSelectedKeys: () => mergedProps.defaultValue,
		onSelectionChange: (key) => mergedProps.onChange?.(Array.from(key)),
		disallowEmptySelection: false,
		selectionMode,
		dataSource: items,
	});

	const { direction } = useLocale();

	const delegate = new TabsKeyboardDelegate(
		() => context.listState().collection(),
		direction,
		orientation,
	);

	const selectableList = createSelectableCollection(
		{
			selectionManager: () => listState.selectionManager(),
			keyboardDelegate: () => delegate,
			disallowEmptySelection: () =>
				listState.selectionManager().disallowEmptySelection(),
			disallowTypeAhead: true,
		},
		ref,
	);

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		// `createSelectableCollection` prevents `Escape` and clears the selection,
		// but a toggle group should leave the key to its parent layer (e.g. a `Dialog`).
		if (e.key !== "Escape") {
			callHandler(e, selectableList.onKeyDown);
		}
	};

	const context: ToggleGroupContextValue = {
		listState: () => listState,
		isDisabled: () => mergedProps.disabled ?? false,
		isMultiple: () => selectionMode() === "multiple",
		generateId: (suffix: string) => `${untrack(id)}-${suffix}`,
		orientation,
	};

	return (
		<DomCollectionProvider>
			<ToggleGroupContext value={context}>
				<Polymorphic<ToggleGroupBaseRenderProps>
					as="div"
					role="group"
					ref={[setRef, untrack(() => mergedProps.ref)]}
					tabindex={
						!mergedProps.disabled ? selectableList.tabIndex() : undefined
					}
					data-orientation={orientation()}
					onKeyDown={composeEventHandlers([mergedProps.onKeyDown, onKeyDown])}
					onMouseDown={composeEventHandlers([
						mergedProps.onMouseDown,
						selectableList.onMouseDown,
					])}
					onFocusIn={composeEventHandlers([
						mergedProps.onFocusIn,
						selectableList.onFocusIn,
					])}
					onFocusOut={composeEventHandlers([
						mergedProps.onFocusOut,
						selectableList.onFocusOut,
					])}
					id={id()}
					{...others}
				/>
			</ToggleGroupContext>
		</DomCollectionProvider>
	);
}
