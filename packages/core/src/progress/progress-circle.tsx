import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { omit } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	ProgressCircleContext,
	type ProgressCircleContextValue,
} from "./progress-circle-context.tsx";
import {
	type ProgressDataSet,
	useProgressContext,
} from "./progress-context.tsx";

const DEFAULT_SIZE = 48;
const DEFAULT_THICKNESS = 4;

/**
 * Portion of the circumference left visible by `Progress.CircleRange`
 * when the progress is indeterminate.
 */
const INDETERMINATE_ARC = 0.25;

export interface ProgressCircleOptions {
	/** The width and height of the circle, in pixels. Defaults to `48`. */
	size?: number;

	/** The stroke width of the track and range, in pixels. Defaults to `4`. */
	thickness?: number;
}

export interface ProgressCircleCommonProps<_T extends Element = SVGSVGElement> {
	style?: JSX.CSSProperties | string;
}

export interface ProgressCircleRenderProps
	extends ProgressCircleCommonProps,
		ProgressDataSet {
	width: number;
	height: number;
	viewBox: string;
	"aria-hidden": "true";
}

export type ProgressCircleProps<
	T extends ValidComponent | Element = SVGSVGElement,
> = ProgressCircleOptions & Partial<ProgressCircleCommonProps<ElementOf<T>>>;

/**
 * The `svg` container of a circular progress indicator.
 * Act as a container for `Progress.CircleTrack` and `Progress.CircleRange`.
 */
export function ProgressCircle<T extends ValidComponent = "svg">(
	props: PolymorphicProps<T, ProgressCircleProps<T>>,
) {
	const context = useProgressContext();

	const others = omit(
		props as ProgressCircleProps,
		"size",
		"thickness",
		"style",
	);

	const size = () => (props as ProgressCircleProps).size ?? DEFAULT_SIZE;
	const thickness = () =>
		(props as ProgressCircleProps).thickness ?? DEFAULT_THICKNESS;
	const center = () => size() / 2;
	const radius = () => Math.max(0, (size() - thickness()) / 2);
	const circumference = () => 2 * Math.PI * radius();
	const offset = () => {
		// `valuePercent` is NaN when `minValue === maxValue`, draw an empty ring.
		const percent = context.valuePercent();
		const visible = context.indeterminate()
			? INDETERMINATE_ARC
			: Number.isFinite(percent)
				? percent
				: 0;

		return circumference() * (1 - visible);
	};

	const circleContext: ProgressCircleContextValue = {
		size,
		thickness,
		center,
		radius,
		circumference,
		offset,
	};

	return (
		<ProgressCircleContext value={circleContext}>
			<Polymorphic<ProgressCircleRenderProps>
				as="svg"
				width={size()}
				height={size()}
				viewBox={`0 0 ${size()} ${size()}`}
				aria-hidden="true"
				style={combineStyle(
					{
						"--kb-progress-circle-size": `${size()}px`,
						"--kb-progress-circle-thickness": `${thickness()}px`,
						"--kb-progress-circle-radius": `${radius()}px`,
						"--kb-progress-circle-circumference": `${circumference()}px`,
						"--kb-progress-circle-offset": `${offset()}px`,
					},
					(props as ProgressCircleProps).style,
				)}
				{...context.dataset()}
				{...others}
			/>
		</ProgressCircleContext>
	);
}
