import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { vi } from "vitest";

import * as Accordion from "./accordion/index.tsx";
import * as Checkbox from "./checkbox/index.tsx";
import * as Collapsible from "./collapsible/index.tsx";
import * as Meter from "./meter/index.tsx";
import * as NumberField from "./number-field/index.tsx";
import * as Progress from "./progress/index.tsx";
import * as RadioGroup from "./radio-group/index.tsx";
import * as Separator from "./separator/index.tsx";
import * as Slider from "./slider/index.tsx";
import * as Switch from "./switch/index.tsx";
import * as Tabs from "./tabs/index.tsx";
import * as TextField from "./text-field/index.tsx";
import * as ToggleGroup from "./toggle-group/index.tsx";

/**
 * A part's `ref` is applied once, in the component body. When the caller
 * spreads props from a function (`{...extra}`), Solid's `merge` reads that
 * source through a memo, so a bare `mergedProps.ref` read logs
 * `STRICT_READ_UNTRACKED`. Every part reads it as `untrack(() => x.ref)`,
 * the way `Button.Root` does (#836).
 */

const SRC = __dirname;

function sourceFiles(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) return sourceFiles(path);
		return path.endsWith(".tsx") && !path.includes(".test.") ? [path] : [];
	});
}

/**
 * Every `ref={...}` attribute and `ref: [...]` / `ref: (...)` object entry in a
 * source file, brackets matched across lines.
 */
