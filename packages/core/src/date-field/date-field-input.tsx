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
import { useDateFieldContext } from "./date-field-context.tsx";
import type { DateSegment } from "./types.ts";

export interface DateFieldInputOptions {
	children?: (segment: Accessor<DateSegment>) => JSX.Element;
}

export interface DateFieldInputCommonProps<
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

export interface DateFieldInputRenderProps extends DateFieldInputCommonProps {
	role: "presentation";
	children: JSX.Element;
}

export type DateFieldInputProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = DateFieldInputOptions & Partial<DateFieldInputCommonProps<ElementOf<T>>>;

export function DateFieldInput<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, DateFieldInputProps<T>>,
) {
	const formControlContext = useFormControlContext();
	const dateFieldContext = useDateFieldContext();

	const mergedProps = merge(
		{
			id: dateFieldContext.generateId("input"),
		},
		props as DateFieldInputProps,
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
		[mergedProps["aria-describedby"], dateFieldContext.ariaDescribedBy()]
			.filter(Boolean)
			.join(" ");

	dateFieldContext.registerFieldAria({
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
					dateFieldContext.focusManager().focusNext();
				} else {
					dateFieldContext.focusManager().focusPrevious();
				}
				break;
			case "ArrowRight":
				e.preventDefault();
				e.stopPropagation();
				if (direction === "rtl") {
					dateFieldContext.focusManager().focusPrevious();
				} else {
					dateFieldContext.focusManager().focusNext();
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
		<Polymorphic<DateFieldInputRenderProps>
			as="div"
			role="presentation"
			{...others}
			{...formControlContext.dataset()}
			ref={[dateFieldContext.setInputRef, untrack(() => mergedProps.ref)]}
			aria-labelledby={dateFieldContext.fieldAriaLabelledBy()}
			aria-describedby={dateFieldContext.fieldAriaDescribedBy()}
			onKeyDown={onKeyDown}
			onFocusOut={onFocusOut}
		>
			<For each={dateFieldContext.segments()} keyed={false}>
				{(segment) => mergedProps.children?.(segment)}
			</For>
		</Polymorphic>
	);
}
