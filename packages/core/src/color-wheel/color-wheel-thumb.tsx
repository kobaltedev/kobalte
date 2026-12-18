import { callHandler } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createMemo, merge, omit, untrack } from "solid-js";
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
import { useColorWheelContext } from "./color-wheel-context.tsx";

export interface ColorWheelThumbOptions {}

export interface ColorWheelThumbCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	style: JSX.CSSProperties | string;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	"aria-label": string | undefined;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
}

export interface ColorWheelThumbRenderProps extends ColorWheelThumbCommonProps {
	role: "slider";
	tabindex: 0 | undefined;
	"aria-valuetext": string;
	"aria-valuemin": number;
	"aria-valuenow": number | undefined;
	"aria-valuemax": number;
	"aria-readonly": "true" | undefined;
	"aria-disabled": "true" | undefined;
	"aria-invalid": "true" | undefined;
}

export type ColorWheelThumbProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorWheelThumbOptions & Partial<ColorWheelThumbCommonProps<ElementOf<T>>>;

export function ColorWheelThumb<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, ColorWheelThumbProps<T>>,
) {
	const context = useColorWheelContext();
	const formControlContext = useFormControlContext();

	const mergedProps = merge(
		{
			id: context.generateId("thumb"),
		},
		props as ColorWheelThumbProps,
	);

	const formControlFieldProps = omit(
		mergedProps,
		"style",
		"onKeyDown",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
	);
	const others = omit(
		mergedProps,
		"style",
		"onKeyDown",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
		...FORM_CONTROL_FIELD_PROP_NAMES,
	);

	const { fieldProps } = createFormControlField(formControlFieldProps);

	const onKeyDown: JSX.EventHandlerUnion<any, KeyboardEvent> = (e) => {
		callHandler(e, mergedProps.onKeyDown);
		context.onStepKeyDown(e);
	};

	let sRect: DOMRect | undefined;
	const getValueFromPointer = (pointerPosition: { x: number; y: number }) => {
		const rect = sRect || context.trackRef()!.getBoundingClientRect();
		sRect = rect;
		return [
			pointerPosition.x - rect.left - rect.width / 2,
			pointerPosition.y - rect.top - rect.height / 2,
		];
	};

	let startPosition = { x: 0, y: 0 };

	const onPointerDown: JSX.EventHandlerUnion<HTMLElement, PointerEvent> = (
		e,
	) => {
		callHandler(e, mergedProps.onPointerDown);

		const target = e.currentTarget as HTMLElement;

		e.preventDefault();
		e.stopPropagation();
		target.setPointerCapture(e.pointerId);
		target.focus();

		const value = getValueFromPointer({ x: e.clientX, y: e.clientY });
		startPosition = { x: e.clientX, y: e.clientY };
		context.onDragStart?.(value);
	};

	const onPointerMove: JSX.EventHandlerUnion<any, PointerEvent> = (e) => {
		e.stopPropagation();
		callHandler(e, mergedProps.onPointerMove);

		const target = e.currentTarget as HTMLElement;

		if (target.hasPointerCapture(e.pointerId)) {
			const delta = {
				deltaX: e.clientX - startPosition.x,
				deltaY: e.clientY - startPosition.y,
			};

			context.onDrag?.(delta);
			startPosition = { x: e.clientX, y: e.clientY };
		}
	};

	const onPointerUp: JSX.EventHandlerUnion<any, PointerEvent> = (e) => {
		e.stopPropagation();
		callHandler(e, mergedProps.onPointerUp);

		const target = e.currentTarget as HTMLElement;

		if (target.hasPointerCapture(e.pointerId)) {
			target.releasePointerCapture(e.pointerId);
			sRect = undefined;
			context.onDragEnd?.();
		}
	};

	const thumbPosition = createMemo(() => context.state.getThumbPosition());

	return (
		<Polymorphic<ColorWheelThumbRenderProps>
			as="span"
			ref={[context.setThumbRef, untrack(() => props.ref)]}
			role="slider"
			id={fieldProps.id()}
			tabindex={context.state.isDisabled() ? undefined : 0}
			style={combineStyle(
				{
					position: "absolute",
					left: `${context.outerRadius()! + thumbPosition().x}px`,
					top: `${context.outerRadius()! + thumbPosition().y}px`,
					transform: "translate(-50%, -50%)",
					"forced-color-adjust": "none",
					"touch-action": "none",
					opacity: context.outerRadius() ? 1 : 0,
					transition: "opacity .1s linear",
					"--kb-color-current": context.state.value().toString(),
				},
				mergedProps.style,
			)}
			aria-valuetext={context.getThumbValueLabel()}
			aria-valuemin={context.state.minValue()}
			aria-valuenow={context.state.hue()}
			aria-valuemax={context.state.maxValue()}
			aria-readonly={formControlContext.isReadOnly() ? "true" : undefined}
			aria-disabled={formControlContext.isDisabled() ? "true" : undefined}
			aria-invalid={
				formControlContext.validationState() === "invalid" ? "true" : undefined
			}
			aria-label={fieldProps.ariaLabel()}
			aria-labelledby={fieldProps.ariaLabelledBy()}
			aria-describedby={fieldProps.ariaDescribedBy()}
			onKeyDown={onKeyDown}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			{...formControlContext.dataset()}
			{...others}
		/>
	);
}
