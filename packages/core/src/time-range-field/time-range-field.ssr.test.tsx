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
	it("renders the hidden inputs with their values", () => {
		const html = renderExample();

		expect(attr(html, "name")).toEqual(["opens", "closes"]);
		expect(attr(html, "value")).toEqual(["09:00", "17:30"]);
	});

	it("labels the root with the label", () => {
		const html = renderExample();

		const labelId = attr(html, "id").find((id) => id.endsWith("-label"));
		expect(labelId).toBeDefined();

		// The inputs and segments add the label to their own `aria-labelledby` in an effect,
		// as DateField and TimeField do, so only the root carries it in the server HTML.
		expect(attr(html, "aria-labelledby")[0]).toBe(labelId);
	});

	it("labels both inputs as start and end time", () => {
		expect(attr(renderExample(), "aria-label")).toEqual(
			expect.arrayContaining(["Start time", "End time"]),
		);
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
