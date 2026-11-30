import preview from "../../../../../.storybook/preview.js";
import {
	BasicExample,
	ControlledValueExample,
	DefaultValueExample,
	DisabledExample,
	GranularityExample,
	HourCycleExample,
	HTMLFormExample,
	MinMaxExample,
	RtlExample,
} from "../../../../../apps/docs/src/examples/time-range-field.tsx";

const meta = preview.meta({
	title: "Components/TimeRangeField",
	tags: ["autodocs"],
});

export default meta;

/** Basic usage. */
export const Basic = meta.story({
	name: "Basic",
	render: () => <BasicExample />,
});

/** Uncontrolled, with a default range. */
export const DefaultValue = meta.story({
	name: "Default Value",
	render: () => <DefaultValueExample />,
});

/** Controlled range with `onChange`. */
export const ControlledValue = meta.story({
	name: "Controlled",
	render: () => <ControlledValueExample />,
});

/** A range outside the allowed bounds is invalid. */
export const MinMax = meta.story({
	name: "Min Max",
	render: () => <MinMaxExample />,
});

/** Second granularity on both sides. */
export const Granularity = meta.story({
	name: "Granularity",
	render: () => <GranularityExample />,
});

/** 24-hour cycle. */
export const HourCycle = meta.story({
	name: "24h",
	render: () => <HourCycleExample />,
});

/** Right-to-left locale. */
export const Rtl = meta.story({
	name: "RTL",
	render: () => <RtlExample />,
});

/** Disabled field. */
export const Disabled = meta.story({
	name: "Disabled",
	render: () => <DisabledExample />,
});

/** Hidden inputs submit `startName`/`endName`. */
export const HTMLForm = meta.story({
	name: "In Form",
	render: () => <HTMLFormExample />,
});
