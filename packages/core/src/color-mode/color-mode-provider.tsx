/*
 * Original code by Chakra UI
 * MIT Licensed, Copyright (c) 2019 Segun Adebayo.
 *
 * Credits to the Chakra UI team:
 * https://github.com/chakra-ui/chakra-ui/blob/main/packages/color-mode/src/color-mode-provider.tsx
 */

import { createEffect, createSignal, onCleanup, untrack } from "solid-js";

import { ColorModeContext } from "./color-mode-context.tsx";
import { localStorageManager } from "./storage-manager.ts";
import type {
	ColorMode,
	ColorModeContextType,
	ColorModeProviderProps,
	ColorModeStorageManager,
	ConfigColorMode,
} from "./types.ts";
import {
	addColorModeListener,
	FALLBACK_COLOR_MODE_VALUE,
	getInitialColorMode,
	getSystemColorMode,
	setColorModeDataset,
} from "./utils.ts";

/**
 * Provides context for the color mode based on config in `theme`
 * Returns the color mode and function to toggle the color mode
 */
export function ColorModeProvider(props: ColorModeProviderProps) {
	const fallbackColorMode = () =>
		props.initialColorMode ?? FALLBACK_COLOR_MODE_VALUE;
	const colorModeManager = () => props.storageManager ?? localStorageManager;
	let colorModeListenerCleanupFn: (() => unknown) | undefined;

	// A one-time initial read: the effect below follows later manager changes.
	const [colorMode, rawSetColorMode] = createSignal(
		getInitialColorMode(untrack(colorModeManager)),
	);

	const applyColorModeWith = (
		value: ColorMode,
		disableTransition: boolean | undefined,
	) => {
		rawSetColorMode(value);

		setColorModeDataset(value, disableTransition);
	};

	// Called from the system color scheme listener, outside any effect.
	const applyColorMode = (value: ColorMode) =>
		applyColorModeWith(value, props.disableTransitionOnChange);

	// The manager and the transition flag are passed in, so the effect below
	// can read the manager in its compute half and the flag untracked.
	const setColorModeWith = (
		value: ConfigColorMode,
		manager: ColorModeStorageManager,
		disableTransition: boolean | undefined,
	) => {
		if (colorModeListenerCleanupFn) {
			colorModeListenerCleanupFn();
			colorModeListenerCleanupFn = undefined;
		}

		const isSystem = value === "system";

		if (isSystem) {
			colorModeListenerCleanupFn = addColorModeListener(applyColorMode);
		}

		applyColorModeWith(
			isSystem ? getSystemColorMode() : value,
			disableTransition,
		);
		manager.set(value);
	};

	// The public setter, called from event handlers.
	const setColorMode = (value: ConfigColorMode) =>
		setColorModeWith(
			value,
			colorModeManager(),
			props.disableTransitionOnChange,
		);

	const toggleColorMode = () => {
		setColorMode(colorMode() === "dark" ? "light" : "dark");
	};

	createEffect(
		() => {
			const manager = colorModeManager();
			return { mode: manager.get() ?? fallbackColorMode(), manager };
		},
		({ mode, manager }) => {
			// The transition flag is read untracked: a change to it alone must not
			// re-apply the stored mode, which can be stale (a static SSR cookie)
			// and would revert a user toggle.
			setColorModeWith(
				mode,
				manager,
				untrack(() => props.disableTransitionOnChange),
			);
		},
	);

	onCleanup(() => {
		// ensure listener is always cleaned when component is destroyed.
		colorModeListenerCleanupFn?.();
	});

	const context: ColorModeContextType = {
		colorMode,
		setColorMode,
		toggleColorMode,
	};

	return <ColorModeContext value={context}>{props.children}</ColorModeContext>;
}
