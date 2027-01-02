import { hydrate } from "@solidjs/web";
import { flush } from "solid-js";
import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	inject,
	it,
	vi,
} from "vitest";
import type { SSRFixtureResult } from "../test-hydrate-setup.ts";

declare module "vitest" {
	export interface ProvidedContext {
		ssrFixtures: Record<string, SSRFixtureResult>;
		ssrHydrationScript: string;
	}
}

import { HYDRATION_FIXTURES } from "./hydration-fixtures.tsx";
import { DEFAULT_NOSCRIPT_CSS_FALLBACK } from "./otp-field/otp-field-style.ts";
import * as Toast from "./toast/index.tsx";
import { toaster } from "./toast/toaster.ts";

let originalResizeObserverDescriptor: PropertyDescriptor | undefined;

beforeAll(() => {
	originalResizeObserverDescriptor = Object.getOwnPropertyDescriptor(
		globalThis,
		"ResizeObserver",
	);
	Object.defineProperty(globalThis, "ResizeObserver", {
		configurable: true,
		enumerable: true,
		writable: true,
		value: class ResizeObserver {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	});
});

afterAll(() => {
	if (originalResizeObserverDescriptor) {
		Object.defineProperty(
			globalThis,
			"ResizeObserver",
			originalResizeObserverDescriptor,
		);
	} else {
		Reflect.deleteProperty(globalThis, "ResizeObserver");
	}
});

function runInlineScripts(html: string) {
	// Reset Solid's hydration global before executing the bootstrap + serialized scripts.
	delete (globalThis as any)._$HY;
	const bootstrapHtml = inject("ssrHydrationScript");
	const extractScripts = (markup: string) => {
		const scripts: string[] = [];
		const re = /<script[^>]*>([\s\S]*?)<\/script>/gi;
		let match: RegExpExecArray | null = re.exec(markup);
		while (match !== null) {
			if (match[1]) {
				scripts.push(match[1]);
			}
			match = re.exec(markup);
		}
		return scripts;
	};
	for (const code of [
		...extractScripts(bootstrapHtml),
		...extractScripts(html),
	]) {
		// biome-ignore lint/security/noGlobalEval: executing Solid's own SSR hydration script in jsdom test harness
		globalThis.eval(code);
	}
}

function hydrateFixture(name: string) {
	const ssrFixtures = inject("ssrFixtures");
	const ssr = ssrFixtures[name];
	if (!ssr) {
		throw new Error(`Missing SSR fixture output for "${name}"`);
	}

	const container = document.createElement("div");
	document.body.appendChild(container);
	container.innerHTML = ssr.html;
	runInlineScripts(ssr.html);

	const ssrAfterNode = container.querySelector('[data-testid="after"]');
	const ssrAfterId = ssrAfterNode?.getAttribute("id");

	const warnings: string[] = [];
	const errors: string[] = [];
	const warnSpy = vi.spyOn(console, "warn").mockImplementation((...args) => {
		warnings.push(args.map(String).join(" "));
	});
	const errorSpy = vi.spyOn(console, "error").mockImplementation((...args) => {
		errors.push(args.map(String).join(" "));
	});

	const Fixture = HYDRATION_FIXTURES[name]!;
	let dispose: (() => void) | undefined;
	try {
		dispose = hydrate(() => Fixture(), container);
		flush();
	} finally {
		warnSpy.mockRestore();
		errorSpy.mockRestore();
	}

	return {
		ssr,
		container,
		ssrAfterNode,
		ssrAfterId,
		warnings,
		errors,
		cleanup: () => {
			dispose?.();
			container.remove();
		},
	};
}

describe("Solid 2.0 end-to-end SSR -> hydrate()", () => {
	afterEach(() => {
		toaster.clear();
		localStorage.clear();
	});

	for (const name of Object.keys(HYDRATION_FIXTURES)) {
		it(`hydrates "${name}" with zero SSR/client warnings and preserves sibling DOM & IDs`, () => {
			const res = hydrateFixture(name);
			try {
				expect(res.ssr.errors).toEqual([]);
				expect(res.ssr.warnings).toEqual([]);
				expect(res.errors).toEqual([]);
				expect(res.warnings).toEqual([]);

				const hydratedAfterNode = res.container.querySelector(
					'[data-testid="after"]',
				);
				expect(hydratedAfterNode).toBe(res.ssrAfterNode);
				expect(hydratedAfterNode?.getAttribute("id")).toBe(res.ssrAfterId);
			} finally {
				res.cleanup();
			}
		});
	}

	it("renders JSX display labels on the server and after hydration", () => {
		const res = hydrateFixture("valueDisplayLabels");
		try {
			const server = document.createElement("div");
			server.innerHTML = res.ssr.html;
			for (const container of [server, res.container]) {
				const labels = Array.from(
					container.querySelectorAll("strong"),
					(label) => label.textContent,
				);
				expect(labels).toEqual(["20", "30", "40", "50", "60"]);
			}
		} finally {
			res.cleanup();
		}
	});

	it("hydrates ColorModeProvider cleanly when localStorage disagrees with server fallback", () => {
		localStorage.setItem("kb-color-mode", "dark");
		const res = hydrateFixture("colorMode");
		try {
			expect(res.warnings).toEqual([]);
			expect(res.errors).toEqual([]);
			expect(
				res.container.querySelector('[data-testid="color-mode"]')?.textContent,
			).toBe("dark");
		} finally {
			res.cleanup();
		}
	});

	it("hydrates useLocale cleanly when navigator.language disagrees with server en-US", () => {
		const languageSpy = vi
			.spyOn(navigator, "language", "get")
			.mockReturnValue("fr-FR");
		try {
			const res = hydrateFixture("i18nDefaultLocale");
			try {
				expect(res.warnings).toEqual([]);
				expect(res.errors).toEqual([]);
				expect(
					res.container.querySelector('[data-testid="locale"]')?.textContent,
				).toBe("fr-FR:ltr");
			} finally {
				res.cleanup();
			}
		} finally {
			languageSpy.mockRestore();
		}
	});

	it("hydrates Toast.Region cleanly even when a toast is queued before hydrate()", () => {
		toaster.show((props) => (
			<Toast.Root toastId={props.toastId}>
				<Toast.Title data-testid="pre-toast">Queued before hydrate</Toast.Title>
			</Toast.Root>
		));

		const res = hydrateFixture("toast");
		try {
			expect(res.warnings).toEqual([]);
			expect(res.errors).toEqual([]);
			expect(
				res.container.querySelector('[data-testid="pre-toast"]')?.textContent,
			).toBe("Queued before hydrate");
		} finally {
			res.cleanup();
		}
	});

	it("omits today marker during SSR and applies it after Calendar hydrates", () => {
		const res = hydrateFixture("calendarToday");
		try {
			expect(res.ssr.html).not.toContain("data-today");
			expect(res.ssr.html).not.toContain('aria-current="date"');
			expect(res.warnings).toEqual([]);
			expect(res.errors).toEqual([]);
			expect(res.container.querySelector("[data-today]")).not.toBeNull();
			expect(
				res.container.querySelector('[aria-current="date"]'),
			).not.toBeNull();
		} finally {
			res.cleanup();
		}
	});

	it("hydrates Drawer cleanly and attaches interactive trigger handlers", () => {
		const res = hydrateFixture("drawer");
		try {
			expect(res.warnings).toEqual([]);
			expect(res.errors).toEqual([]);
			const trigger = res.container.querySelector<HTMLButtonElement>(
				'[data-testid="trigger"]',
			);
			expect(trigger).not.toBeNull();
			trigger!.click();
			flush();
			expect(
				res.container.querySelector('[data-testid="content"]'),
			).not.toBeNull();
		} finally {
			res.cleanup();
		}
	});

	it("preserves OTPField noscript fallback node across SSR and hydration", () => {
		const res = hydrateFixture("otpField");
		try {
			const noscript = /<noscript(?:\s[^>]*)?>([\s\S]*?)<\/noscript>/.exec(
				res.ssr.html,
			);
			expect(noscript?.[1]).toBe(
				`<style>${DEFAULT_NOSCRIPT_CSS_FALLBACK}</style>`,
			);
			expect(res.warnings).toEqual([]);
			expect(res.errors).toEqual([]);
			expect(res.container.querySelector("noscript")).not.toBeNull();
			expect(res.container.querySelector("noscript style")).toBeNull();
		} finally {
			res.cleanup();
		}
	});
});
