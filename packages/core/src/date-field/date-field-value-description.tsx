import { Show } from "solid-js";
import { useDateFieldContext } from "./date-field-context.tsx";

export function DateFieldValueDescription() {
	const context = useDateFieldContext();

	return (
		<Show when={context.valueDescriptionId()}>
			<div id={context.valueDescriptionId()} style={{ display: "none" }}>
				{context
					.translations()
					.selectedDateDescription(context.formattedValue()!)}
			</div>
		</Show>
	);
}
