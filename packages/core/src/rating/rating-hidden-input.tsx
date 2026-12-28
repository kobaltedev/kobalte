import { visuallyHiddenStyles } from "@kobalte/utils";
import type { ComponentProps } from "@solidjs/web";
import { createEffect, createSignal, omit, untrack } from "solid-js";

import { useFormControlContext } from "../form-control/index.ts";
import { useRatingContext } from "./rating-context.tsx";

export interface RatingHiddenInputProps extends ComponentProps<"input"> {}

export function RatingHiddenInput(props: RatingHiddenInputProps) {
	const [ref, setRef] = createSignal<HTMLInputElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const formControlContext = useFormControlContext();
	const context = useRatingContext();

	const others = omit(props, "ref");

	// Keep the `value` content attribute (`defaultValue`) in sync with the
	// rating, because a native form reset puts it back into the input.
	createEffect(
		() => [ref(), context.value()] as const,
		([el, value]) => {
			if (el) {
				el.defaultValue = value !== undefined ? String(value) : "";
			}
		},
	);

	return (
		<input
			ref={[setRef, untrack(() => props.ref)]}
			type="text"
			tabindex={-1}
			style={visuallyHiddenStyles}
			name={formControlContext.name()}
			value={context.value()}
			required={formControlContext.isRequired()}
			disabled={formControlContext.isDisabled()}
			readonly={formControlContext.isReadOnly()}
			{...others}
		/>
	);
}
