/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/main/packages/%40react-aria/meter/src/useMeter.ts
 * https://github.com/adobe/react-spectrum/blob/main/packages/%40react-spectrum/meter/test/Meter.test.js 
 
*/

import { render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as Meter from ".";

describe("Meter", () => {
	it("handles defaults", () => {
		const { getByRole, getByTestId } = render(() => (
			<Meter.Root>
				<Meter.Label>Meter</Meter.Label>
				<Meter.ValueLabel data-testid="value-label" />
				<Meter.Track>
					<Meter.Fill />
				</Meter.Track>
			</Meter.Root>
		));

		const meter = getByRole("meter");
		expect(meter).toHaveAttribute("aria-valuemin", "0");
		expect(meter).toHaveAttribute("aria-valuemax", "100");
		expect(meter).toHaveAttribute("aria-valuenow", "0");
		expect(meter).toHaveAttribute("aria-valuetext", "0%");

		const valueLabel = getByTestId("value-label");
		expect(valueLabel).toHaveTextContent("0%");

		const labelId = meter.getAttribute("aria-labelledby");
		expect(labelId).toBeDefined();

		const label = document.getElementById(labelId!);
		expect(label).toHaveTextContent("Meter");
	});

	it("supports custom value label", () => {
		const { getByRole, getByTestId } = render(() => (
			<Meter.Root
				value={3}
				minValue={0}
				maxValue={10}
				getValueLabel={({ value, max }) => `${value} of ${max} completed`}
			>
				<Meter.Label>Meter</Meter.Label>
				<Meter.ValueLabel data-testid="value-label" />
				<Meter.Track>
					<Meter.Fill />
				</Meter.Track>
			</Meter.Root>
		));

		const meter = getByRole("meter");
		expect(meter).toHaveAttribute("aria-valuetext", "3 of 10 completed");

		const valueLabel = getByTestId("value-label");
		expect(valueLabel).toHaveTextContent("3 of 10 completed");
	});

	it("renders a reactive JSX display label separately from aria-valuetext", () => {
		const [value, setValue] = createSignal(3);
		const getDisplayLabel = vi.fn((params: { value: number }) => (
			<strong>{params.value}</strong>
		));
		const { getByRole, getByTestId } = render(() => (
			<Meter.Root
				value={value()}
				minValue={1}
				maxValue={10}
				getValueLabel={({ value, max }) => `${value} of ${max} completed`}
				getDisplayLabel={getDisplayLabel}
			>
				<Meter.ValueLabel data-testid="value-label" />
			</Meter.Root>
		));
		flush();

		const root = getByRole("meter");
		const label = getByTestId("value-label");
		expect(label.querySelector("strong")).toHaveTextContent("3");
		expect(root).toHaveAttribute("aria-valuetext", "3 of 10 completed");
		expect(root).not.toHaveAttribute("getDisplayLabel");
		expect(getDisplayLabel.mock.calls).toEqual([
			[{ value: 3, min: 1, max: 10 }],
		]);

		setValue(7);
		flush();
		expect(label.querySelector("strong")).toHaveTextContent("7");
		expect(root).toHaveAttribute("aria-valuetext", "7 of 10 completed");
		expect(getDisplayLabel).toHaveBeenCalledTimes(2);
	});

	it("should update all fields by value", () => {
		const { getByRole } = render(() => (
			<Meter.Root value={30}>
				<Meter.Label>Meter</Meter.Label>
				<Meter.ValueLabel />
				<Meter.Track>
					<Meter.Fill />
				</Meter.Track>
			</Meter.Root>
		));

		const meter = getByRole("meter");

		expect(meter).toHaveAttribute("aria-valuemin", "0");
		expect(meter).toHaveAttribute("aria-valuemax", "100");
		expect(meter).toHaveAttribute("aria-valuenow", "30");
		expect(meter).toHaveAttribute("aria-valuetext", "30%");
	});

	it("should clamps values to 'minValue'", () => {
		const { getByRole } = render(() => (
			<Meter.Root value={-1} minValue={0}>
				<Meter.Label>Meter</Meter.Label>
				<Meter.ValueLabel />
				<Meter.Track>
					<Meter.Fill />
				</Meter.Track>
			</Meter.Root>
		));

		const meter = getByRole("meter");
		expect(meter).toHaveAttribute("aria-valuenow", "0");
		expect(meter).toHaveAttribute("aria-valuetext", "0%");
	});

	it("should clamps values to 'maxValue'", () => {
		const { getByRole } = render(() => (
			<Meter.Root value={200} maxValue={100}>
				<Meter.Label>Meter</Meter.Label>
				<Meter.ValueLabel />
				<Meter.Track>
					<Meter.Fill />
				</Meter.Track>
			</Meter.Root>
		));

		const meter = getByRole("meter");
		expect(meter).toHaveAttribute("aria-valuenow", "100");
		expect(meter).toHaveAttribute("aria-valuetext", "100%");
	});

	it("supports negative values", () => {
		const { getByRole } = render(() => (
			<Meter.Root value={0} minValue={-5} maxValue={5}>
				<Meter.Label>Meter</Meter.Label>
				<Meter.ValueLabel />
				<Meter.Track>
					<Meter.Fill />
				</Meter.Track>
			</Meter.Root>
		));

		const meter = getByRole("meter");
		expect(meter).toHaveAttribute("aria-valuenow", "0");
		expect(meter).toHaveAttribute("aria-valuetext", "50%");
	});

	it("does not emit NaN when minValue equals maxValue", () => {
		const { getByRole, getByTestId } = render(() => (
			<Meter.Root value={5} minValue={5} maxValue={5}>
				<Meter.Label>Meter</Meter.Label>
				<Meter.ValueLabel data-testid="value-label" />
				<Meter.Track>
					<Meter.Fill data-testid="meter-fill" />
				</Meter.Track>
			</Meter.Root>
		));

		const meter = getByRole("meter");
		expect(meter).toHaveAttribute("aria-valuenow", "5");
		expect(meter).toHaveAttribute("aria-valuetext", "100%");

		const valueLabel = getByTestId("value-label");
		expect(valueLabel).toHaveTextContent("100%");
		expect(valueLabel.textContent).not.toContain("NaN");

		const fillStyle = getByTestId("meter-fill").getAttribute("style") ?? "";
		expect(fillStyle).not.toContain("NaN");
		expect(fillStyle).toMatch(/--kb-meter-fill-width:\s*100%/);
	});
});

describe("Meter strict reads", () => {
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<Meter.Root value={50} {...extra}>
					<Meter.Label {...extra}>Meter</Meter.Label>
					<Meter.ValueLabel {...extra} />
					<Meter.Track {...extra}>
						<Meter.Fill {...extra} />
					</Meter.Track>
				</Meter.Root>
			));
			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(5);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
