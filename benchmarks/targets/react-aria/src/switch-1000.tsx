import { Switch } from "react-aria-components";
import { SWITCH_ITEMS } from "../../../shared/data.ts";

export function Switch1000() {
	return (
		<form className="switch-grid" data-testid="switch-grid">
			{SWITCH_ITEMS.map((item, index) => (
				<Switch
					key={item.id}
					name={item.id}
					className="switch-root"
					defaultSelected={item.defaultChecked}
				>
					{({ isSelected }) => (
						<>
							<span
								className="switch-control"
								data-selected={isSelected || undefined}
								data-testid={`switch-toggle-${index}`}
							>
								<span className="switch-thumb" />
							</span>
							<span>{item.label}</span>
						</>
					)}
				</Switch>
			))}
		</form>
	);
}
