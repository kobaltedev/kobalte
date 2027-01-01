import { Select } from "radix-ui";
import { SELECT_OPTIONS } from "../../../shared/data.ts";

export function Select500() {
	return (
		<div data-testid="select-scenario">
			<Select.Root>
				<Select.Trigger
					className="select-trigger"
					aria-label="Choose option"
					data-testid="select-trigger"
				>
					<Select.Value placeholder="Pick an option" />
				</Select.Trigger>
				<Select.Portal>
					<Select.Content className="select-content" position="popper">
						<Select.Viewport className="select-listbox">
							{SELECT_OPTIONS.map((opt) => (
								<Select.Item
									key={opt.value}
									value={opt.value}
									className="select-item"
								>
									<Select.ItemText>{opt.label}</Select.ItemText>
								</Select.Item>
							))}
						</Select.Viewport>
					</Select.Content>
				</Select.Portal>
			</Select.Root>
		</div>
	);
}
