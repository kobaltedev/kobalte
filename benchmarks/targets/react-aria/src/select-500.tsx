import {
	Button,
	ListBox,
	ListBoxItem,
	Popover,
	Select,
	SelectValue,
} from "react-aria-components";
import { SELECT_OPTIONS } from "../../../shared/data.ts";

export function Select500() {
	return (
		<div data-testid="select-scenario">
			<Select aria-label="Choose option" placeholder="Pick an option">
				<Button className="select-trigger" data-testid="select-trigger">
					<SelectValue />
				</Button>
				<Popover className="select-content" maxHeight={280}>
					<ListBox className="select-listbox" items={SELECT_OPTIONS}>
						{(item) => (
							<ListBoxItem id={item.value} className="select-item">
								{item.label}
							</ListBoxItem>
						)}
					</ListBox>
				</Popover>
			</Select>
		</div>
	);
}
