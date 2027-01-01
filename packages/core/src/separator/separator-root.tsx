/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/6b51339cca0b8344507d3c8e81e7ad05d6e75f9b/packages/@react-aria/separator/src/useSeparator.ts
 */

import type { Orientation } from "@kobalte/utils";
import type { ValidComponent } from "@solidjs/web";
import { createSignal, omit, type Ref, untrack } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { createTagName } from "../primitives/create-tag-name/index.ts";
import { mergeDefaults } from "../primitives/merge-defaults/index.ts";

export interface SeparatorRootOptions {
	/** The orientation of the separator. */
	orientation?: Orientation;
}

export interface SeparatorRootCommonProps<T extends HTMLElement = HTMLElement> {
	ref: Ref<T>;
}

export interface SeparatorRootRenderProps extends SeparatorRootCommonProps {
	role: "separator" | undefined;
	"aria-orientation": "vertical" | undefined;
	"data-orientation": Orientation | undefined;
}

export type SeparatorRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = SeparatorRootOptions & Partial<SeparatorRootCommonProps<ElementOf<T>>>;

/**
 * A separator visually or semantically separates content.
 */
export function SeparatorRoot<T extends ValidComponent = "hr">(
	props: PolymorphicProps<T, SeparatorRootProps<T>>,
) {
	const [ref, setRef] = createSignal<HTMLElement | undefined>(undefined, {
		ownedWrite: true,
	});

	const mergedProps = mergeDefaults(
		{
			orientation: "horizontal",
		} as const,
		props as SeparatorRootProps,
	);

	const others = omit(mergedProps, "ref", "orientation");

	const tagName = createTagName(ref, () => "hr");

	return (
		<Polymorphic<SeparatorRootRenderProps>
			as="hr"
			ref={[setRef, untrack(() => mergedProps.ref)]}
			role={tagName() !== "hr" ? "separator" : undefined}
			aria-orientation={
				mergedProps.orientation === "vertical" ? "vertical" : undefined
			}
			data-orientation={mergedProps.orientation}
			{...others}
		/>
	);
}
