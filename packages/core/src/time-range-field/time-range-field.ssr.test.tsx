import { renderToString } from "@solidjs/web";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as TimeRangeField from "./index.tsx";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1]!,
	);
}

function renderExample() {
	return renderToString(() => (
		<TimeRangeField.Root
			hourCycle={24}
			startName="opens"
			endName="closes"
			defaultValue={{
				start: { hour: 9, minute: 0 },
				end: { hour: 17, minute: 30 },
			}}
		>
			<TimeRangeField.Label>Opening hours</TimeRangeField.Label>
			<TimeRangeField.Input type="start">
				{(segment) => <TimeRangeField.Segment segment={segment()} />}
			</TimeRangeField.Input>
			<TimeRangeField.Separator />
			<TimeRangeField.Input type="end">
				{(segment) => <TimeRangeField.Segment segment={segment()} />}
			</TimeRangeField.Input>
			<TimeRangeField.HiddenInputs />
		</TimeRangeField.Root>
	));
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("TimeRangeField (SSR)", () => {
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

		expect(attr(html, "name")).toEqual(["opens", "closes"]);
		expect(attr(html, "value")).toEqual(["09:00", "17:30"]);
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

	it("labels both inputs as start and end time", () => {
		expect(attr(renderExample(), "aria-label")).toEqual(
			expect.arrayContaining(["Start time", "End time"]),
		);
	});
});
