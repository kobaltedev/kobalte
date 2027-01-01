import {
	Checkbox,
	Description,
	Dialog,
	DialogBackdrop,
	DialogPanel,
	DialogTitle,
	Disclosure,
	DisclosureButton,
	DisclosurePanel,
	Field,
	Label,
	Listbox,
	ListboxButton,
	ListboxOption,
	ListboxOptions,
	Menu,
	MenuButton,
	MenuItem,
	MenuItems,
	Popover,
	PopoverButton,
	PopoverPanel,
	Radio,
	RadioGroup,
	Switch,
	Tab,
	TabGroup,
	TabList,
	TabPanel,
	TabPanels,
} from "@headlessui/react";
import { useState } from "react";
import {
	COMPOSITE_MENU_ITEMS,
	COMPOSITE_RADIOS,
	COMPOSITE_SELECT_OPTIONS,
	COMPOSITE_TABS,
	type SelectOption,
} from "../../../shared/data.ts";

export function CompositeApp() {
	const [region, setRegion] = useState<SelectOption>(
		COMPOSITE_SELECT_OPTIONS[0],
	);
	const [tier, setTier] = useState<string>("standard");
	const [dialogOpen, setDialogOpen] = useState(false);

	return (
		<form className="composite-shell" data-testid="composite-root">
			<section className="composite-section">
				<TabGroup defaultIndex={0}>
					<TabList className="tabs-list">
						{COMPOSITE_TABS.map((tab) => (
							<Tab
								key={tab.id}
								className="tabs-trigger"
								data-testid={`tab-${tab.id}`}
							>
								{tab.label}
							</Tab>
						))}
					</TabList>
					<TabPanels>
						{COMPOSITE_TABS.map((tab) => (
							<TabPanel key={tab.id} data-testid={`panel-${tab.id}`}>
								{tab.content}
							</TabPanel>
						))}
					</TabPanels>
				</TabGroup>
			</section>

			<section className="composite-section composite-row">
				<Field className="switch-root">
					<Switch
						name="notifications"
						defaultChecked
						className="switch-control"
						data-testid="composite-switch"
					>
						<span className="switch-thumb" />
					</Switch>
					<Label>Enable notifications</Label>
				</Field>

				<Field className="checkbox-root">
					<Checkbox
						name="terms"
						className="checkbox-box"
						data-testid="composite-checkbox"
					>
						{({ checked }) => (checked ? "✓" : null)}
					</Checkbox>
					<Label>Accept terms</Label>
				</Field>

				<RadioGroup
					name="tier"
					value={tier}
					onChange={setTier}
					className="composite-row"
				>
					{COMPOSITE_RADIOS.map((item) => (
						<Field key={item.value} className="radio-item">
							<Radio value={item.value} className="radio-circle">
								{({ checked }) => (checked ? "•" : null)}
							</Radio>
							<Label>{item.label}</Label>
						</Field>
					))}
				</RadioGroup>
			</section>

			<section className="composite-section composite-row">
				<Listbox name="region" value={region} onChange={setRegion}>
					<ListboxButton
						className="select-trigger"
						aria-label="Region"
						data-testid="composite-select"
					>
						{region.label}
					</ListboxButton>
					<ListboxOptions
						anchor="bottom start"
						className="select-content select-listbox"
					>
						{COMPOSITE_SELECT_OPTIONS.map((opt) => (
							<ListboxOption
								key={opt.value}
								value={opt}
								className="select-item"
							>
								{opt.label}
							</ListboxOption>
						))}
					</ListboxOptions>
				</Listbox>

				<Popover>
					<PopoverButton
						className="btn"
						data-testid="composite-popover-trigger"
					>
						Info
					</PopoverButton>
					<PopoverPanel
						anchor="bottom start"
						className="popover-content"
						data-testid="composite-popover-content"
					>
						<div>Workspace Info</div>
						<p>Production region details.</p>
					</PopoverPanel>
				</Popover>

				<Menu>
					<MenuButton className="btn" data-testid="composite-menu-trigger">
						Actions
					</MenuButton>
					<MenuItems anchor="bottom start" className="menu-content menu-list">
						{COMPOSITE_MENU_ITEMS.map((item) => (
							<MenuItem key={item.id}>
								<button type="button" className="menu-item">
									{item.label}
								</button>
							</MenuItem>
						))}
					</MenuItems>
				</Menu>

				<button
					type="button"
					className="btn"
					data-testid="composite-dialog-trigger"
					onClick={() => setDialogOpen(true)}
				>
					Edit Profile
				</button>
				<Dialog
					open={dialogOpen}
					onClose={setDialogOpen}
					className="dialog-positioner"
				>
					<DialogBackdrop className="dialog-overlay" />
					<DialogPanel className="dialog-content">
						<DialogTitle className="dialog-title">Edit Profile</DialogTitle>
						<Description className="dialog-description">
							Update workspace display details.
						</Description>
						<button
							type="button"
							className="btn"
							onClick={() => setDialogOpen(false)}
						>
							Close
						</button>
					</DialogPanel>
				</Dialog>
			</section>

			<section className="composite-section">
				<Disclosure>
					<DisclosureButton
						className="btn"
						data-testid="composite-collapsible-trigger"
					>
						Advanced details
					</DisclosureButton>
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
