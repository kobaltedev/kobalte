import { callHandler, visuallyHiddenStyles } from "@kobalte/utils";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Show } from "solid-js";
import {
	parseLocalISOString,
	toLocalISOString,
} from "../calendar/date-math.ts";
import { useFormControlContext } from "../form-control/index.ts";
import type { RangeSide } from "./create-range-field-state.ts";
import { useDateRangeFieldContext } from "./date-range-field-context.tsx";

export interface DateRangeFieldHiddenInputsProps {
	/** Props spread onto the start date's hidden input. */
	startProps?: ComponentProps<"input">;

	/** Props spread onto the end date's hidden input. */
	endProps?: ComponentProps<"input">;
}

/**
 * Hidden inputs that submit the range with a form: one per side that has a name
 * (`startName` / `endName` on the root), holding a local ISO date (`2025-01-05`, or
 * `2025-01-05T09:30` with a time granularity).
 */
export function DateRangeFieldHiddenInputs(
	props: DateRangeFieldHiddenInputsProps,
) {
	const context = useDateRangeFieldContext();

	return (
		<>
			<Show when={context.startName()}>
				<DateRangeFieldHiddenInput
					side="start"
					name={context.startName()!}
					inputProps={props.startProps}
				/>
			</Show>
			<Show when={context.endName()}>
				<DateRangeFieldHiddenInput
					side="end"
					name={context.endName()!}
					inputProps={props.endProps}
				/>
			</Show>
		</>
	);
}

function DateRangeFieldHiddenInput(props: {
	side: RangeSide;
	name: string;
	inputProps?: ComponentProps<"input">;
}) {
	const formControlContext = useFormControlContext();
	const context = useDateRangeFieldContext();

	const serializedValue = () => {
		const value = context.draft()[props.side];
		return value ? toLocalISOString(value, context.granularity()) : "";
	};

	const onChange: JSX.ChangeEventHandlerUnion<HTMLInputElement, Event> = (
		e,
	) => {
		callHandler(
			e,
			props.inputProps?.onChange as
				| JSX.EventHandlerUnion<HTMLInputElement, Event>
				| undefined,
		);
		const parsed = parseLocalISOString(e.currentTarget.value);
		if (parsed) context.setSide(props.side, parsed);
	};

	return (
		<input
			{...props.inputProps}
			type="text"
			tabindex={-1}
			style={visuallyHiddenStyles}
			name={props.name}
			value={serializedValue()}
			required={formControlContext.isRequired()}
			disabled={formControlContext.isDisabled()}
			readonly={formControlContext.isReadOnly()}
			aria-hidden="true"
			onChange={onChange}
		/>
	);
}
