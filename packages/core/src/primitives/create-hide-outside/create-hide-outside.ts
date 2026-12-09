import { createInertOthers } from "@solid-primitives/interaction";
import { access, type MaybeAccessor } from "@solid-primitives/utils";
import { isServer } from "@solidjs/web";
import { createEffect, createMemo, createSignal } from "solid-js";

export interface CreateHideOutsideProps {
	/** The elements that should remain visible. */
	targets: MaybeAccessor<Array<Element>>;

	/** Whether the hide outside behavior is disabled or not. */
	disabled?: MaybeAccessor<boolean | undefined>;

	/**
	 * Elements matching this selector stay visible, including ones added
	 * anywhere in the document while the layer is open.
	 */
	alwaysVisibleSelector?: string;
}

/**
 * Hides everything outside the `targets` from assistive technology with `aria-hidden`
 * (a better supported equivalent of `aria-modal`) while enabled, and restores it when
 * disabled or when the owner is disposed.
 *
 * Layers are ref-counted so stacked modals cooperate, nodes added while open are hidden
 * too, and live regions (`aria-live`, `role="status" | "alert" | "log"`) stay exposed.
 */
export function createHideOutside(props: CreateHideOutsideProps) {
	const enabled = () => !access(props.disabled);

	// `createInertOthers` re-reads `ignore` when it changes, but only checks new
	// nodes against the targets and live regions. Re-query the selector whenever
	// the document changes while open, so a top layer nested inside content added
	// later (not only one appended at the top) stays visible.
	const [version, setVersion] = createSignal(0);

	createEffect(enabled, (isEnabled) => {
		if (isServer || !isEnabled || !props.alwaysVisibleSelector) return;

		const observer = new MutationObserver(() => setVersion((v) => v + 1));
		observer.observe(document.body, { childList: true, subtree: true });

		return () => observer.disconnect();
	});

	// Keep the previous list while the matches are the same, so unrelated DOM
	// changes don't update the layer.
	const alwaysVisible = createMemo<Element[]>(
		() => {
			version();
			return props.alwaysVisibleSelector && !isServer
				? Array.from(document.querySelectorAll(props.alwaysVisibleSelector))
				: [];
		},
		{
			equals: (prev, next) =>
				prev.length === next.length && prev.every((el, i) => el === next[i]),
		},
	);

	createInertOthers(() => access(props.targets) as HTMLElement[], enabled, {
		strategy: "aria-hidden",
		ignore: alwaysVisible,
	});
}
