import { renderToString } from "@solidjs/web";
import { describe, expect, it } from "vitest";

import * as Chip from "./index.tsx";

describe("Chip (SSR)", () => {
	it("renders a static chip as a Badge", () => {
		const html = renderToString(() => <Chip.Root>Design</Chip.Root>);

		expect(html).toContain("<span");
		expect(html).toContain('role="status"');
		expect(html).not.toContain("tabindex=");
	});

	it("renders a checkable chip as a label around a checked checkbox input", () => {
		const html = renderToString(() => (
			<Chip.Root defaultChecked>Solid</Chip.Root>
		));

		expect(html).toContain("<label");
		expect(html).toContain('type="checkbox"');
		expect(html).toContain("checked");
		expect(html).toContain("data-checked");
		expect(html).not.toContain('role="group"');
	});

	it("renders a single selection group as a radiogroup with the default value checked", () => {
		const html = renderToString(() => (
			<Chip.Group name="framework" defaultValue="solid" aria-label="Framework">
				<Chip.Root value="react">React</Chip.Root>
				<Chip.Root value="solid">Solid</Chip.Root>
			</Chip.Group>
		));

		expect(html).toContain('role="radiogroup"');
		expect(html.match(/type="radio"/g)).toHaveLength(2);
		expect(html.match(/name="framework"/g)).toHaveLength(2);
		const checked = html.match(/<label[^>]*data-checked[^>]*>/g) ?? [];
		expect(checked).toHaveLength(1);
		// The checked chip is the second one ("solid").
		expect(html.indexOf(checked[0]!)).toBeGreaterThan(html.indexOf("React"));
	});

	it("renders a multiple selection group as a group of checkboxes", () => {
		const html = renderToString(() => (
			<Chip.Group multiple name="tags" defaultValue={["react", "solid"]}>
				<Chip.Root value="react">React</Chip.Root>
				<Chip.Root value="solid">Solid</Chip.Root>
				<Chip.Root value="vue">Vue</Chip.Root>
			</Chip.Group>
		));

		expect(html).toContain('role="group"');
		expect(html.match(/type="checkbox"/g)).toHaveLength(3);
		expect(html.match(/<label[^>]*data-checked[^>]*>/g)).toHaveLength(2);
	});

	it("renders Chip.Delete with its accessible label", () => {
		const html = renderToString(() => (
			<Chip.Root>
				Tag
				<Chip.Delete />
			</Chip.Root>
		));

		expect(html).toContain("<button");
		expect(html).toContain('aria-label="Remove"');
	});
});
