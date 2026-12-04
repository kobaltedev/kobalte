import preview from "../../../../../.storybook/preview.js";
import { BasicExample } from "../../../../../apps/docs/src/examples/visually-hidden.tsx";
import * as VisuallyHidden from "../index";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Utilities/VisuallyHidden",
	tags: ["autodocs"],
});

export default meta;

/** An icon-only button with an accessible name. */
export const Basic = meta.story({
	name: "Basic",
	render: () => <BasicExample />,
});

/** The hidden text takes no space in the layout, but stays in the accessibility tree. */
export const InlineText = meta.story({
	name: "Inline text",
	render: () => (
		<div class={style.wrapper}>
			<p>
				Price: $10
				<VisuallyHidden.Root class={style.outlined}>
					{" "}
					per month, billed annually
				</VisuallyHidden.Root>
			</p>
		</div>
	),
});
