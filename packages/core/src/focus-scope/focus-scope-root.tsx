import { createFocusTrap } from "@solid-primitives/focus";
import type { ValidComponent } from "@solidjs/web";
import { createSignal, omit, type Ref, untrack } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";

export interface FocusScopeRootOptions {
	/**
	 * Whether focus is trapped inside the scope. While trapped, `Tab` and
	 * `Shift+Tab` cycle through the focusable elements of the scope, focus moves
	 * into the scope on activation and is restored on deactivation.
	 * Defaults to `true`.
	 */
	trapped?: boolean;

	/**
	 * Whether focus returns to the element that was focused before the scope
	 * activated, when it deactivates (unmounts or stops being trapped).
	 * Defaults to `true`.
	 */
	restoreFocus?: boolean;

	/**
	 * Event handler called when focus moves into the scope on activation.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onMountAutoFocus?: (event: Event) => void;

	/**
	 * Event handler called when focus is restored on deactivation.
	 * It can be prevented by calling `event.preventDefault`.
	 */
	onUnmountAutoFocus?: (event: Event) => void;
}

export interface FocusScopeRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	ref: Ref<T>;
}

export interface FocusScopeRootRenderProps extends FocusScopeRootCommonProps {
	tabindex: -1;
	"data-trapped": string | undefined;
}

export type FocusScopeRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = FocusScopeRootOptions & Partial<FocusScopeRootCommonProps<ElementOf<T>>>;

/**
 * Traps keyboard focus inside its content and restores it when deactivated.
 */
export function FocusScopeRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, FocusScopeRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const others = omit(
		props as FocusScopeRootProps,
		"ref",
		"trapped",
		"restoreFocus",
		"onMountAutoFocus",
		"onUnmountAutoFocus",
	);

	const trapped = () => props.trapped ?? true;

	createFocusTrap({
		element: ref,
		enabled: trapped,
		restoreFocus: () => props.restoreFocus ?? true,
		onInitialFocus: (e) => props.onMountAutoFocus?.(e),
		onFinalFocus: (e) => props.onUnmountAutoFocus?.(e),
	});

	return (
		<Polymorphic<FocusScopeRootRenderProps>
			as="div"
			ref={[setRef, untrack(() => (props as FocusScopeRootProps).ref)]}
			tabindex={-1}
			data-trapped={trapped() ? "" : undefined}
			{...others}
		/>
	);
}
