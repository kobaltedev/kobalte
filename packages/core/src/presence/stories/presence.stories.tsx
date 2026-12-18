import { createSignal } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import { BasicExample } from "../../../../../apps/docs/src/examples/presence.tsx";
import * as Presence from "../index";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Utilities/Presence",
	tags: ["autodocs"],
});

export default meta;

/** Fade content in and out before it unmounts. */
export const Basic = meta.story({
	name: "Basic",
	render: () => <BasicExample />,
});

/** Shows every transition flag the render function receives. */
export const TransitionState = meta.story({
	name: "Transition state",
	render: () => {
		const [present, setPresent] = createSignal(false);

		return (
			<div class={style.wrapper}>
				<button type="button" onClick={() => setPresent((p) => !p)}>
					Toggle
				</button>
				<Presence.Root present={present()} transitionDuration={500}>
					{(state) => (
						<div
							class={style.panel}
							data-visible={state.isVisible() ? "" : undefined}
						>
							visible: {String(state.isVisible())}, entering:{" "}
							{String(state.isEntering())}, exiting: {String(state.isExiting())}
						</div>
					)}
				</Presence.Root>
			</div>
		);
	},
});
