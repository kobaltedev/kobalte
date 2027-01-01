/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/21a7c97dc8efa79fecca36428eec49f187294085/packages/react/slider/src/Slider.tsx
 *
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/c183944ce6a8ca1cf280a1c7b88d2ba393dd0252/packages/@react-aria/slider/src/useSliderThumb.ts
 */

import { callHandler, type Orientation } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import {
	type Accessor,
	createContext,
	createEffect,
	createSignal,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
	useContext,
} from "solid-js";
import {
	createFormControlField,
	FORM_CONTROL_FIELD_PROP_NAMES,
	useFormControlContext,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import type { CollectionItemWithRef } from "../primitives/create-collection/index.ts";
import { createDomCollectionItem } from "../primitives/create-dom-collection/index.ts";
import { type SliderDataSet, useSliderContext } from "./slider-context.tsx";

export interface SliderThumbOptions {}

export interface SliderThumbCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
	style?: JSX.CSSProperties | string;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerCancel: JSX.EventHandlerUnion<T, PointerEvent>;
	onLostPointerCapture: JSX.EventHandlerUnion<T, PointerEvent>;
	onFocus: JSX.EventHandlerUnion<T, FocusEvent>;
	onBlur: JSX.EventHandlerUnion<T, FocusEvent>;
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
}

export interface SliderThumbRenderProps
	extends SliderThumbCommonProps,
		SliderDataSet {
	role: "slider";
	tabindex: 0 | undefined;
	"aria-valuetext": string;
	"aria-valuemin": number;
	"aria-valuenow": number | undefined;
	"aria-valuemax": number;
	"aria-orientation": Orientation;
	"aria-readonly": "true" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-invalid": "true" | undefined;
}

export type SliderThumbProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = SliderThumbOptions & Partial<SliderThumbCommonProps<ElementOf<T>>>;

