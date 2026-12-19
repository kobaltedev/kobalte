/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/main/packages/%40react-aria/toolbar/src/useToolbar.ts
 */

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

import { getElementDirection } from "../i18n/get-element-direction.ts";
import { useLocale } from "../i18n/index.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createRovingCollection } from "../primitives/create-roving-collection/index.ts";
import { createSelectableCollection } from "../selection/index.ts";
import {
	ToolbarContext,
	type ToolbarContextValue,
} from "./toolbar-context.tsx";
import { ToolbarKeyboardDelegate } from "./toolbar-keyboard-delegate.ts";

export interface ToolbarRootOptions {
	/** The axis the toolbar items are laid out on, and navigated with the arrow keys. */
	orientation?: Orientation;

	/** Whether keyboard navigation wraps around from the last item to the first (and vice versa). */
	loop?: boolean;

	/**
	 * Whether every item in the toolbar is disabled.
	 * Disabled items stay focusable (with `aria-disabled`) but can't be activated.
	 */
	disabled?: boolean;
}

export interface ToolbarRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onMouseDown: JSX.EventHandlerUnion<T, MouseEvent>;
	onFocusIn: JSX.EventHandlerUnion<T, FocusEvent>;
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
}

export interface ToolbarRootRenderProps extends ToolbarRootCommonProps {
	role: "toolbar";
	tabindex: number | undefined;
	"aria-orientation": Orientation;
	"data-orientation": Orientation;
	"data-disabled": "" | undefined;
}

export type ToolbarRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ToolbarRootOptions & Partial<ToolbarRootCommonProps<ElementOf<T>>>;

/**
 * A container for a set of controls (buttons, links, ...) that is a single
 * tab stop, with arrow keys moving focus between its items.
 * This component is based on the [WAI-ARIA Toolbar Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/)
 */
export function ToolbarRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ToolbarRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const defaultId = `toolbar-${createUniqueId()}`;

	const mergedProps = merge(
		{
			id: defaultId,
		},
		props as ToolbarRootProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"orientation",
		"loop",
		"disabled",
		"onKeyDown",
		"onMouseDown",
		"onFocusIn",
		"onFocusOut",
	);

	// `merge` treats an explicit `undefined` as an override, so default with `??`.
	const orientation = () => mergedProps.orientation ?? "horizontal";
	const isDisabled = () => mergedProps.disabled ?? false;

	const { DomCollectionProvider, listState } = createRovingCollection();

	const { direction: localeDirection } = useLocale();

	// Arrow keys follow the visual layout, so a `dir` attribute on the toolbar
	// or an ancestor wins over the locale's direction.
	const direction = () => getElementDirection(ref(), localeDirection());

	const delegate = new ToolbarKeyboardDelegate(
		() => listState().collection(),
		direction,
		orientation,
		() => mergedProps.loop ?? true,
	);

	const selectableList = createSelectableCollection(
		{
			selectionManager: () => listState().selectionManager(),
			keyboardDelegate: () => delegate,
			disallowEmptySelection: true,
			disallowTypeAhead: true,
		},
		ref,
	);

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		// Nothing is ever selected in a toolbar, so let `Escape` bubble untouched
		// (e.g. to close a surrounding dialog or popover).
		if (e.key === "Escape") {
			return;
		}

		callHandler(e, selectableList.onKeyDown);
	};

	const context: ToolbarContextValue = {
		listState,
		isDisabled,
		orientation,
		generateId: (part: string) => `${others.id}-${part}`,
	};

	return (
		<DomCollectionProvider>
			<ToolbarContext value={context}>
				<Polymorphic<ToolbarRootRenderProps>
					as="div"
					{...(others as { id: string })}
					role="toolbar"
					ref={[setRef, untrack(() => mergedProps.ref)]}
					tabindex={selectableList.tabIndex()}
					aria-orientation={orientation()}
					data-orientation={orientation()}
					data-disabled={isDisabled() ? "" : undefined}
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
				/>
			</ToolbarContext>
		</DomCollectionProvider>
	);
}
