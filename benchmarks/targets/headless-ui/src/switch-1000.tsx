import { Field, Label, Switch } from "@headlessui/react";
import { SWITCH_ITEMS } from "../../../shared/data.ts";

export function Switch1000() {
	return (
		<form className="switch-grid" data-testid="switch-grid">
			{SWITCH_ITEMS.map((item, index) => (
				<Field key={item.id} className="switch-root">
					<Switch
						name={item.id}
						defaultChecked={item.defaultChecked}
						className="switch-control"
						data-testid={`switch-toggle-${index}`}
					>
						<span className="switch-thumb" />
					</Switch>
					<Label>{item.label}</Label>
				</Field>
			))}
		</form>
	);
}
