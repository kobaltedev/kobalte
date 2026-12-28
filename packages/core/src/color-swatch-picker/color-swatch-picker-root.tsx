import { composeEventHandlers, type ValidationState } from "@kobalte/utils";
import { createControllableSignal } from "@solid-primitives/controlled-signal";
import type { Color } from "@solid-primitives/utils/colors";
import { isDev, type JSX, type ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";
import { createColorPickerBinding } from "../color-picker/create-color-picker-binding.ts";
import { colorKey } from "../color-picker/utils.ts";
import {
	createFormControl,
	FormControlContext,
	type FormControlDataSet,
} from "../form-control/index.ts";
import { useLocale } from "../i18n/i18n-provider.tsx";
import { createListState } from "../list/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import type { CollectionItemWithRef } from "../primitives/create-collection/index.ts";
import { createDomCollection } from "../primitives/create-dom-collection/index.ts";
import { createSelectableCollection } from "../selection/index.ts";
import {
	ColorSwatchPickerContext,
	type ColorSwatchPickerContextValue,
} from "./color-swatch-picker-context.tsx";
import {
	type ColorSwatchPickerLayout,
	GridKeyboardDelegate,
} from "./grid-keyboard-delegate.ts";

/** A swatch picker item, as registered in the DOM collection. */
export interface ColorSwatchPickerCollectionItem extends CollectionItemWithRef {
	color: Color;
}

export interface ColorSwatchPickerRootOptions {
	/** The controlled selected color. */
	value?: Color;

	/** The selected color when initially rendered. */
	defaultValue?: Color;

	/** Event handler called when the selected color changes. */
	onChange?: (value: Color) => void;

	/**
	 * How the swatches are laid out. `grid` navigates in two dimensions,
	 * `stack` is a single vertical list.
	 * @default "grid"
	 */
	layout?: ColorSwatchPickerLayout;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;

	/** Whether the swatch picker should display its "valid" or "invalid" visual styling. */
	validationState?: ValidationState;

	/** Whether the swatch picker is disabled. */
	disabled?: boolean;

	/** Whether the swatch picker is read only: swatches can be focused but not selected. */
	readOnly?: boolean;
}

export interface ColorSwatchPickerRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocusIn: JSX.EventHandlerUnion<T, FocusEvent>;
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface ColorSwatchPickerRootRenderProps
	extends ColorSwatchPickerRootCommonProps,
		FormControlDataSet {
	role: "listbox";
	tabindex: number | undefined;
	"aria-orientation": "vertical" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-readonly": "true" | undefined;
	"data-layout": ColorSwatchPickerLayout;
}

export type ColorSwatchPickerRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorSwatchPickerRootOptions &
	Partial<ColorSwatchPickerRootCommonProps<ElementOf<T>>>;

/**
 * A single-choice list of color swatches. Inside a `ColorPicker`, with no
 * `value` of its own, it selects the picker's color.
 */
export function ColorSwatchPickerRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorSwatchPickerRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultId = `colorswatchpicker-${createUniqueId()}`;

	const mergedProps = merge(
		{ id: defaultId },
		props as ColorSwatchPickerRootProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"value",
		"defaultValue",
		"onChange",
		"layout",
		"id",
		"validationState",
		"disabled",
		"readOnly",
		"onKeyDown",
		"onMouseDown",
		"onFocusIn",
		"onFocusOut",
	);

	const id = () => mergedProps.id ?? defaultId;
	const layout = () => mergedProps.layout ?? "grid";

	const { formControlContext } = createFormControl(
		merge(mergedProps, {
			get id() {
				return id();
			},
		}),
	);

	const isDisabled = () => formControlContext.isDisabled() ?? false;
	const isReadOnly = () => formControlContext.isReadOnly() ?? false;

	const binding = createColorPickerBinding({
		value: () => mergedProps.value,
		defaultValue: () => mergedProps.defaultValue,
		onChange: (value) => mergedProps.onChange?.(value),
	});

	const [value, setValue] = createControllableSignal<Color>({
		value: binding.value,
		defaultValue: () => mergedProps.defaultValue,
		onChange: (value) => {
			if (binding.bound()) {
				const picker = binding.picker!;
				// Keep the picker's color space, as the eye dropper and the
				// bound ColorField do: bound children may read space-specific
				// channels (a hue slider with no colorSpace). Alpha is the swatch's.
				picker.setAndCommit(
					value.toFormat(untrack(picker.value).getColorSpace()),
				);
				if (picker.closeOnSelect()) {
					picker.close();
				}
			}
			mergedProps.onChange?.(value);
		},
	});

	const [items, setItems] = createSignal<ColorSwatchPickerCollectionItem[]>([]);

	const { DomCollectionProvider } = createDomCollection({
		items,
		onItemsChange: setItems,
	});

	if (isDev) {
		createEffect(
			() => {
				const seen = new Set<string>();
				const duplicates = new Set<string>();
				for (const item of items()) {
					if (seen.has(item.key)) {
						duplicates.add(item.key);
					}
					seen.add(item.key);
				}
				return [...duplicates];
			},
			(duplicates) => {
				if (duplicates.length > 0) {
					console.warn(
						`[kobalte]: \`ColorSwatchPicker\` items must be unique colors. Found duplicates: ${duplicates.join(", ")}.`,
					);
				}
			},
		);
	}

	// The value's key, so items in any color space match it.
	const valueKey = createMemo(() => {
		const current = value();

		return current == null ? undefined : colorKey(current);
	});

	// The first item whose color equals the value, in any color space.
	const selectedKey = createMemo(() => {
		const key = valueKey();

		return key != null && items().some((item) => item.key === key)
			? key
			: undefined;
	});

	const listState = createListState({
		selectedKeys: () => {
			const key = selectedKey();
			return key != null ? [key] : [];
		},
		onSelectionChange: (keys) => {
			if (untrack(isReadOnly) || untrack(isDisabled)) {
				return;
			}

			const key = keys.values().next().value;
			const item = untrack(items).find((item) => item.key === key);

			if (item) {
				setValue(item.color);
			}
		},
		disallowEmptySelection: true,
		selectionMode: "single",
		selectionBehavior: "toggle",
		dataSource: items,
	});

	const { direction } = useLocale();

	const delegate = new GridKeyboardDelegate(
		() => listState.collection(),
		direction,
		layout,
	);

	const selectableList = createSelectableCollection(
		{
			selectionManager: () => listState.selectionManager(),
			keyboardDelegate: () => delegate,
			disallowEmptySelection: true,
			disallowTypeAhead: true,
			selectOnFocus: false,
			orientation: "vertical",
		},
		ref,
	);

	const context: ColorSwatchPickerContextValue = {
		listState: () => listState,
		layout,
		isDisabled,
		isReadOnly,
		generateId: (part) => `${untrack(id)}-${part}`,
		colorKey,
		valueKey,
	};

	return (
		<DomCollectionProvider>
			<FormControlContext value={formControlContext}>
				<ColorSwatchPickerContext value={context}>
					<Polymorphic<ColorSwatchPickerRootRenderProps>
						as="div"
						ref={[setRef, untrack(() => mergedProps.ref)]}
						role="listbox"
						id={id()}
						tabindex={isDisabled() ? undefined : selectableList.tabIndex()}
						aria-orientation={layout() === "stack" ? "vertical" : undefined}
						aria-disabled={isDisabled() ? "true" : undefined}
						aria-readonly={isReadOnly() ? "true" : undefined}
						data-layout={layout()}
						onKeyDown={composeEventHandlers([
							mergedProps.onKeyDown,
							(e) => {
								// The selection can't be emptied, so Escape has nothing to
								// clear. Leave it unhandled, or the collection's
								// preventDefault stops an enclosing popover or dialog from
								// closing.
								if (e.key !== "Escape") {
									selectableList.onKeyDown(e);
								}
							},
						])}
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
						{...formControlContext.dataset()}
						{...others}
					/>
				</ColorSwatchPickerContext>
			</FormControlContext>
		</DomCollectionProvider>
	);
}
