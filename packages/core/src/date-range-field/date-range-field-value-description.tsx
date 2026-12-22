import { Show } from "solid-js";
import { useDateRangeFieldContext } from "./date-range-field-context.tsx";

/** A hidden description of the committed range, referenced by the root's `aria-describedby`. */
export function DateRangeFieldValueDescription() {
	const context = useDateRangeFieldContext();

	return (
		<Show when={context.valueDescriptionId()}>
			<div id={context.valueDescriptionId()} style={{ display: "none" }}>
				{context
					.translations()
					.selectedRangeDescription(
						context.side("start").formattedValue()!,
						context.side("end").formattedValue()!,
					)}
			</div>
		</Show>
	);
}
