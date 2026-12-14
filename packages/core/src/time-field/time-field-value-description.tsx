import { Show } from "solid-js";
import { useTimeFieldContext } from "./time-field-context.tsx";

export function TimeFieldValueDescription() {
	const context = useTimeFieldContext();

	return (
		<Show when={context.valueDescriptionId()}>
			<div id={context.valueDescriptionId()} style={{ display: "none" }}>
				{context
					.translations()
					.selectedTimeDescription(context.formattedValue()!)}
			</div>
		</Show>
	);
}
