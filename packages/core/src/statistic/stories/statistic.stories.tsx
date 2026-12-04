import { createSignal } from "solid-js";

import preview from "../../../../../.storybook/preview.js";
import { Description, Label, Root, Trend, Value } from "../index";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/Statistic",
	tags: ["autodocs"],
});

export default meta;

/** A labeled numeric value. */
export const Default = meta.story({
	name: "Default",
	render: () => (
		<Root class={style.root}>
			<Label class={style.label}>Web traffic</Label>
			<Value
				class={style.value}
				value={255650}
				formatOptions={{ notation: "compact" }}
			/>
		</Root>
	),
});

/** `Statistic.Description` adds a breakdown, wired to `aria-describedby`. */
export const WithDescription = meta.story({
	name: "With Description",
	render: () => (
		<Root class={style.root}>
			<Label class={style.label}>Security insights</Label>
			<Value class={style.value} value={40} />
			<Description class={style.description}>12 high, 28 low</Description>
		</Root>
	),
});

/**
 * `Statistic.Trend` renders whatever visual you pass as `children` (here,
 * an arrow glyph + formatted percentage), marks it `aria-hidden`, and
 * generates its own accessible sentence from `value` — so the meaning
 * doesn't depend on the arrow's color or shape.
 */
export const WithTrend = meta.story({
	name: "With Trend",
	render: () => (
		<Root class={style.root}>
			<Label class={style.label}>Cache rate</Label>
			<Value
				class={style["value-inline"]}
				value={0.162}
				formatOptions={{ style: "percent", maximumFractionDigits: 1 }}
			/>
			<Trend
				value={-0.025}
				formatOptions={{ style: "percent", maximumFractionDigits: 1 }}
				class={style.trend}
			>
				▼ 2.5%
			</Trend>
		</Root>
	),
});

/**
 * `Statistic.Value` is a `polite` live region — when `value` changes
 * (e.g. a real-time metric refreshing), screen readers announce the new
 * value without moving focus.
 */
export const LiveUpdating = meta.story({
	name: "Live Updating",
	render: () => {
		const [value, setValue] = createSignal(805);

		const bump = () => setValue((v) => v + Math.round(Math.random() * 20 - 10));

		return (
			<div class={style.column}>
				<Root>
					<Label class={style.label}>Workers invocations</Label>
					<Value class={style.value} value={value()} />
				</Root>
				<button type="button" class={style.button} onClick={bump}>
					Simulate update
				</button>
			</div>
		);
	},
});

/** Multiple stats grouped side by side inside a single labeled group. */
export const Group = meta.story({
	name: "Group",
	render: () => (
		<div class={style.row}>
			<Root>
				<Label class={style.label}>Security insights</Label>
				<Value class={style.value} value={40} />
			</Root>
			<Root>
				<Label class={style.label}>Logins blocked</Label>
				<Value class={style.value} value={0} />
			</Root>
		</div>
	),
});
