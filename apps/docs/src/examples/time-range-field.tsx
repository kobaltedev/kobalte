import { I18nProvider } from "@kobalte/core/i18n";
import {
	type RangeValue,
	type Time,
	TimeRangeField,
	useTimeRangeFieldContext,
} from "@kobalte/core/time-range-field";
import { createSignal, Show } from "solid-js";
import style from "./time-range-field.module.css";

type TimeRange = RangeValue<Time>;

export function BasicExample() {
	return (
		<TimeRangeField class={style["time-range-field"]}>
			<TimeRangeField.Label class={style["time-range-field__label"]}>
				Opening hours
			</TimeRangeField.Label>
			<div class={style["time-range-field__control"]}>
				<TimeRangeField.Input
					type="start"
					class={style["time-range-field__input"]}
				>
					{(segment) => (
						<TimeRangeField.Segment
							class={style["time-range-field__segment"]}
							segment={segment()}
						/>
					)}
				</TimeRangeField.Input>
				<TimeRangeField.Separator
					class={style["time-range-field__separator"]}
				/>
				<TimeRangeField.Input
					type="end"
					class={style["time-range-field__input"]}
				>
					{(segment) => (
						<TimeRangeField.Segment
							class={style["time-range-field__segment"]}
							segment={segment()}
						/>
					)}
				</TimeRangeField.Input>
			</div>
		</TimeRangeField>
	);
}

/** The two inputs and separator, shared by the examples below. */
function RangeInputs() {
	return (
		<div class={style["time-range-field__control"]}>
			<TimeRangeField.Input
				type="start"
				class={style["time-range-field__input"]}
			>
				{(segment) => (
					<TimeRangeField.Segment
						class={style["time-range-field__segment"]}
						segment={segment()}
					/>
				)}
			</TimeRangeField.Input>
			<TimeRangeField.Separator class={style["time-range-field__separator"]} />
			<TimeRangeField.Input type="end" class={style["time-range-field__input"]}>
				{(segment) => (
					<TimeRangeField.Segment
						class={style["time-range-field__segment"]}
						segment={segment()}
					/>
				)}
			</TimeRangeField.Input>
		</div>
	);
}

export function DefaultValueExample() {
	return (
		<TimeRangeField
			class={style["time-range-field"]}
			defaultValue={{
				start: { hour: 9, minute: 0 },
				end: { hour: 17, minute: 30 },
			}}
		>
			<TimeRangeField.Label class={style["time-range-field__label"]}>
				Opening hours
			</TimeRangeField.Label>
			<RangeInputs />
		</TimeRangeField>
	);
}

const formatTime = (time: Time) =>
	`${time.hour}:${(time.minute ?? 0).toString().padStart(2, "0")}`;

export function ControlledValueExample() {
	const [value, setValue] = createSignal<TimeRange | null>({
		start: { hour: 9, minute: 0 },
		end: { hour: 17, minute: 30 },
	});

	return (
		<>
			<TimeRangeField
				class={style["time-range-field"]}
				value={value()}
				onChange={setValue}
			>
				<TimeRangeField.Label class={style["time-range-field__label"]}>
					Opening hours
				</TimeRangeField.Label>
				<RangeInputs />
			</TimeRangeField>
			<p class={style["time-range-field__output"]}>
				Selected range:{" "}
				<Show when={value()} fallback="--">
					{(range) =>
						`${formatTime(range().start)} – ${formatTime(range().end)}`
					}
				</Show>
			</p>
		</>
	);
}

/** Names the check that failed, read from `validity` on the context. */
function RangeErrorMessage() {
	const context = useTimeRangeFieldContext();

	return (
		<TimeRangeField.ErrorMessage
			class={style["time-range-field__error-message"]}
		>
			{context.validity().badRange
				? "The closing time is before the opening time."
				: "Select times between 8:00 and 20:00."}
		</TimeRangeField.ErrorMessage>
	);
}

export function MinMaxExample() {
	return (
		<TimeRangeField
			class={style["time-range-field"]}
			min={{ hour: 8, minute: 0 }}
			max={{ hour: 20, minute: 0 }}
			defaultValue={{
				start: { hour: 7, minute: 30 },
				end: { hour: 17, minute: 0 },
			}}
		>
			<TimeRangeField.Label class={style["time-range-field__label"]}>
				Opening hours
			</TimeRangeField.Label>
			<RangeInputs />
			<RangeErrorMessage />
		</TimeRangeField>
	);
}

export function GranularityExample() {
	return (
		<TimeRangeField class={style["time-range-field"]} granularity="second">
			<TimeRangeField.Label class={style["time-range-field__label"]}>
				Lap
			</TimeRangeField.Label>
			<RangeInputs />
		</TimeRangeField>
	);
}

export function HourCycleExample() {
	return (
		<TimeRangeField class={style["time-range-field"]} hourCycle={24}>
			<TimeRangeField.Label class={style["time-range-field__label"]}>
				Opening hours
			</TimeRangeField.Label>
			<RangeInputs />
		</TimeRangeField>
	);
}

export function RtlExample() {
	return (
		<I18nProvider locale="ar-EG">
			<div dir="rtl">
				<TimeRangeField
					class={style["time-range-field"]}
					defaultValue={{
						start: { hour: 9, minute: 0 },
						end: { hour: 17, minute: 30 },
					}}
				>
					<TimeRangeField.Label class={style["time-range-field__label"]}>
						ساعات العمل
					</TimeRangeField.Label>
					<RangeInputs />
				</TimeRangeField>
			</div>
		</I18nProvider>
	);
}

export function DisabledExample() {
	return (
		<TimeRangeField
			class={style["time-range-field"]}
			disabled
			defaultValue={{
				start: { hour: 9, minute: 0 },
				end: { hour: 17, minute: 30 },
			}}
		>
			<TimeRangeField.Label class={style["time-range-field__label"]}>
				Opening hours
			</TimeRangeField.Label>
			<RangeInputs />
		</TimeRangeField>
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
			class={style["time-range-field__form"]}
		>
			<TimeRangeField
				class={style["time-range-field"]}
				startName="opens"
				endName="closes"
				defaultValue={{
					start: { hour: 9, minute: 0 },
					end: { hour: 17, minute: 30 },
				}}
			>
				<TimeRangeField.Label class={style["time-range-field__label"]}>
					Opening hours
				</TimeRangeField.Label>
				<RangeInputs />
				<TimeRangeField.HiddenInputs />
			</TimeRangeField>
			<div class={style["time-range-field__form-actions"]}>
				<button type="reset">Reset</button>
				<button type="submit">Submit</button>
			</div>
		</form>
	);
}
