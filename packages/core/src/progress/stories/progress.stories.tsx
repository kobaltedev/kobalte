import preview from "../../../../../.storybook/preview.js";
import {
	BasicExample,
	CircleExample,
	CustomValueLabelExample,
	CustomValueScaleExample,
	IndeterminateCircleExample,
} from "../../../../../apps/docs/src/examples/progress.tsx";

const meta = preview.meta({
	title: "Components/Progress",
	tags: ["autodocs"],
});

export default meta;

/** Basic usage. */
export const Basic = meta.story({
	name: "Basic",
	render: () => <BasicExample />,
});

/** Custom Value Scale example. */
export const CustomValueScale = meta.story({
	name: "Custom Value Scale",
	render: () => <CustomValueScaleExample />,
});

/** Custom Value Label example. */
export const CustomValueLabel = meta.story({
	name: "Custom Value Label",
	render: () => <CustomValueLabelExample />,
});

/** Circular progress built with `Progress.Circle`, `CircleTrack` and `CircleRange`. */
export const Circle = meta.story({
	name: "Circle",
	render: () => <CircleExample />,
});

/** Indeterminate circular progress (spin the `svg` via `[data-indeterminate]`). */
export const IndeterminateCircle = meta.story({
	name: "Indeterminate Circle",
	render: () => <IndeterminateCircleExample />,
});
