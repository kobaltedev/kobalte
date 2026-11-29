import { type JSX, Portal } from "@solidjs/web";
import { Show } from "solid-js";

export interface PortalRootOptions {
	/**
	 * The element to portal the content into. Defaults to `document.body`.
	 */
	mount?: Element | ShadowRoot;

	/**
	 * Whether the portal is disabled. When disabled, the content renders inline,
	 * where the component is placed in the tree.
	 */
	disabled?: boolean;

	/** The content to portal. */
	children?: JSX.Element;
}

export interface PortalRootProps extends PortalRootOptions {}

/**
 * Renders its content into a different part of the DOM, `document.body` by
 * default. Like Solid's `Portal`, it renders nothing on the server.
 */
export function PortalRoot(props: PortalRootProps) {
	return (
		<Show when={!props.disabled} fallback={props.children}>
			<Portal mount={props.mount}>{props.children}</Portal>
		</Show>
	);
}
