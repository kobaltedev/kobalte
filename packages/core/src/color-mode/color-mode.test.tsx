import { captureReactivityDiagnostics } from "@kobalte/tests";
import { render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";

import {
	type ColorModeContextType,
	ColorModeProvider,
	type ColorModeStorageManager,
	type ConfigColorMode,
	cookieStorageManagerSSR,
	useColorMode,
} from "./index.tsx";

function createMemoryManager(initial: ConfigColorMode) {
	let stored: ConfigColorMode = initial;
	const manager: ColorModeStorageManager = {
		ssr: false,
		type: "localStorage",
		get: () => stored,
		set: (value) => {
			stored = value;
		},
	};
	return manager;
}

describe("ColorModeProvider", () => {
	afterEach(() => {
		delete document.documentElement.dataset.kbTheme;
		document.documentElement.style.colorScheme = "";
	});

	it("follows a signal-driven storageManager and disableTransitionOnChange without reactivity diagnostics", () => {
		const diagnostics = captureReactivityDiagnostics();

		try {
			const light = createMemoryManager("light");
			const dark = createMemoryManager("dark");
			const [manager, setManager] = createSignal(light);
			const [disableTransition, setDisableTransition] = createSignal(true);

			render(() => (
				<ColorModeProvider
					initialColorMode="light"
					storageManager={manager()}
					disableTransitionOnChange={disableTransition()}
				>
					<div />
				</ColorModeProvider>
			));
			flush();

			expect(document.documentElement.dataset.kbTheme).toBe("light");
			expect(diagnostics.messages()).toEqual([]);

			setDisableTransition(false);
			setManager(dark);
			flush();

			expect(document.documentElement.dataset.kbTheme).toBe("dark");
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it("keeps a toggled mode when disableTransitionOnChange changes", () => {
		const diagnostics = captureReactivityDiagnostics();

		try {
			// A static cookie string: get() keeps returning "light" after a toggle.
			const manager = cookieStorageManagerSSR("kb-color-mode=light");
			const [disableTransition, setDisableTransition] = createSignal(true);
			let context!: ColorModeContextType;

			const Consumer = () => {
				context = useColorMode();
				return null;
			};

			render(() => (
				<ColorModeProvider
					storageManager={manager}
					disableTransitionOnChange={disableTransition()}
				>
					<Consumer />
				</ColorModeProvider>
			));
			flush();

			expect(context.colorMode()).toBe("light");

			context.toggleColorMode();
			flush();

			expect(context.colorMode()).toBe("dark");
			expect(document.documentElement.dataset.kbTheme).toBe("dark");

			setDisableTransition(false);
			flush();

			expect(context.colorMode()).toBe("dark");
			expect(document.documentElement.dataset.kbTheme).toBe("dark");
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});
});
