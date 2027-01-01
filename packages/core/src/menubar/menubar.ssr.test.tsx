import { renderToString } from "@solidjs/web";
import { describe, expect, it, vi } from "vitest";

import * as Menubar from ".";

describe("Menubar (SSR)", () => {
	it("renders MenuTrigger inside Menubar without SERVER_WRITE warnings", () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		try {
			const html = renderToString(() => (
				<Menubar.Root>
					<Menubar.Menu value="file">
						<Menubar.Trigger>File</Menubar.Trigger>
						<Menubar.Portal>
							<Menubar.Content>
								<Menubar.Item>New</Menubar.Item>
							</Menubar.Content>
						</Menubar.Portal>
					</Menubar.Menu>
				</Menubar.Root>
			));

			expect(html).toContain("File");
			expect(warnSpy).not.toHaveBeenCalled();
		} finally {
			warnSpy.mockRestore();
		}
	});
});
