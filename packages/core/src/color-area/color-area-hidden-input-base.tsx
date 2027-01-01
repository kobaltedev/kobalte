import { callHandler, visuallyHiddenStyles } from "@kobalte/utils";
import { combineStyle } from "@solid-primitives/props";
import { COLOR_INTL_TRANSLATIONS } from "@solid-primitives/utils/colors";
import type { ComponentProps, JSX } from "@solidjs/web";
import { createMemo, omit } from "solid-js";
import { formatColorChannelValue } from "../colors/format-channel-value.ts";
import {
	createFormControlField,
	FORM_CONTROL_FIELD_PROP_NAMES,
	useFormControlContext,
} from "../form-control/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";
import { useColorAreaContext } from "./color-area-context.tsx";

export interface ColorAreaHiddenInputBaseProps extends ComponentProps<"input"> {
	style?: JSX.CSSProperties | string;

	/**
	 * The orientation of the hidden input.
	 * @default horizontal
	 */
	orientation?: "horizontal" | "vertical";
}

export function ColorAreaHiddenInputBase(props: ColorAreaHiddenInputBaseProps) {
	const formControlContext = useFormControlContext();
	const context = useColorAreaContext();

	const mergedProps = mergeDefaults(
		{
			id: context.generateId("input"),
			orientation: "horizontal",
		} as const,
		props,
	);

	const formControlFieldProps = omit(
		mergedProps,
		"style",
		"orientation",
		"onChange",
		"onFocus",
		"onBlur",
	);
	const others = omit(
		mergedProps,
		"style",
		"orientation",
		"onChange",
		"onFocus",
		"onBlur",
		...FORM_CONTROL_FIELD_PROP_NAMES,
	);

	const { fieldProps } = createFormControlField(formControlFieldProps as any);

	const isVertical = () => mergedProps.orientation === "vertical";

	const ariaLabel = () => {
		return [fieldProps.ariaLabel(), context.translations().colorPicker]
			.filter(Boolean)
			.join(", ");
	};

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

		isVertical()
			? context.state.setYValue(Number.parseFloat(target.value))
			: context.state.setXValue(Number.parseFloat(target.value));

		// Unlike in React, inputs `value` can be out of sync with our value state.
		// even if an input is controlled (ex: `<input value="foo" />`,
		// typing on the input will change its internal `value`.
		//
		// To prevent this, we need to force the input `value` to be in sync with the slider value state.
		target.value =
			String(isVertical() ? context.state.yValue() : context.state.xValue()) ??
			"";
	};

	const valueText = createMemo(() => {
		const value = context.state.value();
		const channel = isVertical()
			? context.state.channels().yChannel
			: context.state.channels().xChannel;
		return `${value.getChannelName(channel, COLOR_INTL_TRANSLATIONS)} ${formatColorChannelValue(value, channel)}, ${value.getColorName(COLOR_INTL_TRANSLATIONS)}`;
	});

	return (
		<input
			type="range"
			id={fieldProps.id()}
			name={
				(isVertical() ? context.yName() : context.xName()) ||
				formControlContext.name()
			}
			tabindex={context.state.isDisabled() ? undefined : -1}
			min={isVertical() ? context.state.yMinValue() : context.state.xMinValue()}
			max={isVertical() ? context.state.yMaxValue() : context.state.xMaxValue()}
			step={isVertical() ? context.state.yStep() : context.state.xStep()}
			value={isVertical() ? context.state.yValue() : context.state.xValue()}
			disabled={formControlContext.isDisabled()}
			readonly={formControlContext.isReadOnly()}
			style={combineStyle(visuallyHiddenStyles, mergedProps.style)}
			aria-roledescription={context.translations().twoDimensionalSlider}
			aria-valuetext={valueText()}
			aria-orientation={mergedProps.orientation}
			aria-label={ariaLabel()}
			aria-labelledby={fieldProps.ariaLabelledBy()}
			aria-describedby={fieldProps.ariaDescribedBy()}
			aria-invalid={
				formControlContext.validationState() === "invalid" ? "true" : undefined
			}
			aria-disabled={formControlContext.isDisabled() ? "true" : undefined}
			aria-readonly={formControlContext.isReadOnly() ? "true" : undefined}
			data-orientation={mergedProps.orientation}
			onChange={onChange}
			{...formControlContext.dataset()}
			{...others}
		/>
	);
}
