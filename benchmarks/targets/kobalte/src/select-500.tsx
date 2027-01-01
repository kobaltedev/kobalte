import { Select } from "@kobalte/core/select";
import { SELECT_OPTIONS, type SelectOption } from "../../../shared/data.ts";

export function Select500() {
	return (
		<div data-testid="select-scenario">
			<Select<SelectOption>
				options={SELECT_OPTIONS}
				optionValue="value"
				optionTextValue="label"
				placeholder="Pick an option"
				itemComponent={(props) => (
					<Select.Item item={props.item} class="select-item">
						<Select.ItemLabel>{props.item.rawValue.label}</Select.ItemLabel>
					</Select.Item>
				)}
			>
				<Select.Trigger
					class="select-trigger"
					aria-label="Choose option"
					data-testid="select-trigger"
				>
					<Select.Value<SelectOption>>
						{(state) => state.selectedOption().label}
					</Select.Value>
				</Select.Trigger>
				<Select.Portal>
					<Select.Content class="select-content select-content-static">
						<Select.Listbox class="select-listbox select-listbox-scroll" />
					</Select.Content>
				</Select.Portal>
			</Select>
		</div>
	);
}
