import { createCopyToClipboard } from "@solid-primitives/clipboard";
import { access } from "@solid-primitives/utils";
import type { ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createUniqueId,
	merge,
	omit,
	type Ref,
	untrack,
} from "solid-js";

import { announce } from "../live-announcer/index.ts";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import {
	CLIPBOARD_INTL_TRANSLATIONS,
	type ClipboardIntlTranslations,
} from "./clipboard.intl.ts";
import {
	ClipboardContext,
	type ClipboardContextValue,
	type ClipboardDataSet,
} from "./clipboard-context.tsx";

export interface ClipboardRootOptions {
	/** The value to copy to the clipboard. */
	value: string;

	/**
	 * How long (in milliseconds) the copied state lasts before resetting.
	 * `0` or `Infinity` keeps it until `value` changes or a copy fails.
	 * @defaultValue 3000
	 */
	timeout?: number;

	/** Event handler called when the copied state changes. */
	onStatusChange?: (copied: boolean) => void;

	/** Event handler called when copying to the clipboard fails. */
	onCopyError?: (error: unknown) => void;

	/** The localized strings of the component. */
	translations?: ClipboardIntlTranslations;

	/**
	 * A unique identifier for the component.
	 * The id is used to generate id attributes for nested components.
	 * If no id prop is provided, a generated id will be used.
	 */
	id?: string;
}

export interface ClipboardRootCommonProps<T extends HTMLElement = HTMLElement> {
	id: string;
	ref: Ref<T>;
}

export interface ClipboardRootRenderProps
	extends ClipboardRootCommonProps,
		ClipboardDataSet {}

export type ClipboardRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ClipboardRootOptions & Partial<ClipboardRootCommonProps<ElementOf<T>>>;

const DEFAULT_TIMEOUT = 3000;

/**
 * Copies a value to the user's clipboard and exposes a temporary "copied" state.
 */
export function ClipboardRoot<T extends ValidComponent = "div">(
	props: PolymorphicProps<T, ClipboardRootProps<T>>,
) {
	const defaultId = `clipboard-${createUniqueId()}`;

	const mergedProps = merge(
		{
			id: defaultId,
		},
		props as ClipboardRootProps,
	);

	const others = omit(
		mergedProps,
		"id",
		"ref",
		"value",
		"timeout",
		"onStatusChange",
		"onCopyError",
		"translations",
	);

	let rootRef: HTMLElement | undefined;

	const clipboard = createCopyToClipboard({
		get resetAfter() {
			return mergedProps.timeout ?? DEFAULT_TIMEOUT;
		},
		// Mount the execCommand fallback's textarea inside the root, so focusing
		// it stays within any enclosing dismissable layer (Popover, Dialog,
		// Menu...) and isn't blocked by a modal layer's inert handling.
		container: () => rootRef,
		onCopied: () => {
			announce(
				(mergedProps.translations ?? CLIPBOARD_INTL_TRANSLATIONS).copied,
				"polite",
			);
		},
		onError: (error) => mergedProps.onCopyError?.(error),
	});

	const copied = clipboard.copied;

	// Report every change of the copied state, however it happened (copy,
	// timeout, failure or value change). Deriving it from `copied()` also
	// collapses two copies that finish in the same tick into one call. The
	// effect can re-run without the state changing (e.g. idle -> error), so
	// compare against the last reported state.
	let lastStatus = false;
	createEffect(
		() => copied(),
		(next) => {
			if (next === lastStatus) {
				return;
			}
			lastStatus = next;
			mergedProps.onStatusChange?.(next);
		},
	);

	// The copied state describes the copied value, so drop it when it changes.
	createEffect(
		() => mergedProps.value,
		() => clipboard.reset(),
		{ defer: true },
	);

	const copy = async () => {
		await clipboard.copy(mergedProps.value ?? "");
	};

	const dataset = (): ClipboardDataSet => ({
		"data-copied": copied() ? "" : undefined,
	});

	const context: ClipboardContextValue = {
		value: () => mergedProps.value ?? "",
		copied,
		copy,
		dataset,
		generateId: (suffix: string) =>
			`${untrack(() => access(mergedProps.id))}-${suffix}`,
	};

	return (
		<ClipboardContext value={context}>
			<Polymorphic<ClipboardRootRenderProps>
				as="div"
				ref={[
					(el: HTMLElement) => {
						rootRef = el;
					},
					untrack(() => mergedProps.ref),
				]}
				id={mergedProps.id}
				{...dataset()}
				{...others}
			/>
		</ClipboardContext>
	);
}
