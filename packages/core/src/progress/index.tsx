import {
	ProgressCircle as Circle,
	type ProgressCircleCommonProps,
	type ProgressCircleOptions,
	type ProgressCircleProps,
	type ProgressCircleRenderProps,
} from "./progress-circle.tsx";
import {
	ProgressCircleRange as CircleRange,
	type ProgressCircleRangeCommonProps,
	type ProgressCircleRangeOptions,
	type ProgressCircleRangeProps,
	type ProgressCircleRangeRenderProps,
} from "./progress-circle-range.tsx";
import {
	ProgressCircleTrack as CircleTrack,
	type ProgressCircleTrackCommonProps,
	type ProgressCircleTrackOptions,
	type ProgressCircleTrackProps,
	type ProgressCircleTrackRenderProps,
} from "./progress-circle-track.tsx";
import {
	ProgressFill as Fill,
	type ProgressFillCommonProps,
	type ProgressFillOptions,
	type ProgressFillProps,
	type ProgressFillRenderProps,
} from "./progress-fill.tsx";
import {
	ProgressLabel as Label,
	type ProgressLabelCommonProps,
	type ProgressLabelOptions,
	type ProgressLabelProps,
	type ProgressLabelRenderProps,
} from "./progress-label.tsx";
import {
	type ProgressRootCommonProps,
	type ProgressRootOptions,
	type ProgressRootProps,
	type ProgressRootRenderProps,
	ProgressRoot as Root,
} from "./progress-root.tsx";
import {
	type ProgressTrackCommonProps,
	type ProgressTrackOptions,
	type ProgressTrackProps,
	type ProgressTrackRenderProps,
	ProgressTrack as Track,
} from "./progress-track.tsx";
import {
	type ProgressValueLabelCommonProps,
	type ProgressValueLabelOptions,
	type ProgressValueLabelProps,
	type ProgressValueLabelRenderProps,
	ProgressValueLabel as ValueLabel,
} from "./progress-value-label.tsx";

export type {
	ProgressCircleCommonProps,
	ProgressCircleOptions,
	ProgressCircleProps,
	ProgressCircleRangeCommonProps,
	ProgressCircleRangeOptions,
	ProgressCircleRangeProps,
	ProgressCircleRangeRenderProps,
	ProgressCircleRenderProps,
	ProgressCircleTrackCommonProps,
	ProgressCircleTrackOptions,
	ProgressCircleTrackProps,
	ProgressCircleTrackRenderProps,
	ProgressFillCommonProps,
	ProgressFillOptions,
	ProgressFillProps,
	ProgressFillRenderProps,
	ProgressLabelCommonProps,
	ProgressLabelOptions,
	ProgressLabelProps,
	ProgressLabelRenderProps,
	ProgressRootCommonProps,
	ProgressRootOptions,
	ProgressRootProps,
	ProgressRootRenderProps,
	ProgressTrackCommonProps,
	ProgressTrackOptions,
	ProgressTrackProps,
	ProgressTrackRenderProps,
	ProgressValueLabelCommonProps,
	ProgressValueLabelOptions,
	ProgressValueLabelProps,
	ProgressValueLabelRenderProps,
};
export {
	Circle,
	CircleRange,
	CircleTrack,
	Fill,
	Label,
	Root,
	Track,
	ValueLabel,
};

export const Progress = Object.assign(Root, {
	Circle,
	CircleRange,
	CircleTrack,
	Fill,
	Label,
	Track,
	ValueLabel,
});

export {
	type ProgressCircleContextValue,
	useProgressCircleContext,
} from "./progress-circle-context.tsx";
/**
 * API will most change
 */
export {
	type ProgressContextValue,
	useProgressContext,
} from "./progress-context.tsx";
