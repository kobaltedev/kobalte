import { Checkbox } from "@base-ui/react/checkbox";
import { Collapsible } from "@base-ui/react/collapsible";
import { Dialog } from "@base-ui/react/dialog";
import { Menu } from "@base-ui/react/menu";
import { Popover } from "@base-ui/react/popover";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Select } from "@base-ui/react/select";
import { Switch } from "@base-ui/react/switch";
import { Tabs } from "@base-ui/react/tabs";
import {
	COMPOSITE_MENU_ITEMS,
	COMPOSITE_RADIOS,
	COMPOSITE_SELECT_OPTIONS,
	COMPOSITE_TABS,
} from "../../../shared/data.ts";

const COMPOSITE_SELECT_MAP = Object.fromEntries(
	COMPOSITE_SELECT_OPTIONS.map((o) => [o.value, o.label]),
);

export function CompositeApp() {
	return (
		<form className="composite-shell" data-testid="composite-root">
			<section className="composite-section">
				<Tabs.Root defaultValue="general">
					<Tabs.List className="tabs-list">
						{COMPOSITE_TABS.map((tab) => (
							<Tabs.Tab
								key={tab.id}
								className="tabs-trigger"
								value={tab.id}
								data-testid={`tab-${tab.id}`}
							>
								{tab.label}
							</Tabs.Tab>
						))}
					</Tabs.List>
					{COMPOSITE_TABS.map((tab) => (
						<Tabs.Panel
							key={tab.id}
							value={tab.id}
							data-testid={`panel-${tab.id}`}
						>
							{tab.content}
						</Tabs.Panel>
					))}
				</Tabs.Root>
			</section>

			<section className="composite-section composite-row">
				<label className="switch-root">
					<Switch.Root
						name="notifications"
						className="switch-control"
						defaultChecked
						data-testid="composite-switch"
					>
						<Switch.Thumb className="switch-thumb" />
					</Switch.Root>
					<span>Enable notifications</span>
				</label>

				<label className="checkbox-root">
					<Checkbox.Root
						name="terms"
						className="checkbox-box"
						data-testid="composite-checkbox"
					>
						<Checkbox.Indicator>✓</Checkbox.Indicator>
					</Checkbox.Root>
					<span>Accept terms</span>
				</label>

				<RadioGroup
					name="tier"
					defaultValue="standard"
					className="composite-row"
				>
					{COMPOSITE_RADIOS.map((item) => (
						<label key={item.value} className="radio-item">
							<Radio.Root value={item.value} className="radio-circle">
								<Radio.Indicator>•</Radio.Indicator>
							</Radio.Root>
							<span>{item.label}</span>
						</label>
					))}
				</RadioGroup>
			</section>

			<section className="composite-section composite-row">
				<Select.Root
					name="region"
					items={COMPOSITE_SELECT_MAP}
					defaultValue={COMPOSITE_SELECT_OPTIONS[0].value}
				>
					<Select.Trigger
						className="select-trigger"
						aria-label="Region"
						data-testid="composite-select"
					>
						<Select.Value />
					</Select.Trigger>
					<Select.Portal>
						<Select.Positioner sideOffset={4}>
							<Select.Popup className="select-content">
								<Select.List className="select-listbox">
									{COMPOSITE_SELECT_OPTIONS.map((opt) => (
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

				<Popover.Root>
					<Popover.Trigger
						className="btn"
						data-testid="composite-popover-trigger"
					>
						Info
					</Popover.Trigger>
					<Popover.Portal>
						<Popover.Positioner sideOffset={4}>
							<Popover.Popup
								className="popover-content"
								data-testid="composite-popover-content"
							>
								<Popover.Title>Workspace Info</Popover.Title>
								<Popover.Description>
									Production region details.
								</Popover.Description>
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>

				<Menu.Root>
					<Menu.Trigger className="btn" data-testid="composite-menu-trigger">
						Actions
					</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner sideOffset={4}>
							<Menu.Popup className="menu-content">
								{COMPOSITE_MENU_ITEMS.map((item) => (
									<Menu.Item key={item.id} className="menu-item">
										{item.label}
									</Menu.Item>
								))}
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>

				<Dialog.Root modal>
					<Dialog.Trigger
						className="btn"
						data-testid="composite-dialog-trigger"
					>
						Edit Profile
					</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Backdrop className="dialog-overlay" />
						<Dialog.Popup className="dialog-content">
							<Dialog.Title className="dialog-title">Edit Profile</Dialog.Title>
							<Dialog.Description className="dialog-description">
								Update workspace display details.
							</Dialog.Description>
							<Dialog.Close className="btn">Close</Dialog.Close>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			</section>

			<section className="composite-section">
				<Collapsible.Root>
					<Collapsible.Trigger
						className="btn"
						data-testid="composite-collapsible-trigger"
					>
						Advanced details
					</Collapsible.Trigger>
					<Collapsible.Panel
						className="collapsible-content"
						data-testid="composite-collapsible-content"
					>
						Extended audit and webhook configuration.
					</Collapsible.Panel>
				</Collapsible.Root>
			</section>
		</form>
	);
}
