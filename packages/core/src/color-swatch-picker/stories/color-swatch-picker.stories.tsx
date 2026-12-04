import preview from "../../../../../.storybook/preview.js";
import {
	BasicExample,
	ControlledValueExample,
	DefaultValueExample,
	DisabledExample,
	StackExample,
} from "../../../../../apps/docs/src/examples/color-swatch-picker.tsx";

const meta = preview.meta({
	title: "Components/ColorSwatchPicker",
	tags: ["autodocs"],
});

export default meta;

/** A grid of swatches. Arrow keys move in two dimensions. */
export const Basic = meta.story({
	name: "Basic",
	render: () => <BasicExample />,
});

/** An uncontrolled swatch picker with a default color. */
export const DefaultValue = meta.story({
	name: "Default Value",
	render: () => <DefaultValueExample />,
});

/** A controlled swatch picker. */
export const ControlledValue = meta.story({
	name: "Controlled Value",
	render: () => <ControlledValueExample />,
});

/** A vertical list. Only the up and down arrows move. */
export const Stack = meta.story({
	name: "Stack",
	render: () => <StackExample />,
});

/** Disabled items are skipped by keyboard navigation. */
export const Disabled = meta.story({
	name: "Disabled Items",
	render: () => <DisabledExample />,
});
