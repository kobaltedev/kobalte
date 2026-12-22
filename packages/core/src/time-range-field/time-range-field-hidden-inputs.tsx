import { callHandler, visuallyHiddenStyles } from "@kobalte/utils";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { useFormControlContext } from "../form-control/index.ts";
import { parseTime, serializeTime } from "../time-field/utils.ts";
import {
	type RangeSide,
	useTimeRangeFieldContext,
} from "./time-range-field-context.tsx";

export interface TimeRangeFieldHiddenInputsProps {
	/** Props spread onto the start time's hidden input. */
	startProps?: ComponentProps<"input">;

	/** Props spread onto the end time's hidden input. */
	endProps?: ComponentProps<"input">;
}

/**
 * Hidden inputs that submit the range with a form: one per side that has a name
 * (`startName` / `endName` on the root), holding a 24-hour `HH:mm` (or `HH:mm:ss`) time,
 * like `<input type="time">`.
 */
export function TimeRangeFieldHiddenInputs(
	props: TimeRangeFieldHiddenInputsProps,
) {
	const context = useTimeRangeFieldContext();

	return (
		<>
			<Show when={context.startName()}>
				<TimeRangeFieldHiddenInput
					side="start"
					name={context.startName()!}
					inputProps={props.startProps}
				/>
			</Show>
			<Show when={context.endName()}>
				<TimeRangeFieldHiddenInput
					side="end"
					name={context.endName()!}
					inputProps={props.endProps}
				/>
			</Show>
		</>
	);
}

function TimeRangeFieldHiddenInput(props: {
	side: RangeSide;
	name: string;
	inputProps?: ComponentProps<"input">;
}) {
	const formControlContext = useFormControlContext();
	const context = useTimeRangeFieldContext();

	const serializedValue = () => {
		const value = context.draft()[props.side];
		return value && context.isSideComplete(props.side)
			? serializeTime(value, context.granularity())
			: "";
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
		const parsed = parseTime(e.currentTarget.value);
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
