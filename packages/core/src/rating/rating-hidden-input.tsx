import { composeEventHandlers, visuallyHiddenStyles } from "@kobalte/utils";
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

	const others = omit(props, "ref", "onFocus");

	// `required` only applies to an empty input, and "0" is not empty.
	const value = () =>
		formControlContext.isRequired() && !(context.value()! > 0)
			? ""
			: context.value();

	// The browser focuses an invalid input when it blocks a form, so move on to the rating.
	const onFocus = () => {
		const items = context.items().map((item) => item.ref() as HTMLElement);
		items.find((el) => el?.tabIndex === 0)?.focus();
	};

	// Keep the `value` content attribute (`defaultValue`) in sync with the
	// rating, because a native form reset puts it back into the input.
	createEffect(
		() => [ref(), value()] as const,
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
			value={value()}
			required={formControlContext.isRequired()}
			disabled={formControlContext.isDisabled()}
			readonly={formControlContext.isReadOnly()}
			onFocus={composeEventHandlers([props.onFocus, onFocus])}
			{...others}
		/>
	);
}
