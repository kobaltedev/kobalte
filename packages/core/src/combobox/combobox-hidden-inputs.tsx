import type { ComponentProps } from "@solidjs/web";
import { createMemo, For } from "solid-js";

import { useFormControlContext } from "../form-control/index.ts";
import { useComboboxContext } from "./combobox-context.tsx";

export type ComboboxHiddenInputsProps = ComponentProps<"input">;

/**
 * Renders one native `<input type="hidden">` per selected value, as an
 * alternative to `Combobox.HiddenSelect`'s native `<select multiple>` for
 * multi-select comboboxes that want array-style form submission
 * (read with `formData.getAll(name)`).
 */
export function ComboboxHiddenInputs(props: ComboboxHiddenInputsProps) {
	const formControlContext = useFormControlContext();
	const context = useComboboxContext();

	const values = createMemo(() => [
		...context.listState().selectionManager().selectedKeys(),
	]);

	return (
		<For each={values()}>
			{(value) => (
				<input
					type="hidden"
					name={formControlContext.name()}
					value={value}
					disabled={formControlContext.isDisabled()}
					{...props}
				/>
			)}
		</For>
	);
}
