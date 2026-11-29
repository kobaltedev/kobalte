import { renderToString } from "@solidjs/web";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as Chip from ".";

describe("Chip (SSR)", () => {
	it("renders a static chip without interactive semantics", () => {
		const html = renderToString(() => <Chip.Root>Design</Chip.Root>);

		expect(html).toContain("<span");
		expect(html).not.toContain("role=");
		expect(html).not.toContain("tabindex=");
	});

	it("renders a checkable chip as a checkbox with its checked state", () => {
		const html = renderToString(() => (
			<Chip.Root defaultChecked>Solid</Chip.Root>
		));

		expect(html).toContain('role="checkbox"');
		expect(html).toContain('aria-checked="true"');
		expect(html).toContain('tabindex="0"');
		expect(html).toContain("data-checked");
	});

	it("renders a single-selection group as a radiogroup with the default value checked", () => {
		const html = renderToString(() => (
			<Chip.Group defaultValue="solid" aria-label="Framework">
				<Chip.Root value="react">React</Chip.Root>
				<Chip.Root value="solid">Solid</Chip.Root>
			</Chip.Group>
		));

		expect(html).toContain('role="radiogroup"');
		expect(html.match(/role="radio"/g)).toHaveLength(2);
		expect(html.match(/aria-checked="true"/g)).toHaveLength(1);
		// The checked radio is the second one ("solid").
		expect(html.indexOf('aria-checked="true"')).toBeGreaterThan(
			html.indexOf("React"),
		);
	});

	it("renders a multiple-selection group as a group of checkboxes", () => {
		const html = renderToString(() => (
			<Chip.Group multiple defaultValue={["react", "solid"]}>
				<Chip.Root value="react">React</Chip.Root>
				<Chip.Root value="solid">Solid</Chip.Root>
				<Chip.Root value="vue">Vue</Chip.Root>
			</Chip.Group>
		));

		expect(html).toContain('role="group"');
		expect(html.match(/role="checkbox"/g)).toHaveLength(3);
		expect(html.match(/aria-checked="true"/g)).toHaveLength(2);
	});

	it("renders Chip.Delete with its accessible label", () => {
		const html = renderToString(() => (
			<Chip.Root defaultChecked={false}>
				Tag
				<Chip.Delete />
			</Chip.Root>
		));

		expect(html).toContain('aria-label="Remove"');
		expect(html).toContain('tabindex="-1"');
	});

	describe("server writes", () => {
		// Solid reports SERVER_WRITE once per module instance, and SSR test files
		// share a worker, so each check loads a fresh copy of solid-js (and of the
		// components) to get its own report. The components are created without
		// JSX so they use that fresh copy.
		async function freshModules() {
			vi.resetModules();

			const solid = await import("solid-js");
			const web = await import("@solidjs/web");
			const FreshChip = await import("./index.tsx");

			return { solid, web, Chip: FreshChip };
		}

		afterEach(() => {
			vi.resetModules();
		});

		async function serverWriteCodes(
			render: (modules: Awaited<ReturnType<typeof freshModules>>) => unknown,
		) {
			const modules = await freshModules();
			const capture = modules.solid.OBSERVE!.diagnostics.capture();

			try {
				render(modules);
			} catch (error) {
				capture.stop();
				throw error;
			}

			return capture
				.stop()
				.map((event) => event.code)
				.filter((code) => code === "SERVER_WRITE");
		}

		it("detects a server write (positive control)", async () => {
			const codes = await serverWriteCodes(({ solid, web }) => {
				function Writer() {
					const [, setValue] = solid.createSignal(0);
					setValue(1);
					return "written";
				}

				return web.renderToString(() => web.createComponent(Writer, {}));
			});

			expect(codes).toEqual(["SERVER_WRITE"]);
		});

		it("does not write state while rendering chips, groups and Chip.Delete", async () => {
			const codes = await serverWriteCodes(({ web, Chip: C }) =>
				web.renderToString(() =>
					web.createComponent(C.Group, {
						multiple: true as const,
						defaultValue: ["react"],
						get children() {
							return ["react", "solid"].map((value) =>
								web.createComponent(C.Root, {
									value,
									get children() {
										return [value, web.createComponent(C.Delete, {})];
									},
								}),
							);
						},
					}),
				),
			);

			expect(codes).toEqual([]);
		});
	});
});
