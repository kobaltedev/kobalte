import { access } from "@solid-primitives/utils";
import type { ValidComponent } from "@solidjs/web";
import {
	createEffect,
	createSignal,
	createUniqueId,
	merge,
	omit,
	onCleanup,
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
 * Copies text with the legacy `document.execCommand("copy")` API, used when
 * the async Clipboard API is unavailable (e.g. insecure contexts).
 *
 * The temporary textarea is mounted inside `container` (the Clipboard root)
 * rather than `document.body`, so focusing it stays within any enclosing
 * dismissable layer (Popover, Dialog, Menu...) and does not dismiss it, and
 * is not blocked by a modal layer's `aria-hidden`/inert handling.
 */
function legacyCopy(text: string, container: HTMLElement | undefined) {
	const previousFocus = document.activeElement as HTMLElement | null;

	const textarea = document.createElement("textarea");
	textarea.value = text;
	textarea.setAttribute("readonly", "");
	textarea.style.position = "fixed";
	textarea.style.top = "0";
	textarea.style.left = "-9999px";
	textarea.style.opacity = "0";

	(container ?? document.body).appendChild(textarea);

	try {
		// Browsers focus the field on `select()`, but do it explicitly so
		// `execCommand` behaves consistently (e.g. Safari).
		textarea.focus({ preventScroll: true });
		textarea.select();

		if (!document.execCommand("copy")) {
			throw new Error("[kobalte]: Copying to the clipboard failed.");
		}
	} finally {
		textarea.remove();
		previousFocus?.focus?.({ preventScroll: true });
	}
}

async function writeToClipboard(text: string, container?: HTMLElement) {
	if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
		await navigator.clipboard.writeText(text);
		return;
	}

	legacyCopy(text, container);
}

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

	const [copied, setCopied] = createSignal(false);

	let rootRef: HTMLElement | undefined;

	let resetTimer: ReturnType<typeof setTimeout> | undefined;
	let disposed = false;

	const clearResetTimer = () => {
		if (resetTimer !== undefined) {
			clearTimeout(resetTimer);
			resetTimer = undefined;
		}
	};

	onCleanup(() => {
		disposed = true;
		clearResetTimer();
	});

	// Plain mirror of the last reported state: signal writes are not visible
	// to reads until the next flush, so `copied()` cannot be used to dedupe
	// two copies that finish in the same tick.
	let lastStatus = false;

	const updateCopied = (next: boolean) => {
		if (lastStatus === next) {
			return;
		}

		lastStatus = next;
		setCopied(next);
		mergedProps.onStatusChange?.(next);
	};

	const resetCopied = () => {
		clearResetTimer();
		updateCopied(false);
	};

	// The copied state describes the copied value, so drop it when it changes.
	createEffect(
		() => mergedProps.value,
		() => {
			if (!disposed) {
				resetCopied();
			}
		},
		{ defer: true },
	);

	const copy = async () => {
		try {
			await writeToClipboard(mergedProps.value ?? "", rootRef);
		} catch (error) {
			if (!disposed) {
				resetCopied();
				mergedProps.onCopyError?.(error);
			}
			return;
		}

		if (disposed) {
			return;
		}

		clearResetTimer();
		updateCopied(true);

		announce(
			(mergedProps.translations ?? CLIPBOARD_INTL_TRANSLATIONS).copied,
			"polite",
		);

		const timeout = mergedProps.timeout ?? DEFAULT_TIMEOUT;

		if (Number.isFinite(timeout)) {
			resetTimer = setTimeout(() => {
				resetTimer = undefined;
				updateCopied(false);
			}, timeout);
		}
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
