import {
	Button,
	Checkbox,
	Dialog,
	DialogTrigger,
	Disclosure,
	DisclosurePanel,
	Heading,
	ListBox,
	ListBoxItem,
	Menu,
	MenuItem,
	MenuTrigger,
	Modal,
	ModalOverlay,
	Popover,
	Radio,
	RadioGroup,
	Select,
	SelectValue,
	Switch,
	Tab,
	TabList,
	TabPanel,
	Tabs,
} from "react-aria-components";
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
				<Tabs defaultSelectedKey="general">
					<TabList className="tabs-list" aria-label="Settings">
						{COMPOSITE_TABS.map((tab) => (
							<Tab
								key={tab.id}
								id={tab.id}
								className="tabs-trigger"
								data-testid={`tab-${tab.id}`}
							>
								{tab.label}
							</Tab>
						))}
					</TabList>
					{COMPOSITE_TABS.map((tab) => (
						<TabPanel key={tab.id} id={tab.id} data-testid={`panel-${tab.id}`}>
							{tab.content}
						</TabPanel>
					))}
				</Tabs>
			</section>

			<section className="composite-section composite-row">
				<Switch name="notifications" className="switch-root" defaultSelected>
					{({ isSelected }) => (
						<>
							<span
								className="switch-control"
								data-selected={isSelected || undefined}
								data-testid="composite-switch"
							>
								<span className="switch-thumb" />
							</span>
							<span>Enable notifications</span>
						</>
					)}
				</Switch>

				<Checkbox name="terms" className="checkbox-root">
					{({ isSelected }) => (
						<>
							<span
								className="checkbox-box"
								data-checked={isSelected || undefined}
								data-testid="composite-checkbox"
							>
								{isSelected ? "✓" : null}
							</span>
							<span>Accept terms</span>
						</>
					)}
				</Checkbox>

				<RadioGroup
					name="tier"
					aria-label="Tier"
					defaultValue="standard"
					className="composite-row"
				>
					{COMPOSITE_RADIOS.map((item) => (
						<Radio key={item.value} value={item.value} className="radio-item">
							{({ isSelected }) => (
								<>
									<span
										className="radio-circle"
										data-checked={isSelected || undefined}
									>
										{isSelected ? "•" : null}
									</span>
									<span>{item.label}</span>
								</>
							)}
						</Radio>
					))}
				</RadioGroup>
			</section>

			<section className="composite-section composite-row">
				<Select
					name="region"
					aria-label="Region"
					defaultSelectedKey={COMPOSITE_SELECT_OPTIONS[0].value}
				>
					<Button className="select-trigger" data-testid="composite-select">
						<SelectValue />
					</Button>
					<Popover className="select-content" maxHeight={280}>
						<ListBox
							className="select-listbox"
							items={COMPOSITE_SELECT_OPTIONS}
						>
							{(item) => (
								<ListBoxItem id={item.value} className="select-item">
									{item.label}
								</ListBoxItem>
							)}
						</ListBox>
					</Popover>
				</Select>

				<DialogTrigger>
					<Button className="btn" data-testid="composite-popover-trigger">
						Info
					</Button>
					<Popover
						className="popover-content"
						data-testid="composite-popover-content"
					>
						<Dialog>
							<div>Workspace Info</div>
							<p>Production region details.</p>
						</Dialog>
					</Popover>
				</DialogTrigger>

				<MenuTrigger>
					<Button className="btn" data-testid="composite-menu-trigger">
						Actions
					</Button>
					<Popover className="menu-content">
						<Menu className="menu-list">
							{COMPOSITE_MENU_ITEMS.map((item) => (
								<MenuItem key={item.id} id={item.id} className="menu-item">
									{item.label}
								</MenuItem>
							))}
						</Menu>
					</Popover>
				</MenuTrigger>

				<DialogTrigger>
					<Button className="btn" data-testid="composite-dialog-trigger">
						Edit Profile
					</Button>
					<ModalOverlay
						isDismissable
						className="dialog-overlay dialog-positioner"
					>
						<Modal className="dialog-content">
							<Dialog>
								{({ close }) => (
									<>
										<Heading slot="title" className="dialog-title">
											Edit Profile
										</Heading>
										<p className="dialog-description">
											Update workspace display details.
										</p>
										<Button className="btn" onPress={close}>
											Close
										</Button>
									</>
								)}
							</Dialog>
						</Modal>
					</ModalOverlay>
				</DialogTrigger>
			</section>

			<section className="composite-section">
				<Disclosure>
					<Button
						slot="trigger"
						className="btn"
						data-testid="composite-collapsible-trigger"
					>
						Advanced details
					</Button>
					<DisclosurePanel
						className="collapsible-content"
						data-testid="composite-collapsible-content"
					>
						Extended audit and webhook configuration.
					</DisclosurePanel>
				</Disclosure>
			</section>
		</form>
	);
}
