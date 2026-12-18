/*
 * Portions of this file are based on code from radix-ui.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the radix-ui team:
 * https://github.com/radix-ui/primitives/blob/02b036d4181131dfc0224044ba5f17d260bce2f8/packages/react/toggle/src/Toggle.tsx
 *
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/a13802d8be6f83af1450e56f7a88527b10d9cadf/packages/@react-aria/button/src/useToggleButton.ts
 */

import { callHandler } from "@kobalte/utils";
import type { JSX, ValidComponent } from "@solidjs/web";
import { type Accessor, type Component, children, omit } from "solid-js";

import {
	ButtonRoot,
	type ButtonRootOptions,
	type ButtonRootRenderProps,
} from "../button/button-root.tsx";
import type { ElementOf, PolymorphicProps } from "../polymorphic/index.tsx";
import { createToggleState } from "../primitives/create-toggle-state/index.ts";

export interface ToggleButtonRootState {
	/** Whether the toggle button is on (pressed) or off (not pressed). */
	pressed: Accessor<boolean>;
}

export interface ToggleButtonRootOptions extends ButtonRootOptions {
	/** The controlled pressed state of the toggle button. */
	pressed?: boolean;

	/**
	 * The default pressed state when initially rendered.
	 * Useful when you do not need to control the pressed state.
	 */
	defaultPressed?: boolean;

	/** Event handler called when the pressed state of the toggle button changes. */
	onChange?: (pressed: boolean) => void;

	/**
	 * The children of the toggle button.
	 * Can be a `JSX.Element` or a _render prop_ for having access to the internal state.
	 */
	children?: JSX.Element | ((state: ToggleButtonRootState) => JSX.Element);
}

export interface ToggleButtonRootCommonProps<
	T extends HTMLElement = HTMLElement,
> {
	onClick: JSX.EventHandlerUnion<T, MouseEvent>;
	disabled: boolean | undefined;
}

export interface ToggleButtonRootRenderProps
	extends ToggleButtonRootCommonProps,
		ButtonRootRenderProps {
	children: JSX.Element;
	"aria-pressed": "true" | "false";
	"data-pressed": "" | undefined;
}

export type ToggleButtonRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ToggleButtonRootOptions &
	Partial<ToggleButtonRootCommonProps<ElementOf<T>>>;

/**
 * A two-state button that allow users to toggle a selection on or off.
 * This component is based on the [WAI-ARIA Button Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/)
 */
export function ToggleButtonRoot<T extends ValidComponent = "button">(
	props: PolymorphicProps<T, ToggleButtonRootProps<T>>,
) {
	const p = props as ToggleButtonRootProps;
	const others = omit(
		p,
		"children",
		"pressed",
		"defaultPressed",
		"onChange",
		"onClick",
	);

	const state = createToggleState({
		isSelected: () => props.pressed,
		defaultIsSelected: () => props.defaultPressed,
		onSelectedChange: (selected) => props.onChange?.(selected),
		isDisabled: () => others.disabled,
	});

	const onClick: JSX.EventHandlerUnion<HTMLElement, MouseEvent> = (e) => {
		callHandler(e, p.onClick);
		state.toggle();
	};

	return (
		<ButtonRoot<
			Component<Omit<ToggleButtonRootRenderProps, keyof ButtonRootRenderProps>>
		>
			aria-pressed={state.isSelected() ? "true" : "false"}
			data-pressed={state.isSelected() ? "" : undefined}
			onClick={onClick}
			{...others}
		>
			<ToggleButtonRootChild state={{ pressed: state.isSelected }}>
				{props.children}
			</ToggleButtonRootChild>
		</ButtonRoot>
	);
}

interface ToggleButtonRootChildProps
	extends Pick<ToggleButtonRootOptions, "children"> {
	state: ToggleButtonRootState;
}

function ToggleButtonRootChild(props: ToggleButtonRootChildProps) {
	const resolvedChildren = children(() => {
		const body = props.children;
		return typeof body === "function" ? body(props.state) : body;
	});

	return <>{resolvedChildren()}</>;
}
