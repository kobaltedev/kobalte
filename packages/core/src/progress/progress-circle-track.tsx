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

export interface ProgressCircleTrackOptions {}

export interface ProgressCircleTrackCommonProps<
	_T extends Element = SVGCircleElement,
> {}

export interface ProgressCircleTrackRenderProps
	extends ProgressCircleTrackCommonProps,
		ProgressDataSet {
	cx: number;
	cy: number;
	r: number;
	fill: "none";
	"stroke-width": number;
}

export type ProgressCircleTrackProps<
	T extends ValidComponent | Element = SVGCircleElement,
> = ProgressCircleTrackOptions &
	Partial<ProgressCircleTrackCommonProps<ElementOf<T>>>;

/**
 * The `circle` that visually represents the full track of a circular progress.
 * Must be rendered inside `Progress.Circle`.
 */
export function ProgressCircleTrack<T extends ValidComponent = "circle">(
	props: PolymorphicProps<T, ProgressCircleTrackProps<T>>,
) {
	const context = useProgressContext();
	const circleContext = useProgressCircleContext();

	return (
		<Polymorphic<ProgressCircleTrackRenderProps>
			as="circle"
			cx={circleContext.center()}
			cy={circleContext.center()}
			r={circleContext.radius()}
			fill="none"
			stroke-width={circleContext.thickness()}
			{...context.dataset()}
			{...(props as ProgressCircleTrackProps)}
		/>
	);
}
