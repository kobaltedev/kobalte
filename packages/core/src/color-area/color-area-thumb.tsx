import { callHandler } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import { COLOR_INTL_TRANSLATIONS } from "@solid-primitives/utils/colors";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createMemo, omit, untrack } from "solid-js";
import { formatColorChannelValue } from "../colors/format-channel-value.ts";
import { useFormControlContext } from "../form-control/index.ts";
import { useLocale } from "../i18n/i18n-provider.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useColorAreaContext } from "./color-area-context.tsx";

export interface ColorAreaThumbOptions {}

export interface ColorAreaThumbCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	style?: JSX.CSSProperties | string;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	"aria-label"?: string;
}

export interface ColorAreaThumbRenderProps extends ColorAreaThumbCommonProps {
	role: "presentation";
}

export type ColorAreaThumbProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorAreaThumbOptions & Partial<ColorAreaThumbCommonProps<ElementOf<T>>>;

export function ColorAreaThumb<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, ColorAreaThumbProps<T>>,
) {
	const context = useColorAreaContext();
	const formControlContext = useFormControlContext();
	const { direction } = useLocale();

	const others = omit(
		props,
		"style",
		"aria-label",
		"onKeyDown",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
	);

	const ariaLabel = () => {
		const value = context.state.value();
		const xChannel = context.state.channels().xChannel;
		const yChannel = context.state.channels().yChannel;
		const xChannelName = `${value.getChannelName(xChannel, COLOR_INTL_TRANSLATIONS)} ${formatColorChannelValue(value, xChannel)}`;
		const yChannelName = `${value.getChannelName(yChannel, COLOR_INTL_TRANSLATIONS)} ${formatColorChannelValue(value, yChannel)}`;
		const colorName = value.getColorName(COLOR_INTL_TRANSLATIONS);
		return (
			props["aria-label"] ?? [xChannelName, yChannelName, colorName].join(", ")
		);
	};

	const onKeyDown: JSX.EventHandlerUnion<any, KeyboardEvent> = (e) => {
		callHandler(e, props.onKeyDown);
		context.onStepKeyDown(e);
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

		const target = e.currentTarget as HTMLElement;

		e.preventDefault();
		e.stopPropagation();
		target.setPointerCapture(e.pointerId);
		target.focus();

		startPosition = { x: e.clientX, y: e.clientY };
		context.onDragStart?.([
			context.state.xValue(),
			context.state.yMaxValue() - context.state.yValue(),
		]);
	};

	const onPointerMove: JSX.EventHandlerUnion<any, PointerEvent> = (e) => {
		e.stopPropagation();
		callHandler(e, props.onPointerMove);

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
		callHandler(e, props.onPointerUp);

		const target = e.currentTarget as HTMLElement;

		if (target.hasPointerCapture(e.pointerId)) {
			target.releasePointerCapture(e.pointerId);
			context.onDragEnd?.();
		}
	};

	// The background gradient is mirrored in RTL.
	const thumbPosition = createMemo(() => {
		const { x, y } = context.state.getThumbPosition();
		return { x: direction() === "ltr" ? x : 1 - x, y };
	});

	return (
		<Polymorphic<ColorAreaThumbRenderProps>
			as="span"
			ref={[context.setThumbRef, untrack(() => props.ref)]}
			role="presentation"
			tabindex={context.state.isDisabled() ? undefined : 0}
			style={combineStyle(
				{
					position: "absolute",
					left: `${thumbPosition().x * 100}%`,
					top: `${thumbPosition().y * 100}%`,
					transform: "translate(-50%, -50%)",
					"forced-color-adjust": "none",
					"touch-action": "none",
					"--kb-color-current": context.state.value().toString(),
				},
				props.style,
			)}
			aria-label={ariaLabel()}
			onKeyDown={onKeyDown}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			{...formControlContext.dataset()}
			{...others}
		/>
	);
}
