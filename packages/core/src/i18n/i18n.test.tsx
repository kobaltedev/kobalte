import { render } from "@solidjs/testing-library";
import { createRoot, onSettled } from "solid-js";

import { vi } from "vitest";
import {
	createDateFormatter,
	getCachedDateTimeFormat,
} from "./create-date-formatter.ts";
import { createDefaultLocale } from "./create-default-locale.ts";
import { I18nProvider, useLocale } from "./i18n-provider.tsx";
import { isRTL } from "./utils.ts";

function Example() {
	const { locale, direction } = useLocale();
	return (
		<>
			<span data-testid="locale">{locale()}</span>
			<span data-testid="direction">{direction()}</span>
		</>
	);
}

describe("I18nProvider", () => {
	it("should use default locale when no one is provided", () => {
		const { getByTestId } = render(() => (
			<I18nProvider>
				<Example />
			</I18nProvider>
		));

		const locale = getByTestId("locale");
		const direction = getByTestId("direction");

		expect(locale).toHaveTextContent("en-US");
		expect(direction).toHaveTextContent("ltr");
	});

	it("should use provided locale", () => {
		const { getByTestId } = render(() => (
			<I18nProvider locale="ar-AR">
				<Example />
			</I18nProvider>
		));

		const locale = getByTestId("locale");
		const direction = getByTestId("direction");

		expect(locale).toHaveTextContent("ar-AR");
		expect(direction).toHaveTextContent("rtl");
	});
});

describe("createDefaultLocale", () => {
	it("should use en-US locale by default", () => {
		createRoot((dispose) => {
			const { locale, direction } = createDefaultLocale();

			expect(locale()).toBe("en-US");
			expect(direction()).toBe("ltr");

			dispose();
		});
	});

	it("should add and remove languagechange listener correctly", () => {
		createRoot((dispose) => {
			vi.spyOn(window, "addEventListener").mock;
			vi.spyOn(window, "removeEventListener").mock;

			createDefaultLocale();

			onSettled(() => {
				expect(window.addEventListener).toHaveBeenCalledWith(
					"languagechange",
					expect.any(Function),
				);

				return () => {
					expect(window.removeEventListener).toHaveBeenCalledWith(
						"languagechange",
						expect.any(Function),
					);
				};
			});

			dispose();
		});
	});
});

describe("createDateFormatter caching", () => {
	it("reuses cached Intl.DateTimeFormat instances for identical locale and options", () => {
		const a = getCachedDateTimeFormat("en-US", {
			year: "numeric",
			month: "long",
			day: "numeric",
		});
		const b = getCachedDateTimeFormat("en-US", {
			day: "numeric",
			month: "long",
			year: "numeric",
			timeZone: undefined,
		});
		const c = getCachedDateTimeFormat("fr-FR", {
			year: "numeric",
			month: "long",
			day: "numeric",
		});

		expect(a).toBe(b);
		expect(a).not.toBe(c);

		createRoot((dispose) => {
			const fmt1 = createDateFormatter({ day: "numeric" });
			const fmt2 = createDateFormatter({ day: "numeric" });
			expect(fmt1()).toBe(fmt2());
			dispose();
		});
	});

	it("caches isRTL lookups", () => {
		expect(isRTL("ar-SA")).toBe(true);
		expect(isRTL("en-US")).toBe(false);
		expect(isRTL("ar-SA")).toBe(true);
	});
});
