import { renderToString } from "@solidjs/web";
import { describe, expect, it, vi } from "vitest";

import * as TimeField from ".";

describe("TimeField (SSR)", () => {
	it("renders segments without SERVER_WRITE warnings", () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		try {
			const html = renderToString(() => (
				<TimeField.Root defaultValue={{ hour: 14, minute: 30 }}>
					<TimeField.Label>Time</TimeField.Label>
					<TimeField.Input>
						{(segment) => <TimeField.Segment segment={segment()} />}
					</TimeField.Input>
				</TimeField.Root>
			));

			expect(html).toContain("Time");
			expect(warnSpy).not.toHaveBeenCalled();
		} finally {
			warnSpy.mockRestore();
		}
	});
});
