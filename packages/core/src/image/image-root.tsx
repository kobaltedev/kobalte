/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/21a7c97dc8efa79fecca36428eec49f187294085/packages/react/avatar/src/Avatar.tsx
 */

import type { ValidComponent } from "@solidjs/web";
import { createSignal, omit, untrack } from "solid-js";

import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";
import { ImageContext, type ImageContextValue } from "./image-context.tsx";
import type { ImageLoadingStatus } from "./types.ts";

export interface ImageRootOptions {
	/**
	 * The delay (in ms) before displaying the image fallback.
	 * Useful if you notice a flash during loading for delaying rendering,
	 * so it only appears for those with slower internet connections.
	 */
	fallbackDelay?: number;

	/**
	 * A callback providing information about the loading status of the image.
	 * This is useful in case you want to control more precisely what to render as the image is loading.
	 */
	onLoadingStatusChange?: (status: ImageLoadingStatus) => void;
}

export interface ImageRootCommonProps<_T extends HTMLElement = HTMLElement> {}

export interface ImageRootRenderProps extends ImageRootCommonProps {}

export type ImageRootProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ImageRootOptions & Partial<ImageRootCommonProps<ElementOf<T>>>;

/**
 * An image element with an optional fallback for loading and error status.
 */
export function ImageRoot<T extends ValidComponent = "span">(
	props: PolymorphicProps<T, ImageRootProps<T>>,
) {
	const others = omit(
		props as ImageRootProps,
		"fallbackDelay",
		"onLoadingStatusChange",
	);

	const [imageLoadingStatus, setImageLoadingStatus] =
		createSignal<ImageLoadingStatus>("idle");

	const context: ImageContextValue = {
		fallbackDelay: () => props.fallbackDelay,
		imageLoadingStatus,
		onImageLoadingStatusChange: (status) => {
			setImageLoadingStatus(status);
			untrack(() => props.onLoadingStatusChange)?.(status);
		},
		onImageUnmount: () => setImageLoadingStatus("idle"),
	};

	return (
		<ImageContext value={context}>
			<Polymorphic<ImageRootRenderProps> as="span" {...others} />
		</ImageContext>
	);
}
