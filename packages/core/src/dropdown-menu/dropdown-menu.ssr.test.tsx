import { renderToString } from "@solidjs/web";
import { describe, expect, it, vi } from "vitest";

import * as DropdownMenu from ".";

describe("DropdownMenu (SSR)", () => {
	it("renders an open menu without SERVER_WRITE warnings on SSR cleanup", () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		try {
			const html = renderToString(() => (
				<DropdownMenu.Root defaultOpen>
					<DropdownMenu.Trigger>Menu</DropdownMenu.Trigger>
					<DropdownMenu.Content>
						<DropdownMenu.Item>One</DropdownMenu.Item>
						<DropdownMenu.Item>Two</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			));

			expect(html).toContain("Menu");
			expect(html).toContain("One");
			expect(warnSpy).not.toHaveBeenCalled();
		} finally {
			warnSpy.mockRestore();
		}
	});
});
