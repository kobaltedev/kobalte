import { Checkbox } from "@kobalte/core/checkbox";
import { Collapsible } from "@kobalte/core/collapsible";
import { Dialog } from "@kobalte/core/dialog";
import { DropdownMenu } from "@kobalte/core/dropdown-menu";
import { Popover } from "@kobalte/core/popover";
import { RadioGroup } from "@kobalte/core/radio-group";
import { Select } from "@kobalte/core/select";
import { Switch } from "@kobalte/core/switch";
import { Tabs } from "@kobalte/core/tabs";
import { For } from "solid-js";
import {
	COMPOSITE_MENU_ITEMS,
	COMPOSITE_RADIOS,
	COMPOSITE_SELECT_OPTIONS,
	COMPOSITE_TABS,
	type SelectOption,
} from "../../../shared/data.ts";

export function CompositeApp() {
	return (
		<form class="composite-shell" data-testid="composite-root">
			<section class="composite-section">
				<Tabs defaultValue="general">
					<Tabs.List class="tabs-list">
						<For each={COMPOSITE_TABS}>
							{(tab) => (
								<Tabs.Trigger
									class="tabs-trigger"
									value={tab.id}
									data-testid={`tab-${tab.id}`}
								>
									{tab.label}
								</Tabs.Trigger>
							)}
						</For>
					</Tabs.List>
					<For each={COMPOSITE_TABS}>
						{(tab) => (
							<Tabs.Content value={tab.id} data-testid={`panel-${tab.id}`}>
								{tab.content}
							</Tabs.Content>
						)}
					</For>
				</Tabs>
			</section>

			<section class="composite-section composite-row">
				<Switch class="switch-root" name="notifications" defaultChecked>
					<Switch.Input />
					<Switch.Control class="switch-control" data-testid="composite-switch">
						<Switch.Thumb class="switch-thumb" />
					</Switch.Control>
					<Switch.Label>Enable notifications</Switch.Label>
				</Switch>

				<Checkbox class="checkbox-root" name="terms">
					<Checkbox.Input />
					<Checkbox.Control
						class="checkbox-box"
						data-testid="composite-checkbox"
					>
						<Checkbox.Indicator>✓</Checkbox.Indicator>
					</Checkbox.Control>
					<Checkbox.Label>Accept terms</Checkbox.Label>
				</Checkbox>

				<RadioGroup name="tier" defaultValue="standard" class="composite-row">
					<For each={COMPOSITE_RADIOS}>
						{(item) => (
							<RadioGroup.Item value={item.value} class="radio-item">
								<RadioGroup.ItemInput />
								<RadioGroup.ItemControl class="radio-circle">
									<RadioGroup.ItemIndicator>•</RadioGroup.ItemIndicator>
								</RadioGroup.ItemControl>
								<RadioGroup.ItemLabel>{item.label}</RadioGroup.ItemLabel>
							</RadioGroup.Item>
						)}
					</For>
				</RadioGroup>
			</section>

			<section class="composite-section composite-row">
				<Select<SelectOption>
					name="region"
					options={COMPOSITE_SELECT_OPTIONS}
					optionValue="value"
					optionTextValue="label"
					defaultValue={COMPOSITE_SELECT_OPTIONS[0]}
					itemComponent={(props) => (
						<Select.Item item={props.item} class="select-item">
							<Select.ItemLabel>{props.item.rawValue.label}</Select.ItemLabel>
						</Select.Item>
					)}
				>
					<Select.HiddenSelect />
					<Select.Trigger
						class="select-trigger"
						aria-label="Region"
						data-testid="composite-select"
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

				<Popover>
					<Popover.Trigger class="btn" data-testid="composite-popover-trigger">
						Info
					</Popover.Trigger>
					<Popover.Portal>
						<Popover.Content
							class="popover-content"
							data-testid="composite-popover-content"
						>
							<Popover.Title>Workspace Info</Popover.Title>
							<Popover.Description>
								Production region details.
							</Popover.Description>
						</Popover.Content>
					</Popover.Portal>
				</Popover>

				<DropdownMenu>
					<DropdownMenu.Trigger
						class="btn"
						data-testid="composite-menu-trigger"
					>
						Actions
					</DropdownMenu.Trigger>
					<DropdownMenu.Portal>
						<DropdownMenu.Content class="menu-content">
							<For each={COMPOSITE_MENU_ITEMS}>
								{(item) => (
									<DropdownMenu.Item class="menu-item">
										{item.label}
									</DropdownMenu.Item>
								)}
							</For>
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu>

				<Dialog modal>
					<Dialog.Trigger class="btn" data-testid="composite-dialog-trigger">
						Edit Profile
					</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Overlay class="dialog-overlay" />
						<div class="dialog-positioner">
							<Dialog.Content class="dialog-content">
								<Dialog.Title class="dialog-title">Edit Profile</Dialog.Title>
								<Dialog.Description class="dialog-description">
									Update workspace display details.
								</Dialog.Description>
								<Dialog.CloseButton class="btn">Close</Dialog.CloseButton>
							</Dialog.Content>
						</div>
					</Dialog.Portal>
				</Dialog>
			</section>

			<section class="composite-section">
				<Collapsible>
					<Collapsible.Trigger
						class="btn"
						data-testid="composite-collapsible-trigger"
					>
						Advanced details
					</Collapsible.Trigger>
					<Collapsible.Content
						class="collapsible-content"
						data-testid="composite-collapsible-content"
					>
						Extended audit and webhook configuration.
					</Collapsible.Content>
				</Collapsible>
			</section>
		</form>
	);
}
