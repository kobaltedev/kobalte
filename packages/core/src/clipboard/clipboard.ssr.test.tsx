import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Clipboard from "./index.tsx";

describe("Clipboard (SSR)", () => {
	it("renders without touching browser-only APIs", () => {
		const html = renderToString(() => (
			<Clipboard.Root id="share" value="https://kobalte.dev">
				<Clipboard.ValueText />
				<Clipboard.Trigger>
					<Clipboard.Indicator fallback="Copy">Copied</Clipboard.Indicator>
				</Clipboard.Trigger>
			</Clipboard.Root>
		));

		expect(html).toContain('id="share"');
		expect(html).toContain('id="share-value-text"');
		expect(html).toContain("https://kobalte.dev");
		expect(html).toContain("<button");
		expect(html).toContain("Copy");
		expect(html).not.toContain("Copied");
		expect(html).not.toContain("data-copied");
	});
});
