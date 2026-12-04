import { Calendar } from "@kobalte/core/calendar";
import {
	DateRangeField,
	type RangeValue,
	useDateRangeFieldContext,
} from "@kobalte/core/date-range-field";
import { I18nProvider } from "@kobalte/core/i18n";
import { Popover } from "@kobalte/core/popover";
import { createSignal, Show } from "solid-js";
import calendarStyle from "./calendar.module.css";
import style from "./date-range-field.module.css";

type DateRange = RangeValue<Date>;

export function BasicExample() {
	return (
		<DateRangeField class={style["date-range-field"]}>
			<DateRangeField.Label class={style["date-range-field__label"]}>
				Trip dates
			</DateRangeField.Label>
			<div class={style["date-range-field__control"]}>
				<DateRangeField.Input
					type="start"
					class={style["date-range-field__input"]}
				>
					{(segment) => (
						<DateRangeField.Segment
							class={style["date-range-field__segment"]}
							segment={segment()}
						/>
					)}
				</DateRangeField.Input>
				<DateRangeField.Separator
					class={style["date-range-field__separator"]}
				/>
				<DateRangeField.Input
					type="end"
					class={style["date-range-field__input"]}
				>
					{(segment) => (
						<DateRangeField.Segment
							class={style["date-range-field__segment"]}
							segment={segment()}
						/>
					)}
				</DateRangeField.Input>
			</div>
		</DateRangeField>
	);
}

/** The two inputs and separator, shared by the examples below. */
function RangeInputs() {
	return (
		<div class={style["date-range-field__control"]}>
			<DateRangeField.Input
				type="start"
				class={style["date-range-field__input"]}
			>
				{(segment) => (
					<DateRangeField.Segment
						class={style["date-range-field__segment"]}
						segment={segment()}
					/>
				)}
			</DateRangeField.Input>
			<DateRangeField.Separator class={style["date-range-field__separator"]} />
			<DateRangeField.Input type="end" class={style["date-range-field__input"]}>
				{(segment) => (
					<DateRangeField.Segment
						class={style["date-range-field__segment"]}
						segment={segment()}
					/>
				)}
			</DateRangeField.Input>
		</div>
	);
}

export function DefaultValueExample() {
	return (
		<DateRangeField
			class={style["date-range-field"]}
			defaultValue={{ start: new Date(2025, 0, 1), end: new Date(2025, 0, 5) }}
		>
			<DateRangeField.Label class={style["date-range-field__label"]}>
				Trip dates
			</DateRangeField.Label>
			<RangeInputs />
		</DateRangeField>
	);
}

export function ControlledValueExample() {
	const [value, setValue] = createSignal<DateRange | null>({
		start: new Date(2025, 0, 1),
		end: new Date(2025, 0, 5),
	});

	return (
		<>
			<DateRangeField
				class={style["date-range-field"]}
				value={value()}
				onChange={setValue}
			>
				<DateRangeField.Label class={style["date-range-field__label"]}>
					Trip dates
				</DateRangeField.Label>
				<RangeInputs />
			</DateRangeField>
			<p class={style["date-range-field__output"]}>
				Selected range:{" "}
				<Show when={value()} fallback="--">
					{(range) =>
						`${range().start.toLocaleDateString()} – ${range().end.toLocaleDateString()}`
					}
				</Show>
			</p>
		</>
	);
}

/** Names the check that failed, read from `validity` on the context. */
function RangeErrorMessage() {
	const context = useDateRangeFieldContext();

	return (
		<DateRangeField.ErrorMessage
			class={style["date-range-field__error-message"]}
		>
			{context.validity().badRange
				? "The end date is before the start date."
				: context.validity().unavailable
					? "The office is closed on weekends."
					: "Select dates in 2025."}
		</DateRangeField.ErrorMessage>
	);
}

export function MinMaxExample() {
	return (
		<DateRangeField
			class={style["date-range-field"]}
			minValue={new Date(2025, 0, 1)}
			maxValue={new Date(2025, 11, 31)}
			defaultValue={{
				start: new Date(2024, 11, 30),
				end: new Date(2025, 0, 2),
			}}
		>
			<DateRangeField.Label class={style["date-range-field__label"]}>
				Trip dates
			</DateRangeField.Label>
			<RangeInputs />
			<RangeErrorMessage />
		</DateRangeField>
	);
}

const isWeekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

export function UnavailableExample() {
	return (
		<DateRangeField
			class={style["date-range-field"]}
			isDateUnavailable={isWeekend}
			defaultValue={{ start: new Date(2025, 0, 6), end: new Date(2025, 0, 11) }}
		>
			<DateRangeField.Label class={style["date-range-field__label"]}>
				Office visit
			</DateRangeField.Label>
			<RangeInputs />
			<RangeErrorMessage />
		</DateRangeField>
	);
}

export function GranularityExample() {
	return (
		<DateRangeField class={style["date-range-field"]} granularity="minute">
			<DateRangeField.Label class={style["date-range-field__label"]}>
				Maintenance window
			</DateRangeField.Label>
			<RangeInputs />
		</DateRangeField>
	);
}

export function HourCycleExample() {
	return (
		<DateRangeField
			class={style["date-range-field"]}
			granularity="minute"
			hourCycle={24}
		>
			<DateRangeField.Label class={style["date-range-field__label"]}>
				Maintenance window
			</DateRangeField.Label>
			<RangeInputs />
		</DateRangeField>
	);
}

export function RtlExample() {
	return (
		<I18nProvider locale="ar-EG">
			<div dir="rtl">
				<DateRangeField
					class={style["date-range-field"]}
					defaultValue={{
						start: new Date(2025, 0, 1),
						end: new Date(2025, 0, 5),
					}}
				>
					<DateRangeField.Label class={style["date-range-field__label"]}>
						تواريخ الرحلة
					</DateRangeField.Label>
					<RangeInputs />
				</DateRangeField>
			</div>
		</I18nProvider>
	);
}

export function DisabledExample() {
	return (
		<DateRangeField
			class={style["date-range-field"]}
			disabled
			defaultValue={{ start: new Date(2025, 0, 1), end: new Date(2025, 0, 5) }}
		>
			<DateRangeField.Label class={style["date-range-field__label"]}>
				Trip dates
			</DateRangeField.Label>
			<RangeInputs />
		</DateRangeField>
	);
}

export function DescriptionExample() {
	return (
		<DateRangeField class={style["date-range-field"]}>
			<DateRangeField.Label class={style["date-range-field__label"]}>
				Trip dates
			</DateRangeField.Label>
			<RangeInputs />
			<DateRangeField.Description
				class={style["date-range-field__description"]}
			>
				The first and last night of your stay.
			</DateRangeField.Description>
		</DateRangeField>
	);
}

export function HTMLFormExample() {
	let formRef: HTMLFormElement | undefined;

	const onSubmit = (e: SubmitEvent) => {
		e.preventDefault();
		e.stopPropagation();

		const formData = new FormData(formRef);

		alert(JSON.stringify(Object.fromEntries(formData), null, 2));
	};

	return (
		<form
			ref={formRef}
			onSubmit={onSubmit}
			class={style["date-range-field__form"]}
		>
			<DateRangeField
				class={style["date-range-field"]}
				startName="from"
				endName="to"
				defaultValue={{
					start: new Date(2025, 0, 1),
					end: new Date(2025, 0, 5),
				}}
			>
				<DateRangeField.Label class={style["date-range-field__label"]}>
					Trip dates
				</DateRangeField.Label>
				<RangeInputs />
				<DateRangeField.HiddenInputs />
			</DateRangeField>
			<div class={style["date-range-field__form-actions"]}>
				<button type="reset">Reset</button>
				<button type="submit">Submit</button>
			</div>
		</form>
	);
}

