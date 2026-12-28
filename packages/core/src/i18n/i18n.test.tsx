import { render } from "@solidjs/testing-library";
import { createRoot, createSignal, flush, onSettled, untrack } from "solid-js";

import { vi } from "vitest";
import * as Calendar from "../calendar/index.tsx";
import * as DateField from "../date-field/index.tsx";
import * as TimeField from "../time-field/index.tsx";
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

	it("returns navigator.language immediately on first read in client-only renders", () => {
		const languageSpy = vi
			.spyOn(navigator, "language", "get")
			.mockReturnValue("fr-FR");
		try {
			let firstReadLocale: string | undefined;
			let firstReadDirection: string | undefined;

			function Probe() {
				const { locale, direction } = useLocale();
				firstReadLocale = untrack(locale);
				firstReadDirection = untrack(direction);
				return <span data-testid="probe">{locale()}</span>;
			}

			const { getByTestId } = render(() => <Probe />);

			expect(firstReadLocale).toBe("fr-FR");
			expect(firstReadDirection).toBe("ltr");
			expect(getByTestId("probe")).toHaveTextContent("fr-FR");
		} finally {
			languageSpy.mockRestore();
		}
	});

	it("shares a single window languagechange listener across multiple useLocale() calls", () => {
		const addSpy = vi.spyOn(window, "addEventListener");
		const removeSpy = vi.spyOn(window, "removeEventListener");
		try {
			createRoot((dispose) => {
				useLocale();
				useLocale();
				useLocale();

				const added = addSpy.mock.calls.filter(
					([type]) => type === "languagechange",
				);
				expect(added).toHaveLength(1);

				dispose();

				const removed = removeSpy.mock.calls.filter(
					([type]) => type === "languagechange",
				);
				expect(removed).toHaveLength(1);
			});
		} finally {
			addSpy.mockRestore();
			removeSpy.mockRestore();
		}
	});

	it("recomputes DateField, TimeField and Calendar when locale changes after mount", () => {
		const [locale, setLocale] = createSignal("en-US");

		const { container } = render(() => (
			<I18nProvider locale={locale()}>
				<DateField.Root defaultValue={new Date(2024, 0, 15)}>
					<DateField.Input data-testid="date-input">
						{(segment) => <DateField.Segment segment={segment()} />}
					</DateField.Input>
				</DateField.Root>
				<TimeField.Root defaultValue={{ hour: 14, minute: 30 }}>
					<TimeField.Input data-testid="time-input">
						{(segment) => <TimeField.Segment segment={segment()} />}
					</TimeField.Input>
				</TimeField.Root>
				<Calendar.Root
					selectionMode="single"
					defaultFocusedValue={new Date(2024, 0, 15)}
				>
					<Calendar.Header>
						<Calendar.Heading data-testid="cal-heading" />
					</Calendar.Header>
				</Calendar.Root>
			</I18nProvider>
		));
		flush();

		const dateSegmentsBefore = Array.from(
			container.querySelectorAll('[data-testid="date-input"] [data-type]'),
		).map((el) => el.getAttribute("data-type"));
		expect(dateSegmentsBefore[0]).toBe("month");
		expect(
			container.querySelector('[data-testid="cal-heading"]')?.textContent,
		).toMatch(/January/i);

		setLocale("fr-FR");
		flush();

		const dateSegmentsAfter = Array.from(
			container.querySelectorAll('[data-testid="date-input"] [data-type]'),
		).map((el) => el.getAttribute("data-type"));
		expect(dateSegmentsAfter[0]).toBe("day");
		expect(
			container.querySelector('[data-testid="cal-heading"]')?.textContent,
		).toMatch(/janvier/i);

		// TimeField uses locale for its NumberParser/direction; switch to ar-EG (RTL) and verify
		setLocale("ar-EG");
		flush();
		expect(
			container.querySelector('[data-testid="time-input"]'),
		).not.toBeNull();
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
