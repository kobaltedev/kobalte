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
	// Keep first so Solid's deduplicated SERVER_WRITE warning is always captured on first render.
	it("does not write signals on the server", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const error = vi.spyOn(console, "error").mockImplementation(() => {});

		renderExample();

		const output = [...warn.mock.calls, ...error.mock.calls].flat().join(" ");
		expect(output).not.toContain("SERVER_WRITE");
		expect(error).not.toHaveBeenCalled();
	});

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

	it("labels the root and inputs with the label and links the value description", () => {
		const html = renderExample();

		const ids = new Set(attr(html, "id"));
		const labelId = [...ids].find((id) => id.endsWith("-label"));
		const valueDescriptionId = [...ids].find((id) =>
			id.endsWith("-value-description"),
		);

		expect(labelId).toBeDefined();
		expect(valueDescriptionId).toBeDefined();
		expect(attr(html, "aria-labelledby")[0]).toBe(labelId);
		expect(attr(html, "aria-describedby")[0]).toContain(valueDescriptionId!);

		// Every referenced value-description id must exist in the rendered HTML.
		for (const describedBy of attr(html, "aria-describedby")) {
			for (const id of describedBy.split(/\s+/).filter(Boolean)) {
				if (id.endsWith("-value-description")) {
					expect(ids.has(id)).toBe(true);
				}
			}
		}
	});
});
