import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { omit, type Ref, untrack } from "solid-js";
import { useOptionalDismissableLayerContext } from "../dismissable-layer/dismissable-layer-context.tsx";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { usePopperContext } from "./popper-context.tsx";

export interface PopperPositionerOptions {}

export interface PopperPositionerCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	ref: Ref<T>;
	style?: JSX.CSSProperties | string;
}

export interface PopperPositionerRenderProps
	extends PopperPositionerCommonProps {
	"data-popper-positioner": "";
}

export type PopperPositionerProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = PopperPositionerOptions &
	Partial<PopperPositionerCommonProps<ElementOf<T>>>;

/**
 * The wrapper component that positions the popper content relative to the popper anchor.
 */
export function PopperPositioner<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, PopperPositionerProps<T>>,
) {
	const context = usePopperContext();
	const parentLayer = useOptionalDismissableLayerContext();

	const others = omit(props as PopperPositionerProps, "ref", "style");

	return (
		<Polymorphic<PopperPositionerRenderProps>
			as="div"
			ref={
				[
					context.setPositionerRef,
					untrack(() => props.ref) as (el: HTMLElement) => void,
				] as any
			}
			data-popper-positioner=""
			style={combineStyle(
				combineStyle(
					{
						position: "absolute",
						top: 0,
						left: 0,
						"min-width": "max-content",
					},
					props.style,
				),
				// Portalled content doesn't inherit this from the exiting layer.
				parentLayer?.isExiting() ? { "pointer-events": "none" } : {},
			)}
			{...others}
		/>
	);
}
