import { parseColor } from "@solid-primitives/utils/colors";
import type { JSX } from "@solidjs/web";
import { createUniqueId, Repeat } from "solid-js";

import * as Accordion from "./accordion/index.tsx";
import * as Alert from "./alert/index.tsx";
import * as AlertDialog from "./alert-dialog/index.tsx";
import * as Breadcrumbs from "./breadcrumbs/index.tsx";
import * as Calendar from "./calendar/index.tsx";
import * as Checkbox from "./checkbox/index.tsx";
import * as CheckboxGroup from "./checkbox-group/index.tsx";
import * as Collapsible from "./collapsible/index.tsx";
import { ColorArea } from "./color-area/index.tsx";
import { ColorModeProvider, useColorMode } from "./color-mode/index.tsx";
import { ColorPicker } from "./color-picker/index.tsx";
import { ColorSlider } from "./color-slider/index.tsx";
import { ColorSwatch } from "./color-swatch/index.tsx";
import { ColorSwatchPicker } from "./color-swatch-picker/index.tsx";
import { ColorWheel } from "./color-wheel/index.tsx";
import * as Combobox from "./combobox/index.tsx";
import * as ContextMenu from "./context-menu/index.tsx";
import * as DateField from "./date-field/index.tsx";
import * as DatePicker from "./date-picker/index.tsx";
import * as Dialog from "./dialog/index.tsx";
import * as Drawer from "./drawer/index.tsx";
import * as DropdownMenu from "./dropdown-menu/index.tsx";
import * as FileField from "./file-field/index.tsx";
import * as HoverCard from "./hover-card/index.tsx";
import { useLocale } from "./i18n/index.tsx";
import * as Image from "./image/index.tsx";
import * as Listbox from "./listbox/index.tsx";
import { announce } from "./live-announcer/index.ts";
import * as Menubar from "./menubar/index.tsx";
import * as Meter from "./meter/index.tsx";
import * as NavigationMenu from "./navigation-menu/index.tsx";
import * as NumberField from "./number-field/index.tsx";
import * as OTPField from "./otp-field/index.tsx";
import * as Pagination from "./pagination/index.tsx";
import * as PasswordInput from "./password-input/index.tsx";
import * as Popover from "./popover/index.tsx";
import * as Progress from "./progress/index.tsx";
import * as RadioGroup from "./radio-group/index.tsx";
import * as Rating from "./rating/index.tsx";
import * as Resizable from "./resizable/index.tsx";
import * as SegmentedControl from "./segmented-control/index.tsx";
import * as Select from "./select/index.tsx";
import * as Slider from "./slider/index.tsx";
import * as Steps from "./steps/index.tsx";
import * as Switch from "./switch/index.tsx";
import * as Tabs from "./tabs/index.tsx";
import * as TextField from "./text-field/index.tsx";
import * as TimeField from "./time-field/index.tsx";
import * as Toast from "./toast/index.tsx";
import * as ToggleButton from "./toggle-button/index.tsx";
import * as ToggleGroup from "./toggle-group/index.tsx";
import * as Tooltip from "./tooltip/index.tsx";

function WithTrailingSibling(props: { children: JSX.Element }) {
	const afterId = createUniqueId();
	return (
		<div>
			{props.children}
			<span data-testid="after" id={afterId}>
				after
			</span>
		</div>
	);
}

function ColorModeReadout() {
	const { colorMode } = useColorMode();
	return <span data-testid="color-mode">{colorMode()}</span>;
}

function LocaleReadout() {
	const { locale, direction } = useLocale();
	return (
		<span data-testid="locale">
			{locale()}:{direction()}
		</span>
	);
}

const LISTBOX_OPTIONS = [
	{ key: "1", label: "One", textValue: "One", disabled: false },
	{ key: "2", label: "Two", textValue: "Two", disabled: false },
];