function refExpressions(source: string) {
	const found: { line: number; expr: string }[] = [];
	for (const match of source.matchAll(/\bref(?:=\{|:\s*[[(])/g)) {
		let i = match.index + match[0].length;
		let depth = 1;
		while (depth > 0) {
			if ("{[(".includes(source[i]!)) depth++;
			else if ("}])".includes(source[i]!)) depth--;
			i++;
		}
		found.push({
			line: source.slice(0, match.index).split("\n").length,
			expr: source.slice(match.index + match[0].length, i - 1),
		});
	}
	return found;
}

// A caller ref read (`mergedProps.ref`, `p.ref`, `(props as X).ref`) that is
// not the argument of `untrack(() => ...)` and not inside a callback guard.
const BARE_REF =
	/(?<!untrack\(\(\) => )(?<!typeof )(?:\(props as \w+\)|\b(?:mergedProps|props|p))\.ref\b(?!\))/;

// These read the ref lazily, inside the ref callback, so nothing is read in the body.
const LAZY = new Set([
	"file-field/file-field-hidden-input.tsx",
	"number-field/number-field-hidden-input.tsx",
]);

describe("caller ref reads", () => {
	it("every part reads the caller's ref untracked", () => {
		const bare = sourceFiles(SRC)
			.filter((file) => !LAZY.has(relative(SRC, file)))
			.flatMap((file) =>
				refExpressions(readFileSync(file, "utf8"))
					.filter(({ expr }) => BARE_REF.test(expr))
					.map(
						({ line, expr }) =>
							`${relative(SRC, file)}:${line}  ref={${expr.replace(/\s+/g, " ").trim()}}`,
					),
			);

		expect(bare).toEqual([]);
	});

	const extra = () => ({ "data-extra": "" });

	// Each part that takes a caller ref gets a function spread. Roots that hand
	// an id down through `generateId` (and NumberField.Input, which reads `as`
	// bare) still log for a reason unrelated to the ref, so they are left plain.
	// Every row opens or checks its parts so each spread part actually mounts;
	// the test asserts that by counting the `data-extra` elements.
	const parts: Record<string, () => JSX.Element> = {
		Accordion: () => (
			<Accordion.Root defaultValue={["a"]}>
				<Accordion.Item value="a">
					<Accordion.Header {...extra}>
						<Accordion.Trigger {...extra}>Trigger</Accordion.Trigger>
					</Accordion.Header>
					<Accordion.Content {...extra}>Content</Accordion.Content>
				</Accordion.Item>
			</Accordion.Root>
		),
		Checkbox: () => (
			<Checkbox.Root defaultChecked>
				<Checkbox.Input {...extra} />
				<Checkbox.Control {...extra}>
					<Checkbox.Indicator {...extra} />
				</Checkbox.Control>
				<Checkbox.Label {...extra}>Label</Checkbox.Label>
			</Checkbox.Root>
		),
		Collapsible: () => (
			<Collapsible.Root defaultOpen>
				<Collapsible.Trigger {...extra}>Trigger</Collapsible.Trigger>
				<Collapsible.Content {...extra}>Content</Collapsible.Content>
			</Collapsible.Root>
		),
		Meter: () => (
			<Meter.Root value={50} {...extra}>
				<Meter.Track {...extra}>
					<Meter.Fill {...extra} />
				</Meter.Track>
			</Meter.Root>
		),
		NumberField: () => (
			<NumberField.Root>
				<NumberField.Input />
				<NumberField.IncrementTrigger {...extra} />
				<NumberField.DecrementTrigger {...extra} />
			</NumberField.Root>
		),
		Progress: () => (
			<Progress.Root value={50} {...extra}>
				<Progress.Track {...extra}>
					<Progress.Fill {...extra} />
				</Progress.Track>
			</Progress.Root>
		),
		RadioGroup: () => (
			<RadioGroup.Root defaultValue="a">
				<RadioGroup.Item value="a">
					<RadioGroup.ItemInput {...extra} />
					<RadioGroup.ItemControl {...extra}>
						<RadioGroup.ItemIndicator {...extra} />
					</RadioGroup.ItemControl>
					<RadioGroup.ItemLabel {...extra}>A</RadioGroup.ItemLabel>
				</RadioGroup.Item>
			</RadioGroup.Root>
		),
		Separator: () => <Separator.Root {...extra} />,
		Slider: () => (
			<Slider.Root>
				<Slider.Track {...extra}>
					<Slider.Fill {...extra} />
					<Slider.Thumb {...extra}>
						<Slider.Input {...extra} />
					</Slider.Thumb>
				</Slider.Track>
			</Slider.Root>
		),
		Switch: () => (
			<Switch.Root>
				<Switch.Input {...extra} />
				<Switch.Control {...extra}>
					<Switch.Thumb {...extra} />
				</Switch.Control>
				<Switch.Label {...extra}>Label</Switch.Label>
			</Switch.Root>
		),
		Tabs: () => (
			<Tabs.Root {...extra}>
				<Tabs.List {...extra}>
					<Tabs.Trigger value="a" {...extra}>
						A
					</Tabs.Trigger>
				</Tabs.List>
				<Tabs.Content value="a" {...extra}>
					A
				</Tabs.Content>
			</Tabs.Root>
		),
		TextField: () => (
			<TextField.Root>
				<TextField.Label {...extra}>Label</TextField.Label>
				<TextField.Input {...extra} />
			</TextField.Root>
		),
		ToggleGroup: () => (
			<ToggleGroup.Root>
				<ToggleGroup.Item value="a" {...extra}>
					A
				</ToggleGroup.Item>
			</ToggleGroup.Root>
		),
	};

	// How many parts in each row get the spread, so every one of them must mount.
	const spreads: Record<string, number> = {
		Accordion: 3,
		Checkbox: 4,
		Collapsible: 2,
		Meter: 3,
		NumberField: 2,
		Progress: 3,
		RadioGroup: 4,
		Separator: 1,
		Slider: 4,
		Switch: 4,
		Tabs: 4,
		TextField: 2,
		ToggleGroup: 1,
	};

	it.each(Object.keys(parts))(
		"%s does not log STRICT_READ_UNTRACKED for a function spread",
		(name) => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				const { container } = render(parts[name]!);
				flush();

				const strict = warn.mock.calls
					.map((c) => String(c[0]).split("\n")[0])
					.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

				expect(strict).toEqual([]);
				expect(container.querySelectorAll("[data-extra]")).toHaveLength(
					spreads[name]!,
				);
			} finally {
				warn.mockRestore();
			}
		},
	);
});
