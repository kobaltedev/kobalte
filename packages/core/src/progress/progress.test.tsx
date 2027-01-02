/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/38a57d3360268fb0cb55c6b42b9a5f6f13bb57d6/packages/@react-aria/progress/test/useProgressBar.test.js
 * https://github.com/adobe/react-spectrum/blob/38a57d3360268fb0cb55c6b42b9a5f6f13bb57d6/packages/@react-spectrum/progress/test/ProgressBar.test.js
 */

import { render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as Progress from ".";

describe("Progress", () => {
	it("handles defaults", () => {
		const { getByRole, getByTestId } = render(() => (
			<Progress.Root>
				<Progress.Label>Progress Bar</Progress.Label>
				<Progress.ValueLabel data-testid="value-label" />
				<Progress.Track>
					<Progress.Fill />
				</Progress.Track>
			</Progress.Root>
		));

		const progressBar = getByRole("progressbar");
		expect(progressBar).toHaveAttribute("aria-valuemin", "0");
		expect(progressBar).toHaveAttribute("aria-valuemax", "100");
		expect(progressBar).toHaveAttribute("aria-valuenow", "0");
		expect(progressBar).toHaveAttribute("aria-valuetext", "0%");

		const valueLabel = getByTestId("value-label");
		expect(valueLabel).toHaveTextContent("0%");

		const labelId = progressBar.getAttribute("aria-labelledby");
		expect(labelId).toBeDefined();

		const label = document.getElementById(labelId!);
		expect(label).toHaveTextContent("Progress Bar");
	});

	it("supports custom value label", () => {
		const { getByRole, getByTestId } = render(() => (
			<Progress.Root
				value={3}
				minValue={0}
				maxValue={10}
				getValueLabel={({ value, max }) => `${value} of ${max} completed`}
			>
				<Progress.Label>Progress Bar</Progress.Label>
				<Progress.ValueLabel data-testid="value-label" />
				<Progress.Track>
					<Progress.Fill />
				</Progress.Track>
			</Progress.Root>
		));

		const progressBar = getByRole("progressbar");
		expect(progressBar).toHaveAttribute("aria-valuetext", "3 of 10 completed");

		const valueLabel = getByTestId("value-label");
		expect(valueLabel).toHaveTextContent("3 of 10 completed");
	});

	it("renders a reactive JSX display label separately from aria-valuetext", () => {
		const [value, setValue] = createSignal(3);
		const [indeterminate, setIndeterminate] = createSignal(false);
		const getDisplayLabel = vi.fn((params: { value: number }) => (
			<strong>{params.value}</strong>
		));
		const { getByRole, getByTestId } = render(() => (
			<Progress.Root
				value={value()}
				minValue={1}
				maxValue={10}
				indeterminate={indeterminate()}
				getValueLabel={({ value, max }) => `${value} of ${max} completed`}
				getDisplayLabel={getDisplayLabel}
			>
				<Progress.ValueLabel data-testid="value-label" />
			</Progress.Root>
		));
		flush();

		const root = getByRole("progressbar");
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

		setIndeterminate(true);
		flush();
		expect(label).toBeEmptyDOMElement();
		expect(root).not.toHaveAttribute("aria-valuetext");
		expect(getDisplayLabel).toHaveBeenCalledTimes(2);
	});

	it("should update all fields by value", () => {
		const { getByRole } = render(() => (
			<Progress.Root value={30}>
				<Progress.Label>Progress Bar</Progress.Label>
				<Progress.ValueLabel />
				<Progress.Track>
					<Progress.Fill />
				</Progress.Track>
			</Progress.Root>
		));

		const progressBar = getByRole("progressbar");

		expect(progressBar).toHaveAttribute("aria-valuemin", "0");
		expect(progressBar).toHaveAttribute("aria-valuemax", "100");
		expect(progressBar).toHaveAttribute("aria-valuenow", "30");
		expect(progressBar).toHaveAttribute("aria-valuetext", "30%");
	});

	it("should clamps values to 'minValue'", () => {
		const { getByRole } = render(() => (
			<Progress.Root value={-1} minValue={0}>
				<Progress.Label>Progress Bar</Progress.Label>
				<Progress.ValueLabel />
				<Progress.Track>
					<Progress.Fill />
				</Progress.Track>
			</Progress.Root>
		));

		const progressBar = getByRole("progressbar");
		expect(progressBar).toHaveAttribute("aria-valuenow", "0");
		expect(progressBar).toHaveAttribute("aria-valuetext", "0%");
	});

	it("should clamps values to 'maxValue'", () => {
		const { getByRole } = render(() => (
			<Progress.Root value={200} maxValue={100}>
				<Progress.Label>Progress Bar</Progress.Label>
				<Progress.ValueLabel />
				<Progress.Track>
					<Progress.Fill />
				</Progress.Track>
			</Progress.Root>
		));

		const progressBar = getByRole("progressbar");
		expect(progressBar).toHaveAttribute("aria-valuenow", "100");
		expect(progressBar).toHaveAttribute("aria-valuetext", "100%");
	});

	it("supports negative values", () => {
		const { getByRole } = render(() => (
			<Progress.Root value={0} minValue={-5} maxValue={5}>
				<Progress.Label>Progress Bar</Progress.Label>
				<Progress.ValueLabel />
				<Progress.Track>
					<Progress.Fill />
				</Progress.Track>
			</Progress.Root>
		));

		const progressBar = getByRole("progressbar");
		expect(progressBar).toHaveAttribute("aria-valuenow", "0");
		expect(progressBar).toHaveAttribute("aria-valuetext", "50%");
	});

	it("does not emit NaN when minValue equals maxValue", () => {
		const { getByRole, getByTestId } = render(() => (
			<Progress.Root
				value={5}
				minValue={5}
				maxValue={5}
				data-testid="progress-root"
			>
				<Progress.Label>Progress Bar</Progress.Label>
				<Progress.ValueLabel data-testid="value-label" />
				<Progress.Track>
					<Progress.Fill data-testid="progress-fill" />
				</Progress.Track>
			</Progress.Root>
		));

		const progressBar = getByRole("progressbar");
		expect(progressBar).toHaveAttribute("aria-valuenow", "5");
		expect(progressBar).toHaveAttribute("aria-valuetext", "100%");
		expect(progressBar).toHaveAttribute("data-progress", "complete");

		const valueLabel = getByTestId("value-label");
		expect(valueLabel).toHaveTextContent("100%");
		expect(valueLabel.textContent).not.toContain("NaN");

		const fillStyle = getByTestId("progress-fill").getAttribute("style") ?? "";
		expect(fillStyle).not.toContain("NaN");
		expect(fillStyle).toMatch(/--kb-progress-fill-width:\s*100%/);
		expect(fillStyle).toMatch(/--kb-meter-fill-width:\s*100%/);
	});

	it("supports indeterminate state", () => {
		const { getByRole, getByTestId } = render(() => (
			<Progress.Root indeterminate>
				<Progress.Label>Progress Bar</Progress.Label>
				<Progress.ValueLabel data-testid="value-label" />
				<Progress.Track>
					<Progress.Fill />
				</Progress.Track>
			</Progress.Root>
		));

		const progressBar = getByRole("progressbar");
		expect(progressBar).toHaveAttribute("aria-valuemin", "0");
		expect(progressBar).toHaveAttribute("aria-valuemax", "100");
		expect(progressBar).not.toHaveAttribute("aria-valuenow");
		expect(progressBar).not.toHaveAttribute("aria-valuetext");

		const valueLabel = getByTestId("value-label");
		expect(valueLabel).toBeEmptyDOMElement();
	});

	describe("data-attributes", () => {
		it("should have 'data-progress=loading' attribute when the progress is not complete", () => {
			const { getAllByTestId } = render(() => (
				<Progress.Root
					value={30}
					minValue={0}
					maxValue={100}
					data-testid="progress-root"
				>
					<Progress.Label data-testid="progress-label">
						Progress Bar
					</Progress.Label>
					<Progress.ValueLabel data-testid="progress-value-label" />
					<Progress.Track data-testid="progress-track">
						<Progress.Fill data-testid="progress-fill" />
					</Progress.Track>
				</Progress.Root>
			));

			const elements = getAllByTestId(/^progress/);

			for (const el of elements) {
				expect(el).toHaveAttribute("data-progress", "loading");
			}
		});

		it("should have 'data-progress=complete' attribute when the progress is complete", () => {
			const { getAllByTestId } = render(() => (
				<Progress.Root
					value={100}
					minValue={0}
					maxValue={100}
					data-testid="progress-root"
				>
					<Progress.Label data-testid="progress-label">
						Progress Bar
					</Progress.Label>
					<Progress.ValueLabel data-testid="progress-value-label" />
					<Progress.Track data-testid="progress-track">
						<Progress.Fill data-testid="progress-fill" />
					</Progress.Track>
				</Progress.Root>
			));

			const elements = getAllByTestId(/^progress/);

			for (const el of elements) {
				expect(el).toHaveAttribute("data-progress", "complete");
			}
		});

		it("should not have 'data-indeterminate' attribute by default", () => {
			const { getAllByTestId } = render(() => (
				<Progress.Root data-testid="progress-root">
					<Progress.Label data-testid="progress-label">
						Progress Bar
					</Progress.Label>
					<Progress.ValueLabel data-testid="progress-value-label" />
					<Progress.Track data-testid="progress-track">
						<Progress.Fill data-testid="progress-fill" />
					</Progress.Track>
				</Progress.Root>
			));

			const elements = getAllByTestId(/^progress/);

			for (const el of elements) {
				expect(el).not.toHaveAttribute("data-indeterminate");
			}
		});

		it("should have 'data-indeterminate' attribute when indeterminate", () => {
			const { getAllByTestId } = render(() => (
				<Progress.Root indeterminate data-testid="progress-root">
					<Progress.Label data-testid="progress-label">
						Progress Bar
					</Progress.Label>
					<Progress.ValueLabel data-testid="progress-value-label" />
					<Progress.Track data-testid="progress-track">
						<Progress.Fill data-testid="progress-fill" />
					</Progress.Track>
				</Progress.Root>
			));

			const elements = getAllByTestId(/^progress/);

			for (const el of elements) {
				expect(el).toHaveAttribute("data-indeterminate");
			}
		});
	});

	describe("circle", () => {
		const circumferenceOf = (size: number, thickness: number) =>
			2 * Math.PI * ((size - thickness) / 2);

		function renderCircle(props: {
			value?: number;
			minValue?: number;
			maxValue?: number;
			indeterminate?: boolean;
			size?: number;
			thickness?: number;
		}) {
			return render(() => (
				<Progress.Root
					value={props.value}
					minValue={props.minValue}
					maxValue={props.maxValue}
					indeterminate={props.indeterminate}
				>
					<Progress.Label>Uploading</Progress.Label>
					<Progress.Circle
						data-testid="circle"
						size={props.size}
						thickness={props.thickness}
					>
						<Progress.CircleTrack data-testid="track" />
						<Progress.CircleRange data-testid="range" />
					</Progress.Circle>
				</Progress.Root>
			));
		}

		it("renders an aria-hidden svg sized by the size prop", () => {
			const { getByTestId } = renderCircle({ value: 10, size: 64 });

			const circle = getByTestId("circle");
			expect(circle.tagName.toLowerCase()).toBe("svg");
			expect(circle).toHaveAttribute("aria-hidden", "true");
			expect(circle).toHaveAttribute("width", "64");
			expect(circle).toHaveAttribute("height", "64");
			expect(circle).toHaveAttribute("viewBox", "0 0 64 64");
			expect(circle.style.getPropertyValue("--kb-progress-circle-size")).toBe(
				"64px",
			);
			expect(
				circle.style.getPropertyValue("--kb-progress-circle-thickness"),
			).toBe("4px");
			expect(circle.style.getPropertyValue("--kb-progress-circle-radius")).toBe(
				"30px",
			);
			expect(
				Number.parseFloat(
					circle.style.getPropertyValue("--kb-progress-circle-circumference"),
				),
			).toBeCloseTo(circumferenceOf(64, 4));
		});

		it("uses default size and thickness", () => {
			const { getByTestId } = renderCircle({ value: 10 });

			const track = getByTestId("track");
			expect(track.tagName.toLowerCase()).toBe("circle");
			expect(track).toHaveAttribute("cx", "24");
			expect(track).toHaveAttribute("cy", "24");
			expect(track).toHaveAttribute("r", "22");
			expect(track).toHaveAttribute("stroke-width", "4");
			expect(track).toHaveAttribute("fill", "none");
		});

		it("does not remove the progressbar semantics from the root", () => {
			const { getByRole } = renderCircle({ value: 25 });

			const progressBar = getByRole("progressbar");
			expect(progressBar).toHaveAttribute("aria-valuenow", "25");
			expect(progressBar).toHaveAttribute("aria-valuetext", "25%");
		});

		it.each([
			[0, 1],
			[50, 0.5],
			[100, 0],
		])("sets the range dashoffset at value %i", (value, remaining) => {
			const { getByTestId } = renderCircle({
				value,
				size: 100,
				thickness: 10,
			});

			const range = getByTestId("range");
			const circumference = circumferenceOf(100, 10);

			expect(Number(range.getAttribute("stroke-dasharray"))).toBeCloseTo(
				circumference,
			);
			expect(Number(range.getAttribute("stroke-dashoffset"))).toBeCloseTo(
				circumference * remaining,
			);
			expect(range).toHaveAttribute("transform", "rotate(-90 50 50)");
		});

		it.each([
			[50, 1],
			[100, 0.5],
			[150, 0],
		])(
			"sets the range dashoffset at value %i with a custom min/max",
			(value, remaining) => {
				const { getByTestId } = renderCircle({
					value,
					minValue: 50,
					maxValue: 150,
					size: 100,
					thickness: 10,
				});

				const range = getByTestId("range");
				expect(Number(range.getAttribute("stroke-dashoffset"))).toBeCloseTo(
					circumferenceOf(100, 10) * remaining,
				);
			},
		);

		it("updates the dashoffset when the value changes", () => {
			const [value, setValue] = createSignal(0);

			const { getByTestId } = render(() => (
				<Progress.Root value={value()}>
					<Progress.Circle data-testid="circle" size={100} thickness={10}>
						<Progress.CircleTrack />
						<Progress.CircleRange data-testid="range" />
					</Progress.Circle>
				</Progress.Root>
			));

			const circle = getByTestId("circle");
			const range = getByTestId("range");
			const cssOffset = () =>
				Number.parseFloat(
					circle.style.getPropertyValue("--kb-progress-circle-offset"),
				);
			const circumference = circumferenceOf(100, 10);
			expect(Number(range.getAttribute("stroke-dashoffset"))).toBeCloseTo(
				circumference,
			);
			expect(cssOffset()).toBeCloseTo(circumference);

			setValue(75);
			flush();

			expect(Number(range.getAttribute("stroke-dashoffset"))).toBeCloseTo(
				circumference * 0.25,
			);
			expect(cssOffset()).toBeCloseTo(circumference * 0.25);
			expect(range).toHaveAttribute("data-progress", "loading");

			setValue(100);
			flush();

			expect(Number(range.getAttribute("stroke-dashoffset"))).toBeCloseTo(0);
			expect(cssOffset()).toBeCloseTo(0);
			expect(range).toHaveAttribute("data-progress", "complete");
		});

		it("renders a partial arc and data-indeterminate when indeterminate", () => {
			const { getByTestId } = renderCircle({
				indeterminate: true,
				size: 100,
				thickness: 10,
			});

			const circumference = circumferenceOf(100, 10);

			for (const id of ["circle", "track", "range"]) {
				const el = getByTestId(id);
				expect(el).toHaveAttribute("data-indeterminate");
				expect(el).not.toHaveAttribute("data-progress");
			}

			expect(
				Number(getByTestId("range").getAttribute("stroke-dashoffset")),
			).toBeCloseTo(circumference * 0.75);
		});

		it("merges user styles with the css variables", () => {
			const { getByTestId } = render(() => (
				<Progress.Root value={50}>
					<Progress.Circle data-testid="circle" style={{ color: "red" }}>
						<Progress.CircleRange />
					</Progress.Circle>
				</Progress.Root>
			));

			const circle = getByTestId("circle");
			expect(circle.style.color).toBe("red");
			expect(
				Number.parseFloat(
					circle.style.getPropertyValue("--kb-progress-circle-offset"),
				),
			).toBeCloseTo(circumferenceOf(48, 4) * 0.5);
		});

		it("renders a complete ring when minValue equals maxValue", () => {
			const { getByTestId } = renderCircle({
				value: 0,
				minValue: 5,
				maxValue: 5,
				size: 100,
				thickness: 10,
			});

			const offset = Number(
				getByTestId("range").getAttribute("stroke-dashoffset"),
			);
			expect(Number.isFinite(offset)).toBe(true);
			expect(offset).toBeCloseTo(0);
			expect(
				Number.parseFloat(
					getByTestId("circle").style.getPropertyValue(
						"--kb-progress-circle-offset",
					),
				),
			).toBeCloseTo(0);
		});
	});
});

describe("Progress strict reads", () => {
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<Progress.Root value={50} {...extra}>
					<Progress.Label {...extra}>Progress</Progress.Label>
					<Progress.ValueLabel {...extra} />
					<Progress.Track {...extra}>
						<Progress.Fill {...extra} />
					</Progress.Track>
					<Progress.Circle {...extra}>
						<Progress.CircleTrack {...extra} />
						<Progress.CircleRange {...extra} />
					</Progress.Circle>
				</Progress.Root>
			));
			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(8);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
