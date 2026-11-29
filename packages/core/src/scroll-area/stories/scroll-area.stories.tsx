import { For } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import { I18nProvider } from "../../i18n/index.tsx";
import * as ScrollArea from "../index.tsx";
import type { ScrollAreaType } from "../scroll-area-utils.ts";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/ScrollArea",
	tags: ["autodocs"],
});

export default meta;

const TAGS = Array.from({ length: 50 }, (_, i) => `v1.2.0-beta.${50 - i}`);

function Tags(props: { wide?: boolean }) {
	return (
		<ScrollArea.Content
			class={style.content}
			style={props.wide ? { width: "480px" } : undefined}
		>
			<h4 class={style.heading}>Tags</h4>
			<For each={TAGS}>
				{(tag) => (
					<div class={style.tag}>
						{tag}
						{props.wide ? " — a long line that overflows horizontally" : ""}
					</div>
				)}
			</For>
		</ScrollArea.Content>
	);
}

function Scrollbars(props: { horizontal?: boolean; vertical?: boolean }) {
	return (
		<>
			{props.vertical !== false && (
				<ScrollArea.Scrollbar orientation="vertical" class={style.scrollbar}>
					<ScrollArea.Thumb class={style.thumb} />
				</ScrollArea.Scrollbar>
			)}
			{props.horizontal && (
				<ScrollArea.Scrollbar orientation="horizontal" class={style.scrollbar}>
					<ScrollArea.Thumb class={style.thumb} />
				</ScrollArea.Scrollbar>
			)}
			<ScrollArea.Corner class={style.corner} />
		</>
	);
}

/** Vertical scrolling with the default `hover` visibility. */
export const Default = meta.story({
	name: "Default",
	render: () => (
		<ScrollArea.Root class={style["scroll-area"]}>
			<ScrollArea.Viewport class={style.viewport}>
				<Tags />
			</ScrollArea.Viewport>
			<Scrollbars />
		</ScrollArea.Root>
	),
});

/** Horizontal scrolling only. */
export const Horizontal = meta.story({
	name: "Horizontal",
	render: () => (
		<ScrollArea.Root class={style["scroll-area"]} style={{ height: "auto" }}>
			<ScrollArea.Viewport class={style.viewport}>
				<ScrollArea.Content class={style.row}>
					<For each={Array.from({ length: 12 }, (_, i) => i + 1)}>
						{(n) => <div class={style.card}>Card {n}</div>}
					</For>
				</ScrollArea.Content>
			</ScrollArea.Viewport>
			<Scrollbars vertical={false} horizontal />
		</ScrollArea.Root>
	),
});

/** Both axes with a corner. */
export const BothAxes = meta.story({
	name: "Both axes",
	render: () => (
		<ScrollArea.Root type="always" class={style["scroll-area"]}>
			<ScrollArea.Viewport class={style.viewport}>
				<Tags wide />
			</ScrollArea.Viewport>
			<Scrollbars horizontal />
		</ScrollArea.Root>
	),
});

/** Each visibility `type` side by side. */
export const Types = meta.story({
	name: "Types",
	render: () => (
		<div style={{ display: "flex", gap: "16px", "flex-wrap": "wrap" }}>
			<For each={["hover", "scroll", "auto", "always"] as ScrollAreaType[]}>
				{(type) => (
					<div>
						<p>
							<code>type="{type}"</code>
						</p>
						<ScrollArea.Root type={type} class={style["scroll-area"]}>
							<ScrollArea.Viewport class={style.viewport}>
								<Tags />
							</ScrollArea.Viewport>
							<Scrollbars />
						</ScrollArea.Root>
					</div>
				)}
			</For>
		</div>
	),
});

/** Right-to-left: the vertical scrollbar moves to the left edge. */
export const RightToLeft = meta.story({
	name: "Right to left",
	render: () => (
		<I18nProvider locale="ar">
			<ScrollArea.Root type="always" class={style["scroll-area"]}>
				<ScrollArea.Viewport class={style.viewport}>
					<Tags wide />
				</ScrollArea.Viewport>
				<Scrollbars horizontal />
			</ScrollArea.Root>
		</I18nProvider>
	),
});

/** Content that does not overflow: no scrollbar, viewport is not focusable. */
export const NoOverflow = meta.story({
	name: "No overflow",
	render: () => (
		<ScrollArea.Root type="auto" class={style["scroll-area"]}>
			<ScrollArea.Viewport class={style.viewport}>
				<ScrollArea.Content class={style.content}>
					<h4 class={style.heading}>Short</h4>
					<div class={style.tag}>Only one line.</div>
				</ScrollArea.Content>
			</ScrollArea.Viewport>
			<Scrollbars />
		</ScrollArea.Root>
	),
});
