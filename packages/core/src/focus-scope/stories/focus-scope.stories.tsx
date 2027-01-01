import { createSignal } from "solid-js";
import preview from "../../../../../.storybook/preview.js";
import { BasicExample } from "../../../../../apps/docs/src/examples/focus-scope.tsx";
import * as FocusScope from "../index";
import style from "./stories.module.css";

const meta = preview.meta({
	title: "Utilities/FocusScope",
	tags: ["autodocs"],
});

export default meta;

/** Mount a scope to trap focus; unmount it to restore focus to the trigger. */
export const Basic = meta.story({
	name: "Basic",
	render: () => <BasicExample />,
});

/** Toggle `trapped` without unmounting the scope. */
export const ToggleTrapped = meta.story({
	name: "Toggle trapped",
	render: () => {
		const [trapped, setTrapped] = createSignal(false);

		return (
			<div class={style.wrapper}>
				<button type="button" onClick={() => setTrapped(true)}>
					Trap
				</button>
				<FocusScope.Root trapped={trapped()} class={style.scope}>
					<button type="button">One</button>
					<button type="button">Two</button>
					<button type="button" onClick={() => setTrapped(false)}>
						Release
					</button>
				</FocusScope.Root>
				<button type="button">After the scope</button>
			</div>
		);
	},
});