export const HYDRATION_FIXTURES: Record<string, () => JSX.Element> = {
	drawer: () => (
		<WithTrailingSibling>
			<Drawer.Root>
				<Drawer.Trigger data-testid="trigger">Open drawer</Drawer.Trigger>
				<Drawer.Content data-testid="content">
					<Drawer.Title>Drawer title</Drawer.Title>
					<Drawer.CloseButton>Close</Drawer.CloseButton>
				</Drawer.Content>
			</Drawer.Root>
		</WithTrailingSibling>
	),

	otpField: () => (
		<WithTrailingSibling>
			<OTPField.Root maxLength={4}>
				<OTPField.Label>Code</OTPField.Label>
				<OTPField.Input />
			</OTPField.Root>
		</WithTrailingSibling>
	),

	toast: () => (
		<WithTrailingSibling>
			<Toast.Region>
				<Toast.List data-testid="toast-list" />
			</Toast.Region>
		</WithTrailingSibling>
	),

	dateField: () => (
		<WithTrailingSibling>
			<DateField.Root defaultValue={new Date(2024, 0, 15)}>
				<DateField.Label>Date</DateField.Label>
				<DateField.Input>
					{(segment) => <DateField.Segment segment={segment()} />}
				</DateField.Input>
			</DateField.Root>
		</WithTrailingSibling>
	),

	timeField: () => (
		<WithTrailingSibling>
			<TimeField.Root defaultValue={{ hour: 14, minute: 30 }}>
				<TimeField.Label>Time</TimeField.Label>
				<TimeField.Input>
					{(segment) => <TimeField.Segment segment={segment()} />}
				</TimeField.Input>
			</TimeField.Root>
		</WithTrailingSibling>
	),

	calendar: () => (
		<WithTrailingSibling>
			<Calendar.Root
				selectionMode="single"
				defaultFocusedValue={new Date(2024, 0, 15)}
			>
				<Calendar.Header>
					<Calendar.PrevTrigger>Prev</Calendar.PrevTrigger>
					<Calendar.Heading />
					<Calendar.NextTrigger>Next</Calendar.NextTrigger>
				</Calendar.Header>
				<Calendar.Body>
					<Calendar.Grid>
						<Calendar.GridHeader>
							<Calendar.GridHeaderRow>
								{(weekDay) => (
									<Calendar.GridHeaderCell>{weekDay()}</Calendar.GridHeaderCell>
								)}
							</Calendar.GridHeaderRow>
						</Calendar.GridHeader>
						<Calendar.GridBody>
							{(weekIndex) => (
								<Calendar.GridBodyRow weekIndex={weekIndex()}>
									{(date) => (
										<Calendar.GridBodyCell date={date()!}>
											<Calendar.GridBodyCellTrigger />
										</Calendar.GridBodyCell>
									)}
								</Calendar.GridBodyRow>
							)}
						</Calendar.GridBody>
					</Calendar.Grid>
				</Calendar.Body>
			</Calendar.Root>
		</WithTrailingSibling>
	),

	calendarToday: () => (
		<WithTrailingSibling>
			<Calendar.Root selectionMode="single" defaultFocusedValue={new Date()}>
				<Calendar.Body>
					<Calendar.Grid>
						<Calendar.GridBody>
							{(weekIndex) => (
								<Calendar.GridBodyRow weekIndex={weekIndex()}>
									{(date) => (
										<Calendar.GridBodyCell date={date()!}>
											<Calendar.GridBodyCellTrigger />
										</Calendar.GridBodyCell>
									)}
								</Calendar.GridBodyRow>
							)}
						</Calendar.GridBody>
					</Calendar.Grid>
				</Calendar.Body>
			</Calendar.Root>
		</WithTrailingSibling>
	),

	colorMode: () => (
		<WithTrailingSibling>
			<ColorModeProvider initialColorMode="light">
				<ColorModeReadout />
			</ColorModeProvider>
		</WithTrailingSibling>
	),

	i18nDefaultLocale: () => (
		<WithTrailingSibling>
			<LocaleReadout />
		</WithTrailingSibling>
	),

	dropdownMenuOpen: () => (
		<WithTrailingSibling>
			<DropdownMenu.Root defaultOpen>
				<DropdownMenu.Trigger>Menu</DropdownMenu.Trigger>
				<DropdownMenu.Content>
					<DropdownMenu.Item>One</DropdownMenu.Item>
					<DropdownMenu.Item>Two</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</WithTrailingSibling>
	),

	textField: () => (
		<WithTrailingSibling>
			<TextField.Root validationState="invalid">
				<TextField.Label>Email</TextField.Label>
				<TextField.Input />
				<TextField.Description>Enter email</TextField.Description>
				<TextField.ErrorMessage>Required</TextField.ErrorMessage>
			</TextField.Root>
		</WithTrailingSibling>
	),

	select: () => (
		<WithTrailingSibling>
			<Select.Root
				options={["Apple", "Banana"]}
				defaultValue="Apple"
				itemComponent={(props) => (
					<Select.Item item={props.item}>
						<Select.ItemLabel>{props.item.rawValue}</Select.ItemLabel>
					</Select.Item>
				)}
			>
				<Select.Trigger>
					<Select.Value<string>>
						{(state) => state.selectedOption()}
					</Select.Value>
				</Select.Trigger>
				<Select.Content>
					<Select.Listbox />
				</Select.Content>
			</Select.Root>
		</WithTrailingSibling>
	),

	tabs: () => (
		<WithTrailingSibling>
			<Tabs.Root defaultValue="a">
				<Tabs.List>
					<Tabs.Trigger value="a">A</Tabs.Trigger>
					<Tabs.Trigger value="b">B</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="a">Panel A</Tabs.Content>
				<Tabs.Content value="b">Panel B</Tabs.Content>
			</Tabs.Root>
		</WithTrailingSibling>
	),

	accordion: () => (
		<WithTrailingSibling>
			<Accordion.Root defaultValue={["one"]}>
				<Accordion.Item value="one">
					<Accordion.Header>
						<Accordion.Trigger>One</Accordion.Trigger>
					</Accordion.Header>
					<Accordion.Content>Content one</Accordion.Content>
				</Accordion.Item>
			</Accordion.Root>
		</WithTrailingSibling>
	),

	checkbox: () => (
		<WithTrailingSibling>
			<Checkbox.Root defaultChecked>
				<Checkbox.Input />
				<Checkbox.Control />
				<Checkbox.Label>Accept</Checkbox.Label>
			</Checkbox.Root>
		</WithTrailingSibling>
	),

	listbox: () => (
		<WithTrailingSibling>
			<Listbox.Root
				options={LISTBOX_OPTIONS}
				optionValue="key"
				optionTextValue="textValue"
				optionDisabled="disabled"
				selectionMode="single"
				renderItem={(item) => (
					<Listbox.Item item={item}>
						<Listbox.ItemLabel>{item.rawValue.label}</Listbox.ItemLabel>
					</Listbox.Item>
				)}
			/>
		</WithTrailingSibling>
	),

	resizable: () => (
		<WithTrailingSibling>
			<Resizable.Root>
				<Resizable.Panel initialSize={0.5}>Left</Resizable.Panel>
				<Resizable.Handle />
				<Resizable.Panel initialSize={0.5}>Right</Resizable.Panel>
			</Resizable.Root>
		</WithTrailingSibling>
	),

	dialog: () => (
		<WithTrailingSibling>
			<Dialog.Root>
				<Dialog.Trigger>Open dialog</Dialog.Trigger>
				<Dialog.Content>
					<Dialog.Title>Dialog</Dialog.Title>
				</Dialog.Content>
			</Dialog.Root>
		</WithTrailingSibling>
	),

	popover: () => (
		<WithTrailingSibling>
			<Popover.Root>
				<Popover.Trigger>Open popover</Popover.Trigger>
				<Popover.Content>Popover body</Popover.Content>
			</Popover.Root>
		</WithTrailingSibling>
	),

	liveAnnouncer: () => {
		announce("Hello from SSR");
		return (
			<WithTrailingSibling>
				<div>announcer-safe</div>
			</WithTrailingSibling>
		);
	},

	alert: () => (
		<WithTrailingSibling>
			<Alert.Root>Notice</Alert.Root>
		</WithTrailingSibling>
	),

	alertDialog: () => (
		<WithTrailingSibling>
			<AlertDialog.Root>
				<AlertDialog.Trigger>Delete</AlertDialog.Trigger>
				<AlertDialog.Content>
					<AlertDialog.Title>Confirm</AlertDialog.Title>
				</AlertDialog.Content>
			</AlertDialog.Root>
		</WithTrailingSibling>
	),

	breadcrumbs: () => (
		<WithTrailingSibling>
			<Breadcrumbs.Root>
				<ol>
					<li>
						<Breadcrumbs.Link href="/">Home</Breadcrumbs.Link>
						<Breadcrumbs.Separator />
					</li>
					<li>
						<Breadcrumbs.Link current>Settings</Breadcrumbs.Link>
					</li>
				</ol>
			</Breadcrumbs.Root>
		</WithTrailingSibling>
	),

	checkboxGroup: () => (
		<WithTrailingSibling>
			<CheckboxGroup.Root
				name="fruits"
				allValues={["a", "b"]}
				defaultValue={["a"]}
			>
				<CheckboxGroup.Label>Fruits</CheckboxGroup.Label>
				<Checkbox.Root value="a">
					<Checkbox.Input />
					<Checkbox.Control />
					<Checkbox.Label>Apple</Checkbox.Label>
				</Checkbox.Root>
				<Checkbox.Root value="b">
					<Checkbox.Input />
					<Checkbox.Control />
					<Checkbox.Label>Banana</Checkbox.Label>
				</Checkbox.Root>
			</CheckboxGroup.Root>
		</WithTrailingSibling>
	),

	collapsible: () => (
		<WithTrailingSibling>
			<Collapsible.Root defaultOpen>
				<Collapsible.Trigger>Toggle</Collapsible.Trigger>
				<Collapsible.Content>Hidden body</Collapsible.Content>
			</Collapsible.Root>
		</WithTrailingSibling>
	),

	colorPicker: () => (
		<WithTrailingSibling>
			<ColorPicker name="fill" defaultValue={parseColor("hsb(0, 100%, 100%)")}>
				<ColorPicker.Label>Fill</ColorPicker.Label>
				<ColorPicker.Trigger>
					<ColorPicker.ValueSwatch />
				</ColorPicker.Trigger>
				<ColorPicker.ValueText />
				<ColorPicker.HiddenInput />
				<ColorArea>
					<ColorArea.Background />
					<ColorArea.Thumb>
						<ColorArea.HiddenInputX />
						<ColorArea.HiddenInputY />
					</ColorArea.Thumb>
				</ColorArea>
				<ColorSlider channel="hue">
					<ColorSlider.Track>
						<ColorSlider.Thumb>
							<ColorSlider.Input />
						</ColorSlider.Thumb>
					</ColorSlider.Track>
				</ColorSlider>
			</ColorPicker>
		</WithTrailingSibling>
	),

	colorSwatchPicker: () => (
		<WithTrailingSibling>
			<ColorSwatchPicker
				aria-label="Colors"
				defaultValue={parseColor("#ff0000")}
			>
				<ColorSwatchPicker.Item value="#ff0000">
					<ColorSwatch />
				</ColorSwatchPicker.Item>
				<ColorSwatchPicker.Item value="#00ff00">
					<ColorSwatch />
				</ColorSwatchPicker.Item>
			</ColorSwatchPicker>
		</WithTrailingSibling>
	),

	combobox: () => (
		<WithTrailingSibling>
			<Combobox.Root
				options={["Apple", "Banana"]}
				defaultValue="Apple"
				itemComponent={(props) => (
					<Combobox.Item item={props.item}>
						<Combobox.ItemLabel>{props.item.rawValue}</Combobox.ItemLabel>
					</Combobox.Item>
				)}
			>
				<Combobox.Control>
					<Combobox.Input />
					<Combobox.Trigger>Open</Combobox.Trigger>
				</Combobox.Control>
				<Combobox.Content>
					<Combobox.Listbox />
				</Combobox.Content>
			</Combobox.Root>
		</WithTrailingSibling>
	),

	contextMenu: () => (
		<WithTrailingSibling>
			<ContextMenu.Root>
				<ContextMenu.Trigger>Right click</ContextMenu.Trigger>
				<ContextMenu.Content>
					<ContextMenu.Item>Action</ContextMenu.Item>
				</ContextMenu.Content>
			</ContextMenu.Root>
		</WithTrailingSibling>
	),

	datePicker: () => (
		<WithTrailingSibling>
			<DatePicker.Root
				selectionMode="single"
				defaultValue={new Date(2024, 0, 15)}
			>
				<DatePicker.Trigger>
					<DatePicker.Value>Pick</DatePicker.Value>
				</DatePicker.Trigger>
				<DatePicker.Portal>
					<DatePicker.Content>
						<DatePicker.Calendar />
					</DatePicker.Content>
				</DatePicker.Portal>
			</DatePicker.Root>
		</WithTrailingSibling>
	),

	fileField: () => (
		<WithTrailingSibling>
			<FileField.Root>
				<FileField.Label>Documents</FileField.Label>
				<FileField.Dropzone>Drop</FileField.Dropzone>
				<FileField.HiddenInput />
			</FileField.Root>
		</WithTrailingSibling>
	),

	hoverCard: () => (
		<WithTrailingSibling>
			<HoverCard.Root>
				<HoverCard.Trigger>Hover</HoverCard.Trigger>
				<HoverCard.Content>Details</HoverCard.Content>
			</HoverCard.Root>
		</WithTrailingSibling>
	),

	image: () => (
		<WithTrailingSibling>
			<Image.Root>
				<Image.Img src="https://example.com/a.png" alt="Example" />
				<Image.Fallback>FB</Image.Fallback>
			</Image.Root>
		</WithTrailingSibling>
	),

	menubar: () => (
		<WithTrailingSibling>
			<Menubar.Root>
				<Menubar.Menu value="file">
					<Menubar.Trigger>File</Menubar.Trigger>
					<Menubar.Portal>
						<Menubar.Content>
							<Menubar.Item>New</Menubar.Item>
						</Menubar.Content>
					</Menubar.Portal>
				</Menubar.Menu>
			</Menubar.Root>
		</WithTrailingSibling>
	),

	valueDisplayLabels: () => (
		<WithTrailingSibling>
			<Slider.Root
				defaultValue={[20]}
				getDisplayLabel={({ values }) => <strong>{values[0]}</strong>}
			>
				<Slider.ValueLabel />
			</Slider.Root>
			<Meter.Root
				value={30}
				getDisplayLabel={({ value }) => <strong>{value}</strong>}
			>
				<Meter.ValueLabel />
			</Meter.Root>
			<Progress.Root
				value={40}
				getDisplayLabel={({ value }) => <strong>{value}</strong>}
			>
				<Progress.ValueLabel />
			</Progress.Root>
			<ColorSlider
				channel="hue"
				defaultValue={parseColor("hsl(50, 100%, 50%)")}
				getDisplayLabel={(color) => (
					<strong>{color.getChannelValue("hue")}</strong>
				)}
			>
				<ColorSlider.ValueLabel />
			</ColorSlider>
			<ColorWheel
				defaultValue={parseColor("hsl(60, 100%, 50%)")}
				getDisplayLabel={(color) => (
					<strong>{color.getChannelValue("hue")}</strong>
				)}
			>
				<ColorWheel.ValueLabel />
			</ColorWheel>
		</WithTrailingSibling>
	),

	meter: () => (
		<WithTrailingSibling>
			<Meter.Root value={50} minValue={0} maxValue={100}>
				<Meter.Label>Usage</Meter.Label>
				<Meter.ValueLabel />
				<Meter.Track>
					<Meter.Fill />
				</Meter.Track>
			</Meter.Root>
		</WithTrailingSibling>
	),

	navigationMenu: () => (
		<WithTrailingSibling>
			<NavigationMenu.Root>
				<NavigationMenu.Menu value="learn">
					<NavigationMenu.Trigger>Learn</NavigationMenu.Trigger>
					<NavigationMenu.Portal>
						<NavigationMenu.Content>Docs</NavigationMenu.Content>
					</NavigationMenu.Portal>
				</NavigationMenu.Menu>
				<NavigationMenu.Viewport />
			</NavigationMenu.Root>
		</WithTrailingSibling>
	),

	numberField: () => (
		<WithTrailingSibling>
			<NumberField.Root defaultValue={42}>
				<NumberField.Label>Quantity</NumberField.Label>
				<NumberField.Input />
				<NumberField.IncrementTrigger>+</NumberField.IncrementTrigger>
				<NumberField.DecrementTrigger>-</NumberField.DecrementTrigger>
			</NumberField.Root>
		</WithTrailingSibling>
	),

	pagination: () => (
		<WithTrailingSibling>
			<Pagination.Root
				count={5}
				itemComponent={(props) => (
					<Pagination.Item page={props.page}>{props.page}</Pagination.Item>
				)}
				ellipsisComponent={() => <Pagination.Ellipsis>...</Pagination.Ellipsis>}
			>
				<Pagination.Previous>Prev</Pagination.Previous>
				<Pagination.Items />
				<Pagination.Next>Next</Pagination.Next>
			</Pagination.Root>
		</WithTrailingSibling>
	),

	passwordInput: () => (
		<WithTrailingSibling>
			<PasswordInput.Root>
				<PasswordInput.Label>Password</PasswordInput.Label>
				<PasswordInput.Input />
				<PasswordInput.VisibilityTrigger>Show</PasswordInput.VisibilityTrigger>
			</PasswordInput.Root>
		</WithTrailingSibling>
	),

	progress: () => (
		<WithTrailingSibling>
			<Progress.Root value={60}>
				<Progress.Label>Progress</Progress.Label>
				<Progress.ValueLabel />
				<Progress.Track>
					<Progress.Fill />
				</Progress.Track>
			</Progress.Root>
		</WithTrailingSibling>
	),

	radioGroup: () => (
		<WithTrailingSibling>
			<RadioGroup.Root defaultValue="a">
				<RadioGroup.Label>Choice</RadioGroup.Label>
				<RadioGroup.Item value="a">
					<RadioGroup.ItemInput />
					<RadioGroup.ItemControl />
					<RadioGroup.ItemLabel>A</RadioGroup.ItemLabel>
				</RadioGroup.Item>
			</RadioGroup.Root>
		</WithTrailingSibling>
	),

	rating: () => (
		<WithTrailingSibling>
			<Rating.Root defaultValue={2}>
				<Rating.Label>Stars</Rating.Label>
				<Rating.Control>
					<Repeat count={3}>
						{() => (
							<Rating.Item>
								<Rating.ItemControl />
								<Rating.ItemLabel>Star</Rating.ItemLabel>
							</Rating.Item>
						)}
					</Repeat>
				</Rating.Control>
			</Rating.Root>
		</WithTrailingSibling>
	),

	segmentedControl: () => (
		<WithTrailingSibling>
			<SegmentedControl.Root defaultValue="a">
				<SegmentedControl.Label>View</SegmentedControl.Label>
				<SegmentedControl.Indicator />
				<SegmentedControl.Item value="a">
					<SegmentedControl.ItemInput />
					<SegmentedControl.ItemControl />
					<SegmentedControl.ItemLabel>Grid</SegmentedControl.ItemLabel>
				</SegmentedControl.Item>
			</SegmentedControl.Root>
		</WithTrailingSibling>
	),

	slider: () => (
		<WithTrailingSibling>
			<Slider.Root defaultValue={[25]}>
				<Slider.Label>Volume</Slider.Label>
				<Slider.Track>
					<Slider.Fill />
					<Slider.Thumb>
						<Slider.Input />
					</Slider.Thumb>
				</Slider.Track>
			</Slider.Root>
		</WithTrailingSibling>
	),

	steps: () => (
		<WithTrailingSibling>
			<Steps.Root count={2}>
				<Steps.List>
					<Steps.Item index={0}>
						<Steps.Trigger>
							<Steps.Indicator>1</Steps.Indicator>
						</Steps.Trigger>
						<Steps.Separator />
					</Steps.Item>
					<Steps.Item index={1}>
						<Steps.Trigger>
							<Steps.Indicator>2</Steps.Indicator>
						</Steps.Trigger>
					</Steps.Item>
				</Steps.List>
				<Steps.Content index={0}>Step 1</Steps.Content>
				<Steps.Content index={1}>Step 2</Steps.Content>
			</Steps.Root>
		</WithTrailingSibling>
	),

	switch: () => (
		<WithTrailingSibling>
			<Switch.Root defaultChecked>
				<Switch.Input />
				<Switch.Control>
					<Switch.Thumb />
				</Switch.Control>
				<Switch.Label>Notifications</Switch.Label>
			</Switch.Root>
		</WithTrailingSibling>
	),

	toggleButton: () => (
		<WithTrailingSibling>
			<ToggleButton.Root defaultPressed>Mute</ToggleButton.Root>
		</WithTrailingSibling>
	),

	toggleGroup: () => (
		<WithTrailingSibling>
			<ToggleGroup.Root defaultValue="left">
				<ToggleGroup.Item value="left">Left</ToggleGroup.Item>
				<ToggleGroup.Item value="right">Right</ToggleGroup.Item>
			</ToggleGroup.Root>
		</WithTrailingSibling>
	),

	tooltip: () => (
		<WithTrailingSibling>
			<Tooltip.Root>
				<Tooltip.Trigger>Info</Tooltip.Trigger>
				<Tooltip.Content>Helpful hint</Tooltip.Content>
			</Tooltip.Root>
		</WithTrailingSibling>
	),
};
