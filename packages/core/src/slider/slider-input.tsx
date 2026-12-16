import { callHandler, visuallyHiddenStyles } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import type { ComponentProps, JSX } from "@solidjs/web";
import { createEffect, createSignal, merge, omit, untrack } from "solid-js";
import {
	createFormControlField,
	FORM_CONTROL_FIELD_PROP_NAMES,
	useFormControlContext,
} from "../form-control/index.ts";
import { useSliderContext } from "./slider-context.tsx";
import { useThumbContext } from "./slider-thumb.tsx";

export interface SliderInputProps extends ComponentProps<"input"> {
	style?: JSX.CSSProperties | string;
}

/**
 * The native html input used to submit the thumb value with a form.
 * It is hidden from everyone (`hidden` + `aria-hidden`) and removed from the
 * focus order, so it doesn't duplicate the `role="slider"` thumb it is nested in.
 */
export function SliderInput(props: SliderInputProps) {
	const [ref, setRef] = createSignal<HTMLInputElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const formControlContext = useFormControlContext();
	const context = useSliderContext();
	const thumb = useThumbContext();

	const mergedProps = merge(
		{
			id: context.generateId("input"),
		},
		props,
	);

	const formControlFieldProps = omit(
		mergedProps,
		"ref",
		"style",
		"onChange",
		"onClick",
	);
	const others = omit(
		mergedProps,
		"ref",
		"style",
		"onChange",
		"onClick",
		...FORM_CONTROL_FIELD_PROP_NAMES,
	);

	const { fieldProps } = createFormControlField(formControlFieldProps as any);

	const onChange: JSX.ChangeEventHandlerUnion<HTMLInputElement, Event> = (
		e,
	) => {
		callHandler(
			e as Event & { currentTarget: HTMLInputElement; target: Element },
			mergedProps.onChange as
				| JSX.EventHandlerUnion<HTMLInputElement, Event>
				| undefined,
		);

		const target = e.target as HTMLInputElement;

		context.state.setThumbValue(thumb.index(), Number.parseFloat(target.value));

		// Unlike in React, inputs `value` can be out of sync with our value state.
		// even if an input is controlled (ex: `<input value="foo" />`,
		// typing on the input will change its internal `value`.
		//
		// To prevent this, we need to force the input `value` to be in sync with the slider value state.
		target.value = String(context.state.values()[thumb.index()]) ?? "";
	};

	// A click on a `<label for>` pointing at this input (e.g. the form control
	// label) is forwarded here by the browser. The input is `display: none` and
	// can't take focus, so move focus to the thumb, the actual slider.
	// Browsers don't forward the click when the input is disabled.
	// A wrapping `<label>` also forwards clicks made on the slider itself, and on
	// a multi-thumb slider every input shares the same id, so a forwarded click
	// always lands on the first thumb's input. Leave focus alone when a thumb of
	// this slider already has it, or pressing the second thumb would move focus
	// to the first one.
	const onClick: JSX.EventHandlerUnion<HTMLInputElement, MouseEvent> = (e) => {
		callHandler(
			e as MouseEvent & { currentTarget: HTMLInputElement; target: Element },
			mergedProps.onClick as
				| JSX.EventHandlerUnion<HTMLInputElement, MouseEvent>
				| undefined,
		);

		if (e.defaultPrevented) return;

		const activeElement = document.activeElement;
		const thumbs = context.thumbs();

		if (activeElement && thumbs.some((t) => t.ref()?.contains(activeElement))) {
			return;
		}

		(thumbs[thumb.index()]?.ref() as HTMLElement | undefined)?.focus();
	};

	const value = () => context.state.values()[thumb.index()];

	// Keep the `value` content attribute (`defaultValue`) in sync with the
	// slider state so native form reset does not fall back to the range
	// midpoint when state is unchanged or when a reset button flushes
	// microtasks before the browser resets the controls.
	createEffect(
		() => [ref(), value()] as const,
		([el, nextValue]) => {
			if (el) {
				el.defaultValue = nextValue !== undefined ? String(nextValue) : "";
			}
		},
	);

	return (
		<input
			ref={[setRef, untrack(() => mergedProps.ref)]}
			type="range"
			id={fieldProps.id()}
			name={formControlContext.name()}
			hidden
			aria-hidden="true"
			tabindex={-1}
			min={context.state.getThumbMinValue(thumb.index())}
			max={context.state.getThumbMaxValue(thumb.index())}
			step={context.state.step()}
			value={value()}
			required={formControlContext.isRequired()}
			disabled={formControlContext.isDisabled()}
			readonly={formControlContext.isReadOnly()}
			style={combineStyle({ ...visuallyHiddenStyles }, mergedProps.style)}
			onChange={onChange}
			onClick={onClick}
			{...context.dataset()}
			{...others}
		/>
	);
}
