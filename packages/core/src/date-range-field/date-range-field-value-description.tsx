import { createEffect, Show } from "solid-js";
import { useDateRangeFieldContext } from "./date-range-field-context.tsx";

/** A hidden description of the committed range, referenced by the root's `aria-describedby`. */
export function DateRangeFieldValueDescription() {
	const context = useDateRangeFieldContext();

	const defaultId = context.generateId("value-description");

	const isSet = () => context.formattedValue() !== undefined;

	createEffect(
		() => isSet(),
		(set) => {
			if (!set) return;
			return context.registerValueDescriptionId(defaultId);
		},
	);

	return (
		<Show when={isSet()}>
			<div id={defaultId} style={{ display: "none" }}>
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
