import { Select } from "@base-ui/react/select";
import { SELECT_OPTIONS } from "../../../shared/data.ts";

const SELECT_ITEMS = Object.fromEntries(
	SELECT_OPTIONS.map((o) => [o.value, o.label]),
);

export function Select500() {
	return (
		<div data-testid="select-scenario">
			<Select.Root items={SELECT_ITEMS}>
				<Select.Trigger
					className="select-trigger"
					aria-label="Choose option"
					data-testid="select-trigger"
				>
					<Select.Value placeholder="Pick an option" />
				</Select.Trigger>
				<Select.Portal>
					<Select.Positioner sideOffset={4}>
						<Select.Popup className="select-content">
							<Select.List className="select-listbox">
								{SELECT_OPTIONS.map((opt) => (
									<Select.Item
										key={opt.value}
										value={opt.value}
										className="select-item"
									>
										<Select.ItemText>{opt.label}</Select.ItemText>
									</Select.Item>
								))}
							</Select.List>
						</Select.Popup>
					</Select.Positioner>
				</Select.Portal>
			</Select.Root>
		</div>
	);
}
