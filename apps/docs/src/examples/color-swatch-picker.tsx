import { ColorSwatch } from "@kobalte/core/color-swatch";
import { ColorSwatchPicker } from "@kobalte/core/color-swatch-picker";
import { type Color, parseColor } from "@kobalte/core/colors";
import { createSignal, For } from "solid-js";
import style from "./color-swatch-picker.module.css";

const COLORS = [
	"#ef4444",
	"#f97316",
	"#eab308",
	"#22c55e",
	"#06b6d4",
	"#3b82f6",
	"#8b5cf6",
	"#ec4899",
	"#78716c",
];

function Items() {
	return (
		<For each={COLORS}>
			{(color) => (
				<ColorSwatchPicker.Item class={style.item} value={color}>
					<ColorSwatch class={style.swatch} />
					<ColorSwatchPicker.ItemIndicator class={style.indicator}>
						✓
					</ColorSwatchPicker.ItemIndicator>
				</ColorSwatchPicker.Item>
			)}
		</For>
	);
}

export function BasicExample() {
	return (
		<ColorSwatchPicker class={style.root} aria-label="Colors">
			<Items />
		</ColorSwatchPicker>
	);
}

export function DefaultValueExample() {
	return (
		<ColorSwatchPicker
			class={style.root}
			aria-label="Colors"
			defaultValue={parseColor("#22c55e")}
		>
			<Items />
		</ColorSwatchPicker>
	);
}

export function ControlledValueExample() {
	const [value, setValue] = createSignal<Color>(parseColor("#3b82f6"));

	return (
		<>
			<ColorSwatchPicker
				class={style.root}
				aria-label="Colors"
				value={value()}
				onChange={setValue}
			>
				<Items />
			</ColorSwatchPicker>
			<p class={style.output}>Selected color: {value().toString("hex")}</p>
		</>
	);
}

export function StackExample() {
	return (
		<ColorSwatchPicker
			class={style.stack}
			layout="stack"
			aria-label="Colors"
			defaultValue={parseColor("#ef4444")}
		>
			<For each={COLORS.slice(0, 4)}>
				{(color) => (
					<ColorSwatchPicker.Item class={style["stack-item"]} value={color}>
						<ColorSwatch class={style.swatch} />
						<span>{color}</span>
					</ColorSwatchPicker.Item>
				)}
			</For>
		</ColorSwatchPicker>
	);
}

export function DisabledExample() {
	return (
		<ColorSwatchPicker class={style.root} aria-label="Colors">
			<For each={COLORS}>
				{(color, index) => (
					<ColorSwatchPicker.Item
						class={style.item}
						value={color}
						disabled={index() % 3 === 1}
					>
						<ColorSwatch class={style.swatch} />
					</ColorSwatchPicker.Item>
				)}
			</For>
		</ColorSwatchPicker>
	);
}
