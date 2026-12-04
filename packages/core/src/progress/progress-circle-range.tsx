import type { ValidComponent } from "@solidjs/web";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useProgressCircleContext } from "./progress-circle-context.tsx";
import {
	type ProgressDataSet,
	useProgressContext,
} from "./progress-context.tsx";

export interface ProgressCircleRangeOptions {}

export interface ProgressCircleRangeCommonProps<
	_T extends Element = SVGCircleElement,
> {}

export interface ProgressCircleRangeRenderProps
	extends ProgressCircleRangeCommonProps,
		ProgressDataSet {
	cx: number;
	cy: number;
	r: number;
	fill: "none";
	"stroke-width": number;
	"stroke-dasharray": number;
	"stroke-dashoffset": number;
	transform: string;
}

export type ProgressCircleRangeProps<
	T extends ValidComponent | Element = SVGCircleElement,
> = ProgressCircleRangeOptions &
	Partial<ProgressCircleRangeCommonProps<ElementOf<T>>>;

/**
 * The `circle` that visually represents the progress value of a circular progress.
 * Its stroke is dashed so only the completed portion is drawn, starting at 12 o'clock.
 * Must be rendered inside `Progress.Circle`.
 */
export function ProgressCircleRange<T extends ValidComponent = "circle">(
	props: PolymorphicProps<T, ProgressCircleRangeProps<T>>,
) {
	const context = useProgressContext();
	const circleContext = useProgressCircleContext();

	return (
		<Polymorphic<ProgressCircleRangeRenderProps>
			as="circle"
			cx={circleContext.center()}
			cy={circleContext.center()}
			r={circleContext.radius()}
			fill="none"
			stroke-width={circleContext.thickness()}
			stroke-dasharray={circleContext.circumference()}
			stroke-dashoffset={circleContext.offset()}
			transform={`rotate(-90 ${circleContext.center()} ${circleContext.center()})`}
			{...context.dataset()}
			{...(props as ProgressCircleRangeProps)}
		/>
	);
}
