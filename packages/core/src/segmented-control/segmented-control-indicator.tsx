import { combineStyle } from "@solid-primitives/props";
import { createResizeObserver } from "@solid-primitives/resize-observer";
import type { JSX, ValidComponent } from "@solidjs/web";
import { createEffect, createSignal, omit, untrack } from "solid-js";
import { Polymorphic, type PolymorphicProps } from "../polymorphic/index.tsx";
import { useSegmentedControlContext } from "./segmented-control-context.tsx";

export interface SegmentedControlIndicatorOptions {}

export interface SegmentedControlIndicatorCommonProps {
	style?: JSX.CSSProperties | string;
}

export interface SegmentedControlIndicatorRenderProps
	extends SegmentedControlIndicatorCommonProps {
	role: "presentation";
}

export type SegmentedControlIndicatorProps = SegmentedControlIndicatorOptions &
	Partial<SegmentedControlIndicatorCommonProps>;

export function SegmentedControlIndicator<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, SegmentedControlIndicatorProps>,
) {
	const context = useSegmentedControlContext();

	const otherProps = omit(props, "style");

	const [style, setStyle] = createSignal<JSX.CSSProperties>();

	const computeTransform = (itemRect: DOMRect): string | undefined => {
		const rootEl = context.root();
		if (!rootEl) return undefined;

		const rootRect = rootEl.getBoundingClientRect();

		const x = itemRect.left - rootRect.left;
		const y = itemRect.top - rootRect.top;

		return `translate(${x}px, ${y}px)`;
	};

	const computeStyle = (isResizing: boolean, element?: HTMLElement) => {
		const el = element ?? context.selectedItem();

		if (!el) {
			// TODO: Listen for transition to end here before removing the style.
			setStyle(undefined);
			return;
		}

		const rect = el.getBoundingClientRect();
		setStyle({
			width: `${rect.width}px`,
			height: `${rect.height}px`,
			transform: computeTransform(rect),
			"transition-duration": isResizing ? "0ms" : undefined,
		});
	};

	createEffect(
		() => context.selectedItem(),
		(element) => {
			const isInitial = !untrack(style);
			// The effect callback is untracked by design; computeStyle reads the root
			// and the selected item as a one-time measurement.
			untrack(() => computeStyle(isInitial, element));
		},
	);

	createResizeObserver(context.root, () => {
		computeStyle(true);
	});

	return (
		<Polymorphic<SegmentedControlIndicatorRenderProps>
			as="div"
			role="presentation"
			style={combineStyle(style(), props.style)}
			data-resizing={false}
			data-orientation={context.orientation()}
			{...otherProps}
		/>
	);
}
