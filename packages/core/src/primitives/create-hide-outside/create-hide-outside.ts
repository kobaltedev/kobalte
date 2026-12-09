import { createInertOthers } from "@solid-primitives/interaction";
import { access, type MaybeAccessor } from "@solid-primitives/utils";

export interface CreateHideOutsideProps {
	/** The elements that should remain visible. */
	targets: MaybeAccessor<Array<Element>>;

	/** Whether the hide outside behavior is disabled or not. */
	disabled?: MaybeAccessor<boolean | undefined>;

	/**
	 * Elements matching this selector stay visible. Queried when the layer opens
	 * and whenever `targets` change.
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
	createInertOthers(
		() => access(props.targets) as HTMLElement[],
		() => !access(props.disabled),
		{
			strategy: "aria-hidden",
			ignore: () =>
				props.alwaysVisibleSelector
					? Array.from(document.querySelectorAll(props.alwaysVisibleSelector))
					: [],
		},
	);
}
