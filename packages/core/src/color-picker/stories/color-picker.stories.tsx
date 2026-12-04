import preview from "../../../../../.storybook/preview.js";
import {
	BasicExample,
	ControlledValueExample,
	DefaultValueExample,
	FormatExample,
	HTMLFormExample,
	InlineExample,
	SwatchesExample,
} from "../../../../../apps/docs/src/examples/color-picker.tsx";

const meta = preview.meta({
	title: "Components/ColorPicker",
	tags: ["autodocs"],
});

export default meta;

/** A popover with an area, hue and alpha sliders, and a hex field. */
export const Basic = meta.story({
	name: "Basic",
	render: () => <BasicExample />,
});

/** An uncontrolled picker with a default color. */
export const DefaultValue = meta.story({
	name: "Default Value",
	render: () => <DefaultValueExample />,
});

/** A controlled picker. */
export const ControlledValue = meta.story({
	name: "Controlled Value",
	render: () => <ControlledValueExample />,
});

/** Switching the display format, with channel fields for the current color space. */
export const Format = meta.story({
	name: "Format",
	render: () => <FormatExample />,
});

/** Preset swatches that close the popover when one is picked. */
export const Swatches = meta.story({
	name: "Swatches",
	render: () => <SwatchesExample />,
});

/** A picker with no trigger or content renders inline. */
export const Inline = meta.story({
	name: "Inline",
	render: () => <InlineExample />,
});

/** The hidden input submits the color with the form, and form reset restores it. */
export const HTMLForm = meta.story({
	name: "HTML Form",
	render: () => <HTMLFormExample />,
});
