import { callHandler } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import {
	type Color,
	type ColorChannel,
	getColorChannels,
	parseColor,
} from "@solid-primitives/utils/colors";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createMemo, omit, untrack } from "solid-js";
import {
	type FormControlDataSet,
	useFormControlContext,
} from "../form-control/index.ts";
import { useLocale } from "../i18n/i18n-provider.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { linearScale } from "../slider/utils.ts";
import { useColorAreaContext } from "./color-area-context.tsx";

export interface ColorAreaBackgroundOptions {}

export interface ColorAreaBackgroundCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	style?: JSX.CSSProperties | string;
	onPointerDown: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerMove: JSX.EventHandlerUnion<T, PointerEvent>;
	onPointerUp: JSX.EventHandlerUnion<T, PointerEvent>;
}

export interface ColorAreaBackgroundRenderProps
	extends ColorAreaBackgroundCommonProps,
		FormControlDataSet {}

export type ColorAreaBackgroundProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ColorAreaBackgroundOptions &
	Partial<ColorAreaBackgroundCommonProps<ElementOf<T>>>;

export function ColorAreaBackground<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ColorAreaBackgroundProps<T>>,
) {
	const context = useColorAreaContext();
	const formControlContext = useFormControlContext();

	const others = omit(
		props,
		"style",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
	);

	const { direction } = useLocale();

	let sRect: DOMRect | undefined;

	const getValueFromPointer = (pointerPosition: { x: number; y: number }) => {
		const rect = sRect || context.backgroundRef()!.getBoundingClientRect();

		const xInput: [number, number] = [0, rect.width];

		const xOutput: [number, number] =
			direction() === "ltr"
				? [context.state.xMinValue(), context.state.xMaxValue()]
				: [context.state.xMaxValue(), context.state.xMinValue()];

		const yInput: [number, number] = [0, rect.height];

		const yOutput: [number, number] = [
			context.state.yMinValue(),
			context.state.yMaxValue(),
		];

		const xValue = linearScale(xInput, xOutput);
		const yValue = linearScale(yInput, yOutput);

		sRect = rect;

		return [
			xValue(pointerPosition.x - rect.left),
			yValue(pointerPosition.y - rect.top),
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
			sRect = undefined;
			context.onDragEnd?.();
		}
	};

	const colorSpace = createMemo(() => context.state.value().getColorSpace());
	const zValue = createMemo(() =>
		context.state.value().getChannelValue(context.state.channels().zChannel),
	);

	const backgroundStyles = createMemo(() => {
		const end = direction() === "ltr" ? "right" : "left";
		const { xChannel, yChannel, zChannel } = context.state.channels();
		const z = zValue();
		const space = colorSpace();
		switch (space) {
			case "rgb": {
				const rgb = parseColor("rgb(0, 0, 0)");
				return {
					background: [
						`linear-gradient(to ${end}, ${rgb.withChannelValue(xChannel, 0)}, ${rgb.withChannelValue(xChannel, 255)})`,
						`linear-gradient(to top, ${rgb.withChannelValue(yChannel, 0)}, ${rgb.withChannelValue(yChannel, 255)})`,
						rgb.withChannelValue(zChannel, z),
					].join(","),
					"background-blend-mode": "screen",
				};
			}
			case "hsl": {
				const value = parseColor("hsl(0, 100%, 50%)").withChannelValue(
					zChannel,
					z,
				);
				const bg = getColorChannels("hsl")
					.filter((c: ColorChannel) => c !== zChannel)
					.map(
						(c: ColorChannel) =>
							`linear-gradient(to ${c === xChannel ? end : "top"}, ${hslChannels[c as Exclude<ColorChannel, "brightness" | "red" | "green" | "blue" | "alpha">](value)})`,
					)
					.reverse();
				if (zChannel === "hue") {
					bg.push(value.toString("css"));
				}

				return {
					background: bg.join(", "),
				};
			}

			case "hsb": {
				const value = parseColor("hsb(0, 100%, 100%)").withChannelValue(
					zChannel,
					z,
				);
				const bg = getColorChannels("hsb")
					.filter((c: ColorChannel) => c !== zChannel)
					.map(
						(c: ColorChannel) =>
							`linear-gradient(to ${c === xChannel ? end : "top"}, ${hsbChannels[c as Exclude<ColorChannel, "lightness" | "red" | "green" | "blue" | "alpha">](value)})`,
					)
					.reverse();
				if (zChannel === "hue") {
					bg.push(value.toString("css"));
				}

				return {
					background: bg.join(", "),
				};
			}
		}
	});

	return (
		<Polymorphic<ColorAreaBackgroundRenderProps>
			as="div"
			ref={[context.setBackgroundRef, untrack(() => props.ref)]}
			style={combineStyle(
				{
					"touch-action": "none",
					"forced-color-adjust": "none",
					...backgroundStyles(),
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

const hue = (color: Color) =>
	[0, 60, 120, 180, 240, 300, 360]
		.map((hue) => color.withChannelValue("hue", hue).toString("css"))
		.join(", ");
const saturation = (color: Color) =>
	`${color.withChannelValue("saturation", 0)}, transparent`;

const hslChannels = {
	hue,
	saturation,
	lightness: () => "black, transparent, white",
};

const hsbChannels = {
	hue,
	saturation,
	brightness: () => "black, transparent",
};
