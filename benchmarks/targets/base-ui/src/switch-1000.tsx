import { Switch } from "@base-ui/react/switch";
import { SWITCH_ITEMS } from "../../../shared/data.ts";

export function Switch1000() {
	return (
		<form className="switch-grid" data-testid="switch-grid">
			{SWITCH_ITEMS.map((item, index) => (
				<label key={item.id} className="switch-root">
					<Switch.Root
						name={item.id}
						className="switch-control"
						defaultChecked={item.defaultChecked}
						data-testid={`switch-toggle-${index}`}
					>
						<Switch.Thumb className="switch-thumb" />
					</Switch.Root>
					<span>{item.label}</span>
				</label>
			))}
		</form>
	);
}
