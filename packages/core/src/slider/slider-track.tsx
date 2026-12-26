import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createSignal, omit, untrack } from "solid-js";

import { useFormControlContext } from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { type SliderDataSet, useSliderContext } from "./slider-context.tsx";
import { getClosestValueIndex, linearScale } from "./utils.ts";

export interface SliderTrackOptions {}

export interface SliderTrackCommonProps<T extends HTMLElement = HTMLElement> {
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerCancel: JSX.EventHandlerUnion<T, PointerEvent>;
	onLostPointerCapture: JSX.EventHandlerUnion<T, PointerEvent>;
}

export interface SliderTrackRenderProps
	extends SliderTrackCommonProps,
		SliderDataSet {}

export type SliderTrackProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = SliderTrackOptions & Partial<SliderTrackCommonProps<ElementOf<T>>>;

/**
 * The component that visually represents the slider track.
 * Act as a container for `Slider.Fill`.
 */
export function SliderTrack<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, SliderTrackProps<T>>,
) {
	const context = useSliderContext();
	const formControlContext = useFormControlContext();

	const others = omit(
		props as SliderTrackProps,
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
		"onPointerCancel",
		"onLostPointerCapture",
	);

	const [sRect, setRect] = createSignal<DOMRect>();

	function getValueFromPointer(pointerPosition: number) {
		const rect = sRect() || context.trackRef()!.getBoundingClientRect();

		const input: [number, number] = [
			0,
			context.state.orientation() === "vertical" ? rect.height : rect.width,
		];

		let output: [number, number] = context.isSlidingFromLeft()
			? [context.minValue()!, context.maxValue()!]
			: [context.maxValue!(), context.minValue()!];

		if (context.state.orientation() === "vertical") {
			output = context.isSlidingFromBottom()
				? [context.maxValue!(), context.minValue()!]
				: [context.minValue()!, context.maxValue()!];
		}

		const value = linearScale(input, output);

		setRect(rect);

		return value(
			pointerPosition -
				(context.state.orientation() === "vertical" ? rect.top : rect.left),
		);
	}

	let startPosition = 0;

	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(
			e,
			props.onPointerDown as
				| JSX.EventHandlerUnion<HTMLElement, PointerEvent>
				| undefined,
		);

		if (formControlContext.isReadOnly()) return;

		const target = e.target as HTMLElement;
		target.setPointerCapture(e.pointerId);

		e.preventDefault();
		const value = getValueFromPointer(
			context.state.orientation() === "horizontal" ? e.clientX : e.clientY,
		);
		startPosition =
			context.state.orientation() === "horizontal" ? e.clientX : e.clientY;
		const closestIndex = getClosestValueIndex(context.state.values(), value);
		context.onSlideStart?.(closestIndex, value);
	};

	const onPointerMove: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(
			e,
			props.onPointerMove as
				| JSX.EventHandlerUnion<HTMLElement, PointerEvent>
				| undefined,
		);

		const target = e.target as HTMLElement;

		if (target.hasPointerCapture(e.pointerId)) {
			context.onSlideMove?.({
				deltaX: e.clientX - startPosition,
				deltaY: e.clientY - startPosition,
			});
			startPosition =
				context.state.orientation() === "horizontal" ? e.clientX : e.clientY;
		}
	};

	const endSlide = (target: HTMLElement, pointerId: number) => {
		if (target.hasPointerCapture(pointerId)) {
			target.releasePointerCapture(pointerId);
			setRect(undefined);
			context.onSlideEnd?.();
		}
	};

	const onPointerUp: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (e) => {
		callHandler(
			e,
			props.onPointerUp as
				| JSX.EventHandlerUnion<HTMLElement, PointerEvent>
				| undefined,
		);
		endSlide(e.target as HTMLElement, e.pointerId);
	};

	const onPointerCancel: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(
			e,
			props.onPointerCancel as
				| JSX.EventHandlerUnion<HTMLElement, PointerEvent>
				| undefined,
		);
		endSlide(e.target as HTMLElement, e.pointerId);
	};

	const onLostPointerCapture: JSX.EventHandlerUnion<
		HTMLElement,
		PointerEvent
	> = (e) => {
		callHandler(
			e,
			props.onLostPointerCapture as
				| JSX.EventHandlerUnion<HTMLElement, PointerEvent>
				| undefined,
		);
		setRect(undefined);
		context.onSlideEnd?.();
	};

	return (
		<Polymorphic<SliderTrackRenderProps>
			as="div"
			ref={[context.registerTrack, untrack(() => props.ref)]}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			onPointerCancel={onPointerCancel}
			onLostPointerCapture={onLostPointerCapture}
			{...context.dataset()}
			{...others}
		/>
	);
}
