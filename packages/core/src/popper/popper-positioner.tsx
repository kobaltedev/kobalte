import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { omit, onSettled, type Ref, untrack } from "solid-js";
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

	let element: HTMLElement | undefined;

	const setRef = (el: HTMLElement) => {
		element = el;
		context.setPositionerRef(el);
	};

	// The popper root outlives the positioner, so clear the ref to stop
	// `autoUpdate` once the content is unmounted. A positioner that was mounted
	// in the meantime keeps its own ref.
	// Clear it through onSettled's cleanup: Solid 2.0.5 throws
	// REACTIVE_WRITE_IN_OWNED_SCOPE for a signal write inside `onCleanup`.
	onSettled(() => () => {
		context.setPositionerRef((prev) => (prev === element ? undefined : prev));
	});

	return (
		<Polymorphic<PopperPositionerRenderProps>
			as="div"
			ref={
				[setRef, untrack(() => props.ref) as (el: HTMLElement) => void] as any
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
