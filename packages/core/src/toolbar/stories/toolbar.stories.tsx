import { createSignal } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import { I18nProvider } from "../../i18n/index.tsx";
import * as Toolbar from "../index.tsx";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Components/Toolbar",
	tags: ["autodocs"],
});

export default meta;

function FormattingToolbar(props: {
	orientation?: "horizontal" | "vertical";
	loop?: boolean;
	disabled?: boolean;
}) {
	const [lastAction, setLastAction] = createSignal("none");

	return (
		<div class={style.wrapper}>
			<button type="button">Before</button>
			<Toolbar.Root
				class={style.toolbar}
				aria-label="Text formatting"
				orientation={props.orientation}
				loop={props.loop}
				disabled={props.disabled}
			>
				<Toolbar.Button
					class={style.button}
					onClick={() => setLastAction("bold")}
				>
					Bold
				</Toolbar.Button>
				<Toolbar.Button
					class={style.button}
					onClick={() => setLastAction("italic")}
				>
					Italic
				</Toolbar.Button>
				<Toolbar.Button
					class={style.button}
					disabled
					onClick={() => setLastAction("underline")}
				>
					Underline (disabled)
				</Toolbar.Button>
				<Toolbar.Separator class={style.separator} />
				<Toolbar.Link class={style.link} href="#help">
					Help
				</Toolbar.Link>
			</Toolbar.Root>
			<button type="button">After</button>
			<p class={style.output}>Last action: {lastAction()}</p>
		</div>
	);
}

/** Horizontal toolbar: a single tab stop, Left/Right/Home/End move focus. */
export const Default = meta.story({
	name: "Default",
	render: () => <FormattingToolbar />,
});

/** Vertical toolbar: Up/Down move focus; the separator is horizontal. */
export const Vertical = meta.story({
	name: "Vertical",
	render: () => <FormattingToolbar orientation="vertical" />,
});

/** Focus stops at the first and last item instead of wrapping. */
export const NoLoop = meta.story({
	name: "No Loop",
	render: () => <FormattingToolbar loop={false} />,
});

/** Every item is disabled but stays focusable. */
export const Disabled = meta.story({
	name: "Disabled",
	render: () => <FormattingToolbar disabled />,
});

/** Right-to-left: Left/Right arrow keys are flipped. */
export const RightToLeft = meta.story({
	name: "Right To Left",
	render: () => (
		<I18nProvider locale="ar-AE">
			<div dir="rtl">
				<FormattingToolbar />
			</div>
		</I18nProvider>
	),
});
