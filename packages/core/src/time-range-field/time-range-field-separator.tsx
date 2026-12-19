import type { JSX, ValidComponent } from "@solidjs/web";
import { omit } from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";

export interface TimeRangeFieldSeparatorOptions {}

export interface TimeRangeFieldSeparatorCommonProps<
	_T extends HTMLElement = HTMLElement,
> {
	/** The separator content. Defaults to an en dash ("–"). */
	children?: JSX.Element;
}

export interface TimeRangeFieldSeparatorRenderProps
	extends TimeRangeFieldSeparatorCommonProps {
	"aria-hidden": "true";
}

export type TimeRangeFieldSeparatorProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = TimeRangeFieldSeparatorOptions &
	Partial<TimeRangeFieldSeparatorCommonProps<ElementOf<T>>>;

/** The visual divider between the start and end inputs. Hidden from assistive technology. */
export function TimeRangeFieldSeparator<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, TimeRangeFieldSeparatorProps<T>>,
) {
	const others = omit(props as TimeRangeFieldSeparatorProps, "children");

	return (
		<Polymorphic<TimeRangeFieldSeparatorRenderProps>
			as="span"
			{...others}
			aria-hidden="true"
		>
			{(props as TimeRangeFieldSeparatorProps).children ?? "–"}
		</Polymorphic>
	);
}
