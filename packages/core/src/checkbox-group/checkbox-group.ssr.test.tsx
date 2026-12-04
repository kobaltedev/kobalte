import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Checkbox from "../checkbox/index.tsx";
import * as CheckboxGroup from "./index.tsx";

describe("CheckboxGroup (SSR)", () => {
	it("renders the group's checked values, name and parent state", () => {
		const html = renderToString(() => (
			<CheckboxGroup.Root
				id="fruits"
				name="fruits"
				allValues={["apple", "banana"]}
				defaultValue={["banana"]}
			>
				<CheckboxGroup.Label>Fruits</CheckboxGroup.Label>
				<Checkbox.Root id="all" parent>
					<Checkbox.Input />
				</Checkbox.Root>
				<Checkbox.Root id="apple" value="apple">
					<Checkbox.Input />
				</Checkbox.Root>
				<Checkbox.Root id="banana" value="banana">
					<Checkbox.Input />
				</Checkbox.Root>
			</CheckboxGroup.Root>
		));

		expect(html).toContain('role="group"');
		expect(html).toContain('aria-labelledby="fruits-label"');

		const inputOf = (id: string) =>
			html.match(new RegExp(`<input[^>]*id="${id}-input"[^>]*>`))?.[0] ?? "";

		expect(inputOf("apple")).toContain('name="fruits"');
		expect(inputOf("apple")).not.toMatch(/\schecked/);
		expect(inputOf("banana")).toContain('name="fruits"');
		expect(inputOf("banana")).toMatch(/\schecked/);

		// The "select all" checkbox is not submitted and is indeterminate.
		expect(inputOf("all")).not.toContain("name=");
		expect(inputOf("all")).toContain("data-indeterminate");
	});
});
