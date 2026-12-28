import { callHandler } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createSignal, omit, untrack } from "solid-js";
import {
	type FormControlDataSet,
	useFormControlContext,
} from "../form-control/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useColorWheelContext } from "./color-wheel-context.tsx";

const CONIC_GRADIENT_BACKGROUND =
	"conic-gradient(from 90deg,hsl(0 100% 50%),hsl(30 100% 50%),hsl(60 100% 50%),hsl(90 100% 50%),hsl(120 100% 50%),hsl(150 100% 50%),hsl(180 100% 50%),hsl(210 100% 50%),hsl(240 100% 50%),hsl(270 100% 50%),hsl(300 100% 50%),hsl(330 100% 50%),hsl(360 100% 50%))";

export interface ColorWheelTrackOptions {}

export interface ColorWheelTrackCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	style?: JSX.CSSProperties | string;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
}

export interface ColorWheelTrackRenderProps
	extends ColorWheelTrackCommonProps,
		FormControlDataSet {}

export type ColorWheelTrackProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorWheelTrackOptions & Partial<ColorWheelTrackCommonProps<ElementOf<T>>>;

export function ColorWheelTrack<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorWheelTrackProps<T>>,
) {
	const context = useColorWheelContext();
	const formControlContext = useFormControlContext();

	const others = omit(
		props,
		"style",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
	);

	const [sRect, setRect] = createSignal<DOMRect>();

	const getValueFromPointer = (pointerPosition: { x: number; y: number }) => {
		const rect = sRect() || context.trackRef()!.getBoundingClientRect();
		setRect(rect);
		return [
			pointerPosition.x - rect.left - rect.width / 2,
			pointerPosition.y - rect.top - rect.height / 2,
		];
	};

	let startPosition = { x: 0, y: 0 };

	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(
			e,
			props.onPointerDown as
				| JSX.EventHandlerUnion<HTMLElement, PointerEvent>
				| undefined,
		);

		const target = e.target as HTMLElement;
		target.setPointerCapture(e.pointerId);

		e.preventDefault();
		const value = getValueFromPointer({ x: e.clientX, y: e.clientY });
		startPosition = { x: e.clientX, y: e.clientY };
		context.onDragStart?.(value);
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
			context.onDrag?.({
				deltaX: e.clientX - startPosition.x,
				deltaY: e.clientY - startPosition.y,
			});
			startPosition = { x: e.clientX, y: e.clientY };
		}
	};

	const onPointerUp: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (e) => {
		callHandler(
			e,
			props.onPointerUp as
				| JSX.EventHandlerUnion<HTMLElement, PointerEvent>
				| undefined,
		);

		const target = e.target as HTMLElement;

		if (target.hasPointerCapture(e.pointerId)) {
			target.releasePointerCapture(e.pointerId);
			setRect(undefined);
			context.onDragEnd?.();
		}
	};

	return (
		<Polymorphic<ColorWheelTrackRenderProps>
			as="div"
			ref={[context.setTrackRef, untrack(() => props.ref)]}
			style={combineStyle(
				{
					"touch-action": "none",
					"forced-color-adjust": "none",
					background: CONIC_GRADIENT_BACKGROUND,
					"clip-path": "circle(50%)",
					mask: `radial-gradient(#0000 ${70 - (context.thickness() / 100) * 70}%, #000 ${70.5 - (context.thickness() / 100) * 70}%)`,
				},
				props.style,
			)}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			{...formControlContext.dataset()}
			{...others}
		/>
	);
}
