import { renderToString } from "@solidjs/web";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as Select from ".";

function attr(html: string, name: string): string[] {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return [...html.matchAll(new RegExp(`\\b${escaped}="([^"]*)"`, "g"))].map(
		(m) => m[1],
	);
}

function renderSelect() {
	return renderToString(() => (
		<Select.Root<string>
			options={["Apple", "Banana"]}
			placeholder="Pick a fruit"
			itemComponent={(props) => (
				<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
			)}
		>
			<Select.Label>Fruit</Select.Label>
			<Select.Trigger aria-label="Fruit picker">
				<Select.Value<string>>{(state) => state.selectedOption()}</Select.Value>
			</Select.Trigger>
		</Select.Root>
	));
}

describe("Select (SSR)", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("does not write a signal while rendering on the server", () => {
		const warn = vi.spyOn(console, "warn");
		const error = vi.spyOn(console, "error");

		renderSelect();

		const messages = [...warn.mock.calls, ...error.mock.calls].map((args) =>
			args.map(String).join(" "),
		);
		expect(messages.filter((m) => m.includes("SERVER_WRITE"))).toEqual([]);
		expect(warn).not.toHaveBeenCalled();
		expect(error).not.toHaveBeenCalled();
	});

	it("labels the trigger from the label and its own aria-label", () => {
		const html = renderSelect();

		const ids = attr(html, "id");
		const triggerId = ids.find((id) => id.endsWith("-trigger"));
		const labelledBy = attr(html, "aria-labelledby")
			.flatMap((v) => v.split(" "))
			.filter(Boolean);

		expect(triggerId).toBeDefined();
		// The trigger names itself (aria-label) and the derivation registered by
		// the trigger is visible in the server-rendered HTML.
		expect(labelledBy).toContain(triggerId);
	});
});
