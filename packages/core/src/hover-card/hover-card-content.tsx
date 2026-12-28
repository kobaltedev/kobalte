import { combineStyle } from "@solid-primitives/props";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit, type Ref, Show, untrack } from "solid-js";
import {
	DismissableLayer,
	type DismissableLayerRenderProps,
} from "../dismissable-layer/index.ts";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { Popper } from "../popper/index.tsx";
import {
	type HoverCardDataSet,
	useHoverCardContext,
} from "./hover-card-context.tsx";

export interface HoverCardContentOptions {}

export interface HoverCardContentOptions {}

export interface HoverCardContentCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	ref: Ref<T>;
	style?: JSX.CSSProperties | string;
}

export interface HoverCardContentRenderProps
	extends HoverCardContentCommonProps,
		DismissableLayerRenderProps,
		HoverCardDataSet {}

export type HoverCardContentProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = HoverCardContentOptions &
	Partial<HoverCardContentCommonProps<ElementOf<T>>>;

/**
 * Contains the content to be rendered when the hovercard is open.
 */
export function HoverCardContent<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, HoverCardContentProps<T>>,
) {
	const context = useHoverCardContext();

	const p = props as HoverCardContentProps;
	const others = omit(p, "ref", "style");

	return (
		<Show when={context.contentPresent()}>
			<Popper.Positioner
				style={{ "pointer-events": context.isOpen() ? undefined : "none" }}
			>
				<DismissableLayer<
					Component<
						Omit<HoverCardContentRenderProps, keyof DismissableLayerRenderProps>
					>
				>
					ref={[
						(el: HTMLElement) => {
							context.setContentRef(el);
						},
						untrack(() => p.ref),
					]}
					disableOutsidePointerEvents={false}
					style={combineStyle(
						{
							"--kb-hovercard-content-transform-origin":
								"var(--kb-popper-content-transform-origin)",
							position: "relative",
						},
						p.style,
					)}
					onFocusOutside={(e) => e.preventDefault()}
					onDismiss={context.close}
					{...context.dataset()}
					{...others}
				/>
			</Popper.Positioner>
		</Show>
	);
}
