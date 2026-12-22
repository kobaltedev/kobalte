import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Accessor, For, merge, omit, type Ref, untrack } from "solid-js";

import { useFormControlContext } from "../form-control/index.ts";
import { getElementDirection } from "../i18n/get-element-direction.ts";
import { useLocale } from "../i18n/index.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { useTimeFieldContext } from "./time-field-context.tsx";
import type { SegmentType } from "./types.ts";

export interface TimeFieldInputOptions {
	children?: (segment: Accessor<SegmentType>) => JSX.Element;
}

export interface TimeFieldInputCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	id: string;
	ref: Ref<T>;
	onKeyDown: JSX.EventHandlerUnion<T, KeyboardEvent>;
	onFocusOut: JSX.EventHandlerUnion<T, FocusEvent>;
	"aria-labelledby": string | undefined;
	"aria-describedby": string | undefined;
	"aria-label"?: string;
}

export interface TimeFieldInputRenderProps extends TimeFieldInputCommonProps {
	role: "presentation";
	children: JSX.Element;
}

export type TimeFieldInputProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TimeFieldInputOptions & Partial<TimeFieldInputCommonProps<ElementOf<T>>>;

export function TimeFieldInput<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, TimeFieldInputProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const timeFieldContext = useTimeFieldContext();

	const mergedProps = merge(
		{
			id: timeFieldContext.generateId("input"),
		},
		props as TimeFieldInputProps,
	);

	const others = omit(
		mergedProps,
		"ref",
		"children",
		"onKeyDown",
		"onFocusOut",
		"aria-labelledby",
		"aria-describedby",
	);

	// Hand the field-level ARIA values to the segments as accessors, so they are derived
	// from the live props in the same flush rather than copied by an effect.
	const fieldAriaDescribedBy = () =>
		[mergedProps["aria-describedby"], timeFieldContext.ariaDescribedBy()]
			.filter(Boolean)
			.join(" ");

	timeFieldContext.registerFieldAria({
		label: () => others["aria-label"],
		labelledBy: () =>
			formControlContext.getAriaLabelledBy(
				others.id,
				others["aria-label"],
				mergedProps["aria-labelledby"],
			),
		describedBy: fieldAriaDescribedBy,
	});

	const { direction: localeDirection } = useLocale();

	const onKeyDown: JSX.EventHandlerUnion<HTMLElement, KeyboardEvent> = (e) => {
		callHandler(e, mergedProps.onKeyDown);

		// Arrow keys follow the visual layout, so a `dir` attribute on the input
		// or an ancestor wins over the locale's direction.
		const direction = getElementDirection(e.currentTarget, localeDirection());

		switch (e.key) {
			case "ArrowLeft":
				e.preventDefault();
				e.stopPropagation();
				if (direction === "rtl") {
					timeFieldContext.focusManager().focusNext();
				} else {
					timeFieldContext.focusManager().focusPrevious();
				}
				break;
			case "ArrowRight":
				e.preventDefault();
				e.stopPropagation();
				if (direction === "rtl") {
					timeFieldContext.focusManager().focusPrevious();
				} else {
					timeFieldContext.focusManager().focusNext();
				}
				break;
		}
	};

	const onFocusOut: JSX.EventHandlerUnion<HTMLElement, FocusEvent> = (e) => {
		callHandler(e, mergedProps.onFocusOut);

		if (formControlContext.isDisabled() || formControlContext.isReadOnly()) {
			return;
		}
	};

	return (
		<Polymorphic<TimeFieldInputRenderProps>
			as="div"
			role="presentation"
			{...others}
			{...formControlContext.dataset()}
			ref={[timeFieldContext.setInputRef, untrack(() => mergedProps.ref)]}
			aria-labelledby={timeFieldContext.fieldAriaLabelledBy()}
			aria-describedby={timeFieldContext.fieldAriaDescribedBy()}
			onKeyDown={onKeyDown}
			onFocusOut={onFocusOut}
		>
			<For each={timeFieldContext.segments()} keyed={false}>
				{(segment) => mergedProps.children?.(segment)}
			</For>
		</Polymorphic>
	);
}
