import { composeEventHandlers, visuallyHiddenStyles } from "@kobalte/utils";
import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";
import { useFormControlContext } from "../form-control/index.ts";
import { useTimeFieldContext } from "./time-field-context.tsx";
import { isTimeComplete } from "./utils.ts";

export interface TimeFieldHiddenInputProps extends ComponentProps<"input"> {}

export function TimeFieldHiddenInput(props: TimeFieldHiddenInputProps) {
	const formControlContext = useFormControlContext();
	const context = useTimeFieldContext();

	const others = omit(props, "onFocus");

	// `formattedValue` shows a missing unit as 0, so an incomplete time would be
	// submitted as a time nobody entered, and would satisfy `required`.
	const value = () =>
		isTimeComplete(context.value(), context.resolvedGranularity())
			? context.formattedValue()
			: "";

	// The browser focuses an invalid input when it blocks a form, so move on to the segments.
	const onFocus = () => {
		context.focusManager().focusFirst();
	};

	return (
		<input
			type="text"
			tabindex={-1}
			style={visuallyHiddenStyles}
			name={formControlContext.name()}
			value={value()}
			required={formControlContext.isRequired()}
			disabled={formControlContext.isDisabled()}
			readonly={formControlContext.isReadOnly()}
			aria-hidden="true"
			onChange={(e) => context.setValue(parseTime(e.currentTarget.value))}
			onFocus={composeEventHandlers([props.onFocus, onFocus])}
			{...others}
		/>
	);
}

const parseTime = (value: string) => {
	const [time, period] = value.split(" ");
	const [hours, minutes, seconds] = time.split(":");

	const hour = Number.parseInt(hours, 10);
	// A 12-hour time: "12 AM" is midnight and "12 PM" is noon.
	const parsedHours =
		period === "PM" ? (hour % 12) + 12 : period === "AM" ? hour % 12 : hour;
	const parsedMinutes = Number.parseInt(minutes, 10);
	const parsedSeconds = Number.parseInt(seconds, 10);

	return {
		hour: Number.isNaN(parsedHours) ? undefined : parsedHours,
		minute: Number.isNaN(parsedMinutes) ? undefined : parsedMinutes,
		second: Number.isNaN(parsedSeconds) ? undefined : parsedSeconds,
	};
};