export function WithCalendarPopoverExample() {
	const [value, setValue] = createSignal<DateRange | null>(null);
	const [open, setOpen] = createSignal(false);

	return (
		<DateRangeField
			class={style["date-range-field"]}
			value={value()}
			onChange={setValue}
			isDateUnavailable={isWeekend}
		>
			<DateRangeField.Label class={style["date-range-field__label"]}>
				Office visit
			</DateRangeField.Label>
			<Popover open={open()} onOpenChange={setOpen} placement="bottom-start">
				<div class={style["date-range-field__control"]}>
					<DateRangeField.Input
						type="start"
						class={style["date-range-field__input"]}
					>
						{(segment) => (
							<DateRangeField.Segment
								class={style["date-range-field__segment"]}
								segment={segment()}
							/>
						)}
					</DateRangeField.Input>
					<DateRangeField.Separator
						class={style["date-range-field__separator"]}
					/>
					<DateRangeField.Input
						type="end"
						class={style["date-range-field__input"]}
					>
						{(segment) => (
							<DateRangeField.Segment
								class={style["date-range-field__segment"]}
								segment={segment()}
							/>
						)}
					</DateRangeField.Input>
					<Popover.Trigger
						class={style["date-range-field__trigger"]}
						aria-label="Open calendar"
					>
						<CalendarIcon />
					</Popover.Trigger>
				</div>
				<Popover.Portal>
					<Popover.Content class={style["date-range-field__popover"]}>
						<Calendar
							selectionMode="range"
							class={calendarStyle.calendar}
							value={value()}
							isDateUnavailable={isWeekend}
							onChange={(range) => {
								setValue(range);
								setOpen(false);
							}}
						>
							<Calendar.Header class={calendarStyle.calendar__header}>
								<Calendar.PrevTrigger class={calendarStyle.calendar__trigger}>
									{"<"}
								</Calendar.PrevTrigger>
								<Calendar.Heading class={calendarStyle.calendar__heading} />
								<Calendar.NextTrigger class={calendarStyle.calendar__trigger}>
									{">"}
								</Calendar.NextTrigger>
							</Calendar.Header>
							<Calendar.Body>
								<Calendar.Grid class={calendarStyle.calendar__grid}>
									<Calendar.GridHeader>
										<Calendar.GridHeaderRow>
											{(weekDay) => (
												<Calendar.GridHeaderCell
													class={calendarStyle["calendar__grid-header-cell"]}
												>
													{weekDay()}
												</Calendar.GridHeaderCell>
											)}
										</Calendar.GridHeaderRow>
									</Calendar.GridHeader>
									<Calendar.GridBody>
										{(weekIndex) => (
											<Calendar.GridBodyRow weekIndex={weekIndex()}>
												{(date) => (
													<Show
														when={date()}
														fallback={
															<td
																class={
																	calendarStyle["calendar__grid-body-cell"]
																}
															/>
														}
													>
														<Calendar.GridBodyCell
															date={date()!}
															class={calendarStyle["calendar__grid-body-cell"]}
														>
															<Calendar.GridBodyCellTrigger
																class={
																	calendarStyle[
																		"calendar__grid-body-cell-trigger"
																	]
																}
															/>
														</Calendar.GridBodyCell>
													</Show>
												)}
											</Calendar.GridBodyRow>
										)}
									</Calendar.GridBody>
								</Calendar.Grid>
							</Calendar.Body>
						</Calendar>
					</Popover.Content>
				</Popover.Portal>
			</Popover>
			<RangeErrorMessage />
		</DateRangeField>
	);
}

function CalendarIcon() {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="1em"
			height="1em"
			viewBox="0 0 15 15"
			aria-hidden="true"
		>
			<path
				fill="currentColor"
				fill-rule="evenodd"
				clip-rule="evenodd"
				d="M4.5 1a.5.5 0 0 1 .5.5V2h5v-.5a.5.5 0 0 1 1 0V2h1.5A1.5 1.5 0 0 1 14 3.5v9a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 1 12.5v-9A1.5 1.5 0 0 1 2.5 2H4v-.5a.5.5 0 0 1 .5-.5ZM10 3v.5a.5.5 0 0 0 1 0V3h1.5a.5.5 0 0 1 .5.5V5H2V3.5a.5.5 0 0 1 .5-.5H4v.5a.5.5 0 0 0 1 0V3h5ZM2 6v6.5a.5.5 0 0 0 .5.5h10a.5.5 0 0 0 .5-.5V6H2Z"
			/>
		</svg>
	);
}
