import { renderToString } from "@solidjs/web";
import { describe, expect, it, vi } from "vitest";

import * as Command from "./index.tsx";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

function Example(props: { defaultSearch?: string }) {
	return (
		<Command.Root label="Commands" defaultSearch={props.defaultSearch}>
			<Command.Input />
			<Command.List>
				<Command.Empty>No results.</Command.Empty>
				<Command.Group heading="Files">
					<Command.Item value="Open file">Open file</Command.Item>
					<Command.Item value="Close file">Close file</Command.Item>
				</Command.Group>
				<Command.Separator />
				<Command.Item value="Settings">Settings</Command.Item>
			</Command.List>
		</Command.Root>
	);
}

describe("Command (SSR)", () => {
	it("renders the combobox, listbox and items on the server", () => {
		const warn = vi.spyOn(console, "warn");

		try {
			const html = renderToString(() => <Example />);

			expect(html).toContain('role="combobox"');
			expect(html).toContain('aria-expanded="true"');
			expect(html).toContain('role="listbox"');
			expect(
				attr(html, "role").filter((role) => role === "option"),
			).toHaveLength(3);
			expect(html).toContain("data-kb-command-separator");
			expect(html).toContain("Files");

			// The input controls the list and is labelled by the hidden label.
			const ids = attr(html, "id");
			const listId = ids.find((id) => id.endsWith("-list"));
			const labelId = ids.find((id) => id.endsWith("-label"));
			expect(attr(html, "aria-controls")).toEqual([listId]);
			expect(attr(html, "aria-labelledby")).toContain(labelId);
			expect(attr(html, "for")).toEqual([
				ids.find((id) => id.endsWith("-input")),
			]);

			// Empty needs the client-side item registry, so it never renders here,
			// and the live region starts empty.
			expect(html).not.toContain("No results.");
			expect(html).toContain('role="status"');

			expect(
				warn.mock.calls.filter((call) =>
					String(call[0]).includes("SERVER_WRITE"),
				),
			).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	it("filters items with a value when there is a default search", () => {
		const html = renderToString(() => <Example defaultSearch="file" />);

		expect(html).toContain("Open file");
		expect(html).toContain("Close file");
		expect(html).not.toContain(">Settings<");
		// separators are hidden while searching
		expect(html).not.toContain("data-kb-command-separator");
	});
});
