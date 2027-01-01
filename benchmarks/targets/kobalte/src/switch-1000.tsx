import { Switch } from "@kobalte/core/switch";
import { For } from "solid-js";
import { SWITCH_ITEMS } from "../../../shared/data.ts";

export function Switch1000() {
	return (
		<form class="switch-grid" data-testid="switch-grid">
			<For each={SWITCH_ITEMS}>
				{(item, index) => (
					<Switch
						class="switch-root"
						name={item.id}
						defaultChecked={item.defaultChecked}
					>
						<Switch.Input />
						<Switch.Control
							class="switch-control"
							data-testid={`switch-toggle-${index()}`}
						>
							<Switch.Thumb class="switch-thumb" />
						</Switch.Control>
						<Switch.Label>{item.label}</Switch.Label>
					</Switch>
				)}
			</For>
		</form>
	);
}
