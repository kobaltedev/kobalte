import type { JSX, ValidComponent } from "@solidjs/web";
import { omit } from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";

export interface DateRangeFieldSeparatorOptions {}

export interface DateRangeFieldSeparatorCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	/** The separator content. Defaults to an en dash ("–"). */
	children?: JSX.Element;
}

export interface DateRangeFieldSeparatorRenderProps
	extends DateRangeFieldSeparatorCommonProps {
	"aria-hidden": "true";
}

export type DateRangeFieldSeparatorProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = DateRangeFieldSeparatorOptions &
	Partial<DateRangeFieldSeparatorCommonProps<ElementOf<T>>>;

/** The visual divider between the start and end inputs. Hidden from assistive technology. */
export function DateRangeFieldSeparator<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, DateRangeFieldSeparatorProps<T>>,
) {
	const others = omit(props as DateRangeFieldSeparatorProps, "children");

	return (
		<Polymorphic<DateRangeFieldSeparatorRenderProps>
			as="span"
			{...others}
			aria-hidden="true"
		>
			{(props as DateRangeFieldSeparatorProps).children ?? "–"}
		</Polymorphic>
	);
}
