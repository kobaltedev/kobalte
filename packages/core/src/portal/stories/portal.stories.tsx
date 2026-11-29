import { createSignal } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import { BasicExample } from "../../../../../apps/docs/src/examples/portal.tsx";
import * as Portal from "../index";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Utilities/Portal",
	tags: ["autodocs"],
});

export default meta;

/** Portal into a custom mount target, or render inline when disabled. */
export const Basic = meta.story({
	name: "Basic",
	render: () => <BasicExample />,
});

/** Content portaled to `document.body` escapes an `overflow: hidden` ancestor. */
export const EscapeOverflow = meta.story({
	name: "Escape overflow",
	render: () => {
		const [disabled, setDisabled] = createSignal(false);

		return (
			<div class={style.wrapper}>
				<button type="button" onClick={() => setDisabled((d) => !d)}>
					{disabled() ? "Enable portal" : "Disable portal"}
				</button>
				<div class={style.clipped}>
					Clipped container
					<Portal.Root disabled={disabled()}>
						<div class={style.floating}>
							{disabled() ? "Inline (clipped)" : "Portaled to body"}
						</div>
					</Portal.Root>
				</div>
			</div>
		);
	},
});
