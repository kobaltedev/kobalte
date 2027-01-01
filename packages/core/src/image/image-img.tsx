/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/21a7c97dc8efa79fecca36428eec49f187294085/packages/react/avatar/src/Avatar.tsx
 */

import type { ValidComponent } from "@solidjs/web";
import { createEffect, createSignal, onSettled, Show, untrack } from "solid-js";
import {
	type ElementOf,
	Polymorphic,
	type PolymorphicProps,
} from "../polymorphic/index.tsx";

import { useImageContext } from "./image-context.tsx";
import type { ImageLoadingStatus } from "./types.ts";

export interface ImageImgOptions {}

export interface ImageImgCommonProps<_T extends HTMLElement = HTMLElement> {
	src?: string;
}

export interface ImageImgRenderProps extends ImageImgCommonProps {}

export type ImageImgProps<
	T extends ValidComponent | HTMLElement = HTMLElement,
> = ImageImgOptions & Partial<ImageImgCommonProps<ElementOf<T>>>;

/**
 * The image to render. By default, it will only render when it has loaded.
 */
export function ImageImg<T extends ValidComponent = "img">(
	props: PolymorphicProps<T, ImageImgProps<T>>,
) {
	const context = useImageContext();

	const [loadingStatus, setLoadingStatus] =
		createSignal<ImageLoadingStatus>("idle");

	createEffect(
		() => props.src,
		(src) => {
			if (!src) {
				setLoadingStatus("error");
				return;
			}

			let isMounted = true;
			const image = new window.Image();

			const updateStatus = (status: ImageLoadingStatus) => () => {
				if (!isMounted) {
					return;
				}

				setLoadingStatus(status);
			};

			setLoadingStatus("loading");
			// Read untracked: changing these alone should not reload the image.
			const { crossOrigin, referrerPolicy } = untrack(() => ({
				crossOrigin: props.crossOrigin,
				referrerPolicy: props.referrerPolicy,
			}));
			if (crossOrigin !== undefined) {
				image.crossOrigin = crossOrigin;
			}
			if (referrerPolicy !== undefined) {
				image.referrerPolicy = referrerPolicy;
			}
			image.onload = updateStatus("loaded");
			image.onerror = updateStatus("error");
			image.src = src;

			return () => {
				isMounted = false;
			};
		},
	);

	createEffect(
		() => loadingStatus(),
		(imageLoadingStatus) => {
			if (imageLoadingStatus !== "idle") {
				context.onImageLoadingStatusChange(imageLoadingStatus);
			}
		},
	);

	// Without an image, the fallback has to show again.
	onSettled(() => () => context.onImageUnmount());

	return (
		<Show when={loadingStatus() === "loaded"}>
			<Polymorphic<ImageImgRenderProps>
				as="img"
				{...(props as ImageImgProps)}
			/>
		</Show>
	);
}
