import { createSignal, flush } from "solid-js";

import { mergeDefaults } from "./merge-defaults.ts";

describe("mergeDefaults", () => {
	it("uses the default of a missing or undefined prop only", () => {
		const props: Record<string, unknown> = {
			b: undefined,
			c: null,
			d: false,
			e: 0,
			f: "",
			other: 1,
		};

		expect({
			...mergeDefaults({ a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 }, props),
		}).toEqual({ a: 1, b: 1, c: null, d: false, e: 0, f: "", other: 1 });
	});

	it("follows a prop which becomes undefined", () => {
		const [step, setStep] = createSignal<number | undefined>(5);
		const merged = mergeDefaults(
			{ step: 1 },
			{
				get step() {
					return step();
				},
			},
		);

		expect(merged.step).toBe(5);

		setStep(undefined);
		flush();
		expect(merged.step).toBe(1);
	});
});
