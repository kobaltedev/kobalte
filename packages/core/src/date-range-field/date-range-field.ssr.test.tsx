import { renderToString } from "@solidjs/web";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as DateRangeField from "./index.tsx";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1]!,
	);
}

function renderExample() {
	return renderToString(() => (
		<DateRangeField.Root
			startName="from"
			endName="to"
			defaultValue={{ start: new Date(2025, 0, 1), end: new Date(2025, 0, 5) }}
		>
			<DateRangeField.Label>Trip dates</DateRangeField.Label>
			<DateRangeField.Input type="start">
				{(segment) => <DateRangeField.Segment segment={segment()} />}
			</DateRangeField.Input>
			<DateRangeField.Separator />
			<DateRangeField.Input type="end">
				{(segment) => <DateRangeField.Segment segment={segment()} />}
			</DateRangeField.Input>
			<DateRangeField.HiddenInputs />
		</DateRangeField.Root>
	));
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("DateRangeField (SSR)", () => {
	it("renders the hidden inputs with their values", () => {
		const html = renderExample();

		expect(attr(html, "name")).toEqual(["from", "to"]);
		expect(attr(html, "value")).toEqual(["2025-01-01", "2025-01-05"]);
	});

	it("renders both sides and the separator", () => {
		const html = renderExample();

		expect(attr(html, "aria-label")).toEqual(
			expect.arrayContaining(["Start date", "End date"]),
		);
		expect(html).toContain("2025");
		expect(html).toContain('aria-hidden="true">–');
	});

	it("labels the root with the label", () => {
		const html = renderExample();

		const labelId = attr(html, "id").find((id) => id.endsWith("-label"));
		expect(labelId).toBeDefined();

		// The inputs and segments add the label to their own `aria-labelledby` in an effect,
		// as DateField and TimeField do, so only the root carries it in the server HTML.
		expect(attr(html, "aria-labelledby")[0]).toBe(labelId);
	});

	it("does not write signals on the server", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const error = vi.spyOn(console, "error").mockImplementation(() => {});

		renderExample();

		const output = [...warn.mock.calls, ...error.mock.calls].flat().join(" ");
		expect(output).not.toContain("SERVER_WRITE");
		expect(error).not.toHaveBeenCalled();
	});
});
