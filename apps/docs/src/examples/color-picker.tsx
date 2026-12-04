import { ColorArea } from "@kobalte/core/color-area";
import { ColorChannelField } from "@kobalte/core/color-channel-field";
import { ColorField } from "@kobalte/core/color-field";
import { ColorPicker, useColorPickerContext } from "@kobalte/core/color-picker";
import { ColorSlider } from "@kobalte/core/color-slider";
import { ColorSwatch } from "@kobalte/core/color-swatch";
import { ColorSwatchPicker } from "@kobalte/core/color-swatch-picker";
import { type Color, parseColor } from "@kobalte/core/colors";
import { createSignal, For } from "solid-js";
import style from "./color-picker.module.css";

const PRESETS = [
	"#ef4444",
	"#f97316",
	"#eab308",
	"#22c55e",
	"#06b6d4",
	"#3b82f6",
	"#8b5cf6",
	"#ec4899",
];

function Area() {
	return (
		<ColorArea class={style.area} xChannel="saturation" yChannel="brightness">
			<ColorArea.Background class={style["area-background"]}>
				<ColorArea.Thumb class={style["area-thumb"]}>
					<ColorArea.HiddenInputX />
					<ColorArea.HiddenInputY />
				</ColorArea.Thumb>
			</ColorArea.Background>
		</ColorArea>
	);
}

function ChannelSlider(props: { channel: "hue" | "alpha" }) {
	return (
		<ColorSlider class={style.slider} channel={props.channel}>
			<ColorSlider.Track class={style["slider-track"]}>
				<ColorSlider.Thumb class={style["slider-thumb"]}>
					<ColorSlider.Input />
				</ColorSlider.Thumb>
			</ColorSlider.Track>
		</ColorSlider>
	);
}

function Swatches() {
	return (
		<ColorSwatchPicker class={style.swatches} aria-label="Presets">
			<For each={PRESETS}>
				{(color) => (
					<ColorSwatchPicker.Item class={style["swatch-item"]} value={color}>
						<ColorSwatch class={style.swatch} />
					</ColorSwatchPicker.Item>
				)}
			</For>
		</ColorSwatchPicker>
	);
}

function Trigger() {
	return (
		<ColorPicker.Trigger class={style.trigger}>
			<ColorPicker.ValueSwatch class={style["value-swatch"]} />
			<ColorPicker.ValueText />
		</ColorPicker.Trigger>
	);
}

export function BasicExample() {
	return (
		<ColorPicker class={style.root}>
			<ColorPicker.Label class={style.label}>Fill</ColorPicker.Label>
			<Trigger />
			<ColorPicker.Portal>
				<ColorPicker.Content class={style.content}>
					<Area />
					<ChannelSlider channel="hue" />
					<ChannelSlider channel="alpha" />
					<ColorField class={style.field}>
						<ColorField.Input class={style.input} aria-label="Hex color" />
					</ColorField>
				</ColorPicker.Content>
			</ColorPicker.Portal>
		</ColorPicker>
	);
}

export function DefaultValueExample() {
	return (
		<ColorPicker
			class={style.root}
			defaultValue={parseColor("hsb(200, 80%, 90%)")}
		>
			<ColorPicker.Label class={style.label}>Fill</ColorPicker.Label>
			<Trigger />
			<ColorPicker.Portal>
				<ColorPicker.Content class={style.content}>
					<Area />
					<ChannelSlider channel="hue" />
				</ColorPicker.Content>
			</ColorPicker.Portal>
		</ColorPicker>
	);
}

export function ControlledValueExample() {
	const [value, setValue] = createSignal<Color>(
		parseColor("hsb(280, 70%, 80%)"),
	);

	return (
		<>
			<ColorPicker class={style.root} value={value()} onChange={setValue}>
				<ColorPicker.Label class={style.label}>Fill</ColorPicker.Label>
				<Trigger />
				<ColorPicker.Portal>
					<ColorPicker.Content class={style.content}>
						<Area />
						<ChannelSlider channel="hue" />
					</ColorPicker.Content>
				</ColorPicker.Portal>
			</ColorPicker>
			<p class={style.output}>Color: {value().toString("hsb")}</p>
		</>
	);
}

function ChannelFields() {
	const context = useColorPickerContext();

	return (
		<div class={style.channels}>
			<For
				each={parseColor("#000")
					.toFormat(context.colorSpace())
					.getColorChannels()}
			>
				{(channel) => (
					<ColorChannelField
						class={style.channel}
						channel={channel}
						colorSpace={context.colorSpace()}
					>
						<ColorChannelField.Label class={style.label}>
							{channel}
						</ColorChannelField.Label>
						<ColorChannelField.Input class={style.input} />
					</ColorChannelField>
				)}
			</For>
		</div>
	);
}

export function FormatExample() {
	return (
		<ColorPicker class={style.root} defaultFormat="rgb">
			<ColorPicker.Label class={style.label}>Fill</ColorPicker.Label>
			<Trigger />
			<ColorPicker.Portal>
				<ColorPicker.Content class={style.content}>
					<Area />
					<ChannelSlider channel="hue" />
					<div class={style.row}>
						<ColorPicker.FormatSelect class={style.select} />
						<ColorPicker.FormatTrigger class={style.button}>
							Next format
						</ColorPicker.FormatTrigger>
					</div>
					<ChannelFields />
				</ColorPicker.Content>
			</ColorPicker.Portal>
		</ColorPicker>
	);
}

export function SwatchesExample() {
	return (
		<ColorPicker
			class={style.root}
			defaultValue={parseColor("#3b82f6")}
			closeOnSelect
		>
			<ColorPicker.Label class={style.label}>Fill</ColorPicker.Label>
			<Trigger />
			<ColorPicker.Portal>
				<ColorPicker.Content class={style.content}>
					<Swatches />
				</ColorPicker.Content>
			</ColorPicker.Portal>
		</ColorPicker>
	);
}

export function InlineExample() {
	return (
		<ColorPicker
			class={style.inline}
			defaultValue={parseColor("hsb(160, 70%, 70%)")}
		>
			<ColorPicker.Label class={style.label}>Fill</ColorPicker.Label>
			<Area />
			<ChannelSlider channel="hue" />
			<div class={style.row}>
				<ColorPicker.ValueSwatch class={style["value-swatch"]} />
				<ColorPicker.ValueText />
				<ColorPicker.EyeDropperTrigger class={style.button}>
					Pick
				</ColorPicker.EyeDropperTrigger>
			</div>
			<Swatches />
		</ColorPicker>
	);
}

export function HTMLFormExample() {
	let formRef: HTMLFormElement | undefined;

	const onSubmit = (e: SubmitEvent) => {
		e.preventDefault();
		e.stopPropagation();

		const formData = new FormData(formRef);

		alert(JSON.stringify(Object.fromEntries(formData), null, 2));
	};

	return (
		<form ref={formRef} onSubmit={onSubmit} class={style.form}>
			<ColorPicker
				class={style.root}
				name="fill"
				defaultValue={parseColor("hsb(20, 90%, 95%)")}
			>
				<ColorPicker.Label class={style.label}>Fill</ColorPicker.Label>
				<Trigger />
				<ColorPicker.HiddenInput />
				<ColorPicker.Portal>
					<ColorPicker.Content class={style.content}>
						<Area />
						<ChannelSlider channel="hue" />
					</ColorPicker.Content>
				</ColorPicker.Portal>
			</ColorPicker>
			<div class={style.row}>
				<button type="reset" class={style.button}>
					Reset
				</button>
				<button type="submit" class={style.button}>
					Submit
				</button>
			</div>
		</form>
	);
}
