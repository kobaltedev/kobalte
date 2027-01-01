import {
	Checkbox,
	Collapsible,
	Dialog,
	DropdownMenu,
	Popover,
	RadioGroup,
	Select,
	Switch,
	Tabs,
} from "radix-ui";
import {
	COMPOSITE_MENU_ITEMS,
	COMPOSITE_RADIOS,
	COMPOSITE_SELECT_OPTIONS,
	COMPOSITE_TABS,
} from "../../../shared/data.ts";

export function CompositeApp() {
	return (
		<form className="composite-shell" data-testid="composite-root">
			<section className="composite-section">
				<Tabs.Root defaultValue="general">
					<Tabs.List className="tabs-list">
						{COMPOSITE_TABS.map((tab) => (
							<Tabs.Trigger
								key={tab.id}
								className="tabs-trigger"
								value={tab.id}
								data-testid={`tab-${tab.id}`}
							>
								{tab.label}
							</Tabs.Trigger>
						))}
					</Tabs.List>
					{COMPOSITE_TABS.map((tab) => (
						<Tabs.Content
							key={tab.id}
							value={tab.id}
							data-testid={`panel-${tab.id}`}
						>
							{tab.content}
						</Tabs.Content>
					))}
				</Tabs.Root>
			</section>

			<section className="composite-section composite-row">
				<div className="switch-root">
					<Switch.Root
						id="comp-switch"
						name="notifications"
						className="switch-control"
						defaultChecked
						data-testid="composite-switch"
					>
						<Switch.Thumb className="switch-thumb" />
					</Switch.Root>
					<label htmlFor="comp-switch">Enable notifications</label>
				</div>

				<div className="checkbox-root">
					<Checkbox.Root
						id="comp-checkbox"
						name="terms"
						className="checkbox-box"
						data-testid="composite-checkbox"
					>
						<Checkbox.Indicator>✓</Checkbox.Indicator>
					</Checkbox.Root>
					<label htmlFor="comp-checkbox">Accept terms</label>
				</div>

				<RadioGroup.Root
					name="tier"
					defaultValue="standard"
					className="composite-row"
				>
					{COMPOSITE_RADIOS.map((item) => (
						<div key={item.value} className="radio-item">
							<RadioGroup.Item
								id={`radio-${item.value}`}
								value={item.value}
								className="radio-circle"
							>
								<RadioGroup.Indicator>•</RadioGroup.Indicator>
							</RadioGroup.Item>
							<label htmlFor={`radio-${item.value}`}>{item.label}</label>
						</div>
					))}
				</RadioGroup.Root>
			</section>

			<section className="composite-section composite-row">
				<Select.Root
					name="region"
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
						<Select.Content className="select-content" position="popper">
							<Select.Viewport className="select-listbox">
								{COMPOSITE_SELECT_OPTIONS.map((opt) => (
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

				<Popover.Root>
					<Popover.Trigger
						className="btn"
						data-testid="composite-popover-trigger"
					>
						Info
					</Popover.Trigger>
					<Popover.Portal>
						<Popover.Content
							className="popover-content"
							data-testid="composite-popover-content"
						>
							<div>Workspace Info</div>
							<p>Production region details.</p>
						</Popover.Content>
					</Popover.Portal>
				</Popover.Root>

				<DropdownMenu.Root>
					<DropdownMenu.Trigger
						className="btn"
						data-testid="composite-menu-trigger"
					>
						Actions
					</DropdownMenu.Trigger>
					<DropdownMenu.Portal>
						<DropdownMenu.Content className="menu-content">
							{COMPOSITE_MENU_ITEMS.map((item) => (
								<DropdownMenu.Item key={item.id} className="menu-item">
									{item.label}
								</DropdownMenu.Item>
							))}
						</DropdownMenu.Content>
					</DropdownMenu.Portal>
				</DropdownMenu.Root>

				<Dialog.Root modal>
					<Dialog.Trigger
						className="btn"
						data-testid="composite-dialog-trigger"
					>
						Edit Profile
					</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Overlay className="dialog-overlay" />
						<Dialog.Content className="dialog-content">
							<Dialog.Title className="dialog-title">Edit Profile</Dialog.Title>
							<Dialog.Description className="dialog-description">
								Update workspace display details.
							</Dialog.Description>
							<Dialog.Close className="btn">Close</Dialog.Close>
						</Dialog.Content>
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
					<Collapsible.Content
						className="collapsible-content"
						data-testid="composite-collapsible-content"
					>
						Extended audit and webhook configuration.
					</Collapsible.Content>
				</Collapsible.Root>
			</section>
		</form>
	);
}
