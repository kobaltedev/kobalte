import { createPresence } from "@solid-primitives/presence";
import type { JSX } from "@solidjs/web";
import { type Accessor, children, Show } from "solid-js";

export interface PresenceRootState {
	/** Whether the content should have its visible styles applied. */
	isVisible: Accessor<boolean>;

	/** Whether the content is currently transitioning in. */
	isEntering: Accessor<boolean>;

	/** Whether the content is currently transitioning out. */
	isExiting: Accessor<boolean>;
}

export interface PresenceRootOptions {
	/** Whether the content should be present. */
	present: boolean;

	/**
	 * Duration in milliseconds of the enter and exit transitions. The content
	 * stays mounted for this long after `present` becomes `false`.
	 * Defaults to `0`.
	 */
	transitionDuration?: number;

	/**
	 * The content to render while present. Pass a function to receive the
	 * transition state, e.g. to toggle classes while entering or exiting.
	 */
	children?: JSX.Element | ((state: PresenceRootState) => JSX.Element);
}

export interface PresenceRootProps extends PresenceRootOptions {}

/**
 * Keeps its content mounted while it transitions out, so exit animations can
 * finish before the content is removed from the DOM.
 */
export function PresenceRoot(props: PresenceRootProps) {
	const presence = createPresence(() => props.present || undefined, {
		transitionDuration: () => props.transitionDuration ?? 0,
	});

	const state: PresenceRootState = {
		isVisible: presence.isVisible,
		isEntering: presence.isEntering,
		isExiting: presence.isExiting,
	};

	return (
		<Show when={presence.isMounted()}>
			<PresenceRootChild state={state}>{props.children}</PresenceRootChild>
		</Show>
	);
}

interface PresenceRootChildProps extends Pick<PresenceRootOptions, "children"> {
	state: PresenceRootState;
}

function PresenceRootChild(props: PresenceRootChildProps) {
	const resolvedChildren = children(() => {
		const body = props.children;
		return typeof body === "function" ? body(props.state) : body;
	});

	return <>{resolvedChildren()}</>;
}
