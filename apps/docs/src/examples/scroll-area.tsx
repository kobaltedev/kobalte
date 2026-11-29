import { ScrollArea } from "@kobalte/core/scroll-area";
import { For } from "solid-js";

import style from "./scroll-area.module.css";

const TAGS = Array.from({ length: 50 }, (_, i) => `v1.2.0-beta.${50 - i}`);

export function BasicExample() {
	return (
		<ScrollArea class={style["scroll-area"]}>
			<ScrollArea.Viewport class={style.viewport} aria-label="Tags">
				<ScrollArea.Content class={style.content}>
					<h4 class={style.heading}>Tags</h4>
					<For each={TAGS}>{(tag) => <div class={style.tag}>{tag}</div>}</For>
				</ScrollArea.Content>
			</ScrollArea.Viewport>
			<ScrollArea.Scrollbar orientation="vertical" class={style.scrollbar}>
				<ScrollArea.Thumb class={style.thumb} />
			</ScrollArea.Scrollbar>
		</ScrollArea>
	);
}

export function HorizontalExample() {
	return (
		<ScrollArea class={style["scroll-area"]} style={{ height: "auto" }}>
			<ScrollArea.Viewport class={style.viewport} aria-label="Cards">
				<ScrollArea.Content class={style.row}>
					<For each={Array.from({ length: 12 }, (_, i) => i + 1)}>
						{(n) => <div class={style.card}>Card {n}</div>}
					</For>
				</ScrollArea.Content>
			</ScrollArea.Viewport>
			<ScrollArea.Scrollbar orientation="horizontal" class={style.scrollbar}>
				<ScrollArea.Thumb class={style.thumb} />
			</ScrollArea.Scrollbar>
		</ScrollArea>
	);
}

export function BothAxesExample() {
	return (
		<ScrollArea type="always" class={style["scroll-area"]}>
			<ScrollArea.Viewport class={style.viewport} aria-label="Tags">
				<ScrollArea.Content class={style.content} style={{ width: "480px" }}>
					<h4 class={style.heading}>Tags</h4>
					<For each={TAGS}>
						{(tag) => (
							<div class={style.tag}>
								{tag} — a long line that overflows the viewport horizontally
							</div>
						)}
					</For>
				</ScrollArea.Content>
			</ScrollArea.Viewport>
			<ScrollArea.Scrollbar orientation="vertical" class={style.scrollbar}>
				<ScrollArea.Thumb class={style.thumb} />
			</ScrollArea.Scrollbar>
			<ScrollArea.Scrollbar orientation="horizontal" class={style.scrollbar}>
				<ScrollArea.Thumb class={style.thumb} />
			</ScrollArea.Scrollbar>
			<ScrollArea.Corner class={style.corner} />
		</ScrollArea>
	);
}