export function SliderThumb<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, SliderThumbProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const context = useSliderContext();
	const formControlContext = useFormControlContext();

	const mergedProps = merge(
		{
			id: context.generateId(`thumb-${createUniqueId()}`),
		},
		props as SliderThumbProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"style",
		"onKeyDown",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
		"onPointerCancel",
		"onLostPointerCapture",
		"onFocus",
		"onBlur",
		...FORM_CONTROL_FIELD_PROP_NAMES,
	);

	const { fieldProps } = createFormControlField(mergedProps);

	createDomCollectionItem<CollectionItemWithRef>({
		getItem: () => ({
			ref,
			disabled: context.state.isDisabled(),
			key: fieldProps.id()!,
			textValue: "",
			type: "item",
		}),
	});

	// Match the registered item by its `ref` accessor rather than by the
	// element: reading `ref()` here would make the element's own render effect,
	// which sets the ref, depend on its own write.
	const index = () => context.thumbs().findIndex((v) => v.ref === ref);
	const value = () =>
		context.state.getThumbValue(index()) as number | undefined;

	const position = () => {
		return context.state.getThumbPercent(index());
	};

	const transform = () => {
		/*
    let value = 50;
    const isVertical = context.state.orientation() === "vertical";

    if (isVertical) {
      value *= context.isSlidingFromBottom() ? 1 : -1;
    } else {
      value *= context.isSlidingFromLeft() ? -1 : 1;
    }

    return isVertical ? `translate(-50%, ${value}%)` : `translate(${value}%, -50%)`;
     */

		if (context.state.orientation() === "vertical") {
			return context.inverted() ? "translateY(-50%)" : "translateY(50%)";
		}

		return context.isSlidingFromLeft() ? "translateX(-50%)" : "translateX(50%)";
	};

	let startPosition = 0;

	const onKeyDown: JSX.EventHandlerUnion<any, KeyboardEvent> = (e) => {
		callHandler(e, mergedProps.onKeyDown);
		context.onStepKeyDown(e, index());
	};

	const onPointerDown: JSX.EventHandlerUnion<any, PointerEvent> = (e) => {
		callHandler(e, mergedProps.onPointerDown);

		const target = e.currentTarget as HTMLElement;

		e.preventDefault();
		e.stopPropagation();
		if (formControlContext.isReadOnly()) {
			target.focus();
			return;
		}
		target.setPointerCapture(e.pointerId);
		target.focus();

		startPosition =
			context.state.orientation() === "horizontal" ? e.clientX : e.clientY;

		if (value() !== undefined) {
			context.onSlideStart?.(index(), value()!);
		}
	};

	const onPointerMove: JSX.EventHandlerUnion<any, PointerEvent> = (e) => {
		e.stopPropagation();
		callHandler(e, mergedProps.onPointerMove);

		const target = e.currentTarget as HTMLElement;

		if (target.hasPointerCapture(e.pointerId)) {
			const delta = {
				deltaX: e.clientX - startPosition,
				deltaY: e.clientY - startPosition,
			};

			context.onSlideMove?.(delta);
			startPosition =
				context.state.orientation() === "horizontal" ? e.clientX : e.clientY;
		}
	};

	const endSlide = (target: HTMLElement, pointerId: number) => {
		if (target.hasPointerCapture(pointerId)) {
			target.releasePointerCapture(pointerId);
			context.onSlideEnd?.();
		}
	};

	const onPointerUp: JSX.EventHandlerUnion<any, PointerEvent> = (e) => {
		e.stopPropagation();
		callHandler(e, mergedProps.onPointerUp);
		endSlide(e.currentTarget as HTMLElement, e.pointerId);
	};

	const onPointerCancel: JSX.EventHandlerUnion<any, PointerEvent> = (e) => {
		e.stopPropagation();
		callHandler(e, mergedProps.onPointerCancel);
		endSlide(e.currentTarget as HTMLElement, e.pointerId);
	};

	const onLostPointerCapture: JSX.EventHandlerUnion<any, PointerEvent> = (
		e,
	) => {
		e.stopPropagation();
		callHandler(e, mergedProps.onLostPointerCapture);
		if (context.state.isThumbDragging(index())) {
			context.onSlideEnd?.();
		}
	};

	const onFocus: JSX.EventHandlerUnion<any, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onFocus);
		context.state.setFocusedThumb(index());
	};

	const onBlur: JSX.EventHandlerUnion<any, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onBlur);
		context.state.setFocusedThumb(undefined);
	};

	// The thumb's index comes from the DOM collection, which registers items in
	// an effect, so it is still -1 when this component settles. Mark the thumb
	// editable once it has a real index.
	createEffect(
		() => index(),
		(index) => {
			if (index >= 0) {
				context.state.setThumbEditable(index, true);
			}
		},
	);

	return (
		<ThumbContext value={{ index }}>
			<Polymorphic<SliderThumbRenderProps>
				as="span"
				ref={[setRef, untrack(() => mergedProps.ref)]}
				role="slider"
				id={fieldProps.id()}
				tabindex={context.state.isDisabled() ? undefined : 0}
				style={combineStyle(
					{
						display: value() === undefined ? "none" : undefined,
						position: "absolute",
						[context.startEdge()]: `calc(${position() * 100}%)`,
						transform: transform(),
						"touch-action": "none",
					},
					mergedProps.style,
				)}
				aria-valuetext={context.state.getThumbValueLabel(index())}
				aria-valuemin={context.minValue()}
				aria-valuenow={value()}
				aria-valuemax={context.maxValue()}
				aria-orientation={context.state.orientation()}
				aria-readonly={formControlContext.isReadOnly() ? "true" : undefined}
				aria-disabled={formControlContext.isDisabled() ? "true" : undefined}
				aria-invalid={
					formControlContext.validationState() === "invalid"
						? "true"
						: undefined
				}
				aria-label={fieldProps.ariaLabel()}
				aria-labelledby={fieldProps.ariaLabelledBy()}
				aria-describedby={fieldProps.ariaDescribedBy()}
				onKeyDown={onKeyDown}
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onPointerUp={onPointerUp}
				onPointerCancel={onPointerCancel}
				onLostPointerCapture={onLostPointerCapture}
				onFocus={onFocus}
				onBlur={onBlur}
				{...context.dataset()}
				{...others}
			/>
		</ThumbContext>
	);
}

const ThumbContext = createContext<{ index: Accessor<number> }>();

export function useThumbContext() {
	const context = useContext(ThumbContext);

	if (context === undefined) {
		throw new Error(
			"[kobalte]: `useThumbContext` must be used within a `Slider.Thumb` component",
		);
	}

	return context;
}
