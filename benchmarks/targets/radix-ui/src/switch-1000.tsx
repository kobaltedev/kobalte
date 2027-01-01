import { Switch } from "radix-ui";
import { SWITCH_ITEMS } from "../../../shared/data.ts";

export function Switch1000() {
	return (
		<form className="switch-grid" data-testid="switch-grid">
			{SWITCH_ITEMS.map((item, index) => (
				<div key={item.id} className="switch-root">
					<Switch.Root
						id={item.id}
						name={item.id}
						className="switch-control"
						defaultChecked={item.defaultChecked}
						data-testid={`switch-toggle-${index}`}
					>
						<Switch.Thumb className="switch-thumb" />
					</Switch.Root>
					<label htmlFor={item.id}>{item.label}</label>
				</div>
			))}
		</form>
	);
}
