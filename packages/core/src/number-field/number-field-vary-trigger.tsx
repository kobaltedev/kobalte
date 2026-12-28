import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import {
	ButtonRoot,
	type ButtonRootCommonProps,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import { useFormControlContext } from "../form-control/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";

import { useNumberFieldContext } from "./number-field-context.tsx";

export interface NumberFieldVaryTriggerOptions {
	numberFieldVaryType: "increment" | "decrement";
}

export interface NumberFieldVaryTriggerCommonProps<
	T extends HTMLElement = HTMLElement,
> extends ButtonRootCommonProps<T> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
}

export interface NumberFieldVaryTriggerRenderProps
	extends NumberFieldVaryTriggerCommonProps,
		ButtonRootRenderProps {
	"aria-controls": string | undefined;
}

export type NumberFieldVaryTriggerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = NumberFieldVaryTriggerOptions &
	Partial<NumberFieldVaryTriggerCommonProps<ElementOf<T>>>;

export function NumberFieldVaryTrigger<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, NumberFieldVaryTriggerProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const context = useNumberFieldContext();

	const others = omit(
		props as NumberFieldVaryTriggerProps,
		"numberFieldVaryType",
		"onClick",
	);

	return (
		<ButtonRoot<
			Component<
				Omit<NumberFieldVaryTriggerRenderProps, keyof ButtonRootRenderProps>
			>
		>
			tabindex={-1}
			disabled={
				formControlContext.isDisabled() ||
				formControlContext.isReadOnly() ||
				context.rawValue() ===
					(props.numberFieldVaryType === "increment"
						? context.maxValue()
						: context.minValue())
			}
			aria-controls={formControlContext.fieldId()}
			onClick={(e) => {
				callHandler(e as any, props.onClick);
				if (formControlContext.isDisabled() || formControlContext.isReadOnly())
					return;

				context.varyValue(
					context.step() * (props.numberFieldVaryType === "increment" ? 1 : -1),
				);

				context.inputRef()?.focus({ preventScroll: true });
			}}
			{...others}
		/>
	);
}
