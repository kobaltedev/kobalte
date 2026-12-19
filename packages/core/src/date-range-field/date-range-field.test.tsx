import { captureReactivityDiagnostics } from "@kobalte/tests";
import type { RangeValue } from "@kobalte/utils";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, vi } from "vitest";
import * as Calendar from "../calendar/index.tsx";
import { InheritedFormStateContext } from "../form-control/inherited-form-state-context.ts";
import { I18nProvider } from "../i18n/index.tsx";
import * as DateRangeField from "./index.tsx";

function DateRangeFieldExample(
	props: DateRangeField.DateRangeFieldRootOptions & {
		hiddenInputs?: boolean;
		errorMessage?: boolean;
	},
) {
	return (
		<DateRangeField.Root {...props}>
			<DateRangeField.Label>Trip dates</DateRangeField.Label>
			<DateRangeField.Input type="start">
				{(segment) => <DateRangeField.Segment segment={segment()} />}
			</DateRangeField.Input>
			<DateRangeField.Separator data-testid="separator" />
			<DateRangeField.Input type="end">
				{(segment) => <DateRangeField.Segment segment={segment()} />}
			</DateRangeField.Input>
			{props.hiddenInputs && <DateRangeField.HiddenInputs />}
			{props.errorMessage && (
				<DateRangeField.ErrorMessage>Invalid range</DateRangeField.ErrorMessage>
			)}
		</DateRangeField.Root>
	);
}

/** Types `text` one character at a time into whichever segment has focus. */
function typeText(text: string) {
	for (const char of text) {
		const target = document.activeElement as HTMLElement;
		fireEvent(
			target,
			new InputEvent("beforeinput", {
				data: char,
				inputType: "insertText",
				bubbles: true,
				cancelable: true,
			}),
		);
		flush();
	}
}

function pressKey(el: Element, key: string) {
	fireEvent.keyDown(el, { key });
	flush();
}

function getInputs(container: HTMLElement) {
	return Array.from(
		container.querySelectorAll<HTMLElement>("[data-range-field-input]"),
	);
}

function getSegments(input: HTMLElement) {
	return Array.from(input.querySelectorAll<HTMLElement>('[role="spinbutton"]'));
}

function getAllGroups(container: HTMLElement) {
	return Array.from(container.querySelectorAll<HTMLElement>('[role="group"]'));
}

function getSides(container: HTMLElement) {
	const [start, end] = getInputs(container);
	return { start: getSegments(start!), end: getSegments(end!) };
}

const range = (start: Date, end: Date): RangeValue<Date> => ({ start, end });

afterEach(() => {
	vi.restoreAllMocks();
	vi.useRealTimers();
});

describe("DateRangeField", () => {
	describe("rendering", () => {
		it("renders the segments of both sides and an aria-hidden separator", () => {
			const { container, getByTestId } = render(() => (
				<DateRangeFieldExample />
			));

			const { start, end } = getSides(container);

			expect(start).toHaveLength(3);
			expect(end).toHaveLength(3);
			expect(getByTestId("separator")).toHaveAttribute("aria-hidden", "true");
			expect(getByTestId("separator")).toHaveTextContent("–");
		});

		it("labels the inputs as start and end date along with the field label", () => {
			const { container, getByText } = render(() => <DateRangeFieldExample />);

			const label = getByText("Trip dates");
			const [start, end] = getInputs(container);

			expect(start).toHaveAttribute("role", "group");
			expect(start).toHaveAttribute("aria-label", "Start date");
			expect(start).toHaveAttribute("data-type", "start");
			expect(end).toHaveAttribute("aria-label", "End date");
			expect(end).toHaveAttribute("data-type", "end");
			expect(start!.getAttribute("aria-labelledby")).toBe(
				`${label.id} ${start!.id}`,
			);

			const [month] = getSegments(start!);
			expect(month).toHaveAttribute("aria-label", "month, Start date");
		});

		it("labels the root group with the label", () => {
			const { getByText, getAllByRole } = render(() => (
				<DateRangeFieldExample />
			));

			const label = getByText("Trip dates");
			const root = getAllByRole("group")[0]!;

			expect(root).toHaveAttribute("aria-labelledby", label.id);
		});
	});

	describe("labelling without a Label part", () => {
		function Unlabelled(props: DateRangeField.DateRangeFieldRootProps) {
			return (
				<DateRangeField.Root {...props}>
					<DateRangeField.Input type="start">
						{(segment) => <DateRangeField.Segment segment={segment()} />}
					</DateRangeField.Input>
					<DateRangeField.Input type="end">
						{(segment) => <DateRangeField.Segment segment={segment()} />}
					</DateRangeField.Input>
				</DateRangeField.Root>
			);
		}

		it("labels the inputs and segments with the root's aria-label", () => {
			const { container } = render(() => (
				<Unlabelled id="trip" aria-label="Trip dates" />
			));

			const root = getAllGroups(container)[0]!;
			const [start, end] = getInputs(container);

			expect(root).toHaveAttribute("aria-label", "Trip dates");
			expect(start!.getAttribute("aria-labelledby")).toBe(`trip ${start!.id}`);
			expect(end!.getAttribute("aria-labelledby")).toBe(`trip ${end!.id}`);

			const [month] = getSegments(start!);
			expect(month!.getAttribute("aria-labelledby")).toBe(
				`${month!.id} trip ${start!.id}`,
			);
		});

		it("labels the inputs with the root's external aria-labelledby", () => {
			const { container } = render(() => (
				<>
					<span id="ext">Trip dates</span>
					<Unlabelled aria-labelledby="ext" />
				</>
			));

			const [start, end] = getInputs(container);

			expect(start!.getAttribute("aria-labelledby")).toBe(`ext ${start!.id}`);
			expect(end!.getAttribute("aria-labelledby")).toBe(`ext ${end!.id}`);
		});

		it("lets an input's own aria-labelledby win", () => {
			const { container } = render(() => (
				<DateRangeField.Root aria-label="Trip dates">
					<DateRangeField.Input type="start" aria-labelledby="own">
						{(segment) => <DateRangeField.Segment segment={segment()} />}
					</DateRangeField.Input>
				</DateRangeField.Root>
			));

			const [start] = getInputs(container);
			expect(start!.getAttribute("aria-labelledby")).toBe(`own ${start!.id}`);
		});
	});

	describe("value", () => {
		it("renders both sides of a default value", () => {
			const { container } = render(() => (
				<DateRangeFieldExample
					defaultValue={range(new Date(2025, 0, 1), new Date(2025, 0, 5))}
				/>
			));

			const { start, end } = getSides(container);

			expect(start.map((s) => s.textContent)).toEqual(["1", "1", "2025"]);
			expect(end.map((s) => s.textContent)).toEqual(["1", "5", "2025"]);
			expect(getInputs(container)[0]).not.toHaveAttribute(
				"data-placeholder-shown",
			);
		});

		it("updates both sides from a controlled value", () => {
			const [value, setValue] = createSignal<RangeValue<Date> | null>(
				range(new Date(2025, 0, 1), new Date(2025, 0, 5)),
			);

			const { container } = render(() => (
				<DateRangeFieldExample value={value()} />
			));

			setValue(range(new Date(2026, 1, 10), new Date(2026, 1, 12)));
			flush();

			const { start, end } = getSides(container);
			expect(start.map((s) => s.textContent)).toEqual(["2", "10", "2026"]);
			expect(end.map((s) => s.textContent)).toEqual(["2", "12", "2026"]);
		});

		it("stays controlled and empty with value={null}", () => {
			const onChange = vi.fn();

			const { container } = render(() => (
				<DateRangeFieldExample value={null} onChange={onChange} />
			));

			const { start } = getSides(container);
			for (const segment of start) {
				expect(segment).toHaveAttribute("data-placeholder");
			}
			expect(getInputs(container)[0]).toHaveAttribute("data-placeholder-shown");
		});
	});

	describe("typing", () => {
		it("moves from the start to the end and only emits complete ranges", () => {
			const onChange = vi.fn();

			const { container } = render(() => (
				<DateRangeFieldExample onChange={onChange} />
			));

			const { start, end } = getSides(container);

			start[0]!.focus();
			typeText("01052025");

			expect(document.activeElement).toBe(end[0]);
			expect(onChange).not.toHaveBeenCalled();

			typeText("0110");
			expect(onChange).not.toHaveBeenCalled();

			// Every year digit commits, as in DateField; each call carries both sides.
			typeText("2025");
			for (const [call] of onChange.mock.calls) {
				expect(call.start).toEqual(new Date(2025, 0, 5));
				expect(call.end).toBeInstanceOf(Date);
			}
			const value = onChange.mock.lastCall![0] as RangeValue<Date>;
			expect(value.start).toEqual(new Date(2025, 0, 5));
			expect(value.end).toEqual(new Date(2025, 0, 10));
		});
	});

	describe("arrow keys", () => {
		it("crosses from the last start segment to the first end segment and back", () => {
			const { container } = render(() => <DateRangeFieldExample />);

			const { start, end } = getSides(container);

			start[2]!.focus();
			pressKey(start[2]!, "ArrowRight");
			expect(document.activeElement).toBe(end[0]);

			pressKey(end[0]!, "ArrowLeft");
			expect(document.activeElement).toBe(start[2]);
		});

		it("reverses the arrow keys in RTL", () => {
			const { container } = render(() => (
				<I18nProvider locale="he">
					<DateRangeFieldExample />
				</I18nProvider>
			));

			const { start, end } = getSides(container);
			const lastStart = start[start.length - 1]!;

			lastStart.focus();
			pressKey(lastStart, "ArrowLeft");
			expect(document.activeElement).toBe(end[0]);

			pressKey(end[0]!, "ArrowRight");
			expect(document.activeElement).toBe(lastStart);
		});

		it('follows dir="rtl" even under an LTR locale', () => {
			const { container } = render(() => (
				<div dir="rtl">
					<DateRangeFieldExample />
				</div>
			));

			const { start, end } = getSides(container);
			const lastStart = start[start.length - 1]!;

			lastStart.focus();
			pressKey(lastStart, "ArrowLeft");
			expect(document.activeElement).toBe(end[0]);

			pressKey(end[0]!, "ArrowRight");
			expect(document.activeElement).toBe(lastStart);
		});

		it('follows dir="ltr" over an RTL locale', () => {
			const { container } = render(() => (
				<I18nProvider locale="he">
					<div dir="ltr">
						<DateRangeFieldExample />
					</div>
				</I18nProvider>
			));

			const { start, end } = getSides(container);
			const lastStart = start[start.length - 1]!;

			lastStart.focus();
			pressKey(lastStart, "ArrowRight");
			expect(document.activeElement).toBe(end[0]);

			pressKey(end[0]!, "ArrowLeft");
			expect(document.activeElement).toBe(lastStart);
		});
	});

	describe("clearing", () => {
		it("emits null and keeps the other side (uncontrolled)", () => {
			const onChange = vi.fn();

			const { container } = render(() => (
				<DateRangeFieldExample
					defaultValue={range(new Date(2025, 0, 1), new Date(2025, 0, 5))}
					onChange={onChange}
				/>
			));

			const { start, end } = getSides(container);

			end[1]!.focus();
			pressKey(end[1]!, "Backspace");

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenCalledWith(null);
			expect(start.map((s) => s.textContent)).toEqual(["1", "1", "2025"]);
			expect(end[1]).toHaveAttribute("data-placeholder");
			expect(end[0]).toHaveTextContent("1");

			// Typing the day again completes the range.
			typeText("7");
			expect(onChange).toHaveBeenCalledTimes(2);
			const value = onChange.mock.lastCall![0] as RangeValue<Date>;
			expect(value.start).toEqual(new Date(2025, 0, 1));
			expect(value.end).toEqual(new Date(2025, 0, 7));
		});

		it("emits null and keeps the other side (controlled)", () => {
			const [value, setValue] = createSignal<RangeValue<Date> | null>(
				range(new Date(2025, 0, 1), new Date(2025, 0, 5)),
			);
			const onChange = vi.fn(setValue);

			const { container } = render(() => (
				<DateRangeFieldExample value={value()} onChange={onChange} />
			));

			const { start, end } = getSides(container);

			start[1]!.focus();
			pressKey(start[1]!, "Backspace");

			expect(onChange).toHaveBeenCalledWith(null);
			expect(value()).toBeNull();
			expect(end.map((s) => s.textContent)).toEqual(["1", "5", "2025"]);
			expect(start[0]).toHaveTextContent("1");
			expect(start[1]).toHaveAttribute("data-placeholder");
		});
	});

	describe("outside writes", () => {
		it("re-seeds the draft after a rejected clear when the parent clears", () => {
			const [value, setValue] = createSignal<RangeValue<Date> | null>(
				range(new Date(2024, 0, 5), new Date(2024, 0, 9)),
			);
			// A parent that refuses to clear the range.
			const onChange = vi.fn((next: RangeValue<Date> | null) => {
				if (next) setValue(next);
			});

			const { container } = render(() => (
				<DateRangeFieldExample
					value={value()}
					onChange={onChange}
					startName="from"
					endName="to"
					hiddenInputs
				/>
			));

			const { start, end } = getSides(container);

			start[1]!.focus();
			pressKey(start[1]!, "Backspace");
			expect(onChange).toHaveBeenCalledWith(null);
			expect(value()).not.toBeNull();

			// The parent's own "Clear" button.
			setValue(null);
			flush();

			expect(start.every((s) => s.hasAttribute("data-placeholder"))).toBe(true);
			expect(end.every((s) => s.hasAttribute("data-placeholder"))).toBe(true);
			expect(
				container.querySelector<HTMLInputElement>('input[name="to"]')!.value,
			).toBe("");
		});

		it("holds the controlled value and hidden inputs when the parent ignores onChange", () => {
			const onChange = vi.fn();
			const controlled = range(new Date(2025, 0, 1), new Date(2025, 0, 5));

			const { container } = render(() => (
				<DateRangeFieldExample
					value={controlled}
					onChange={onChange}
					startName="from"
					endName="to"
					hiddenInputs
				/>
			));

			const { start, end } = getSides(container);

			start[1]!.focus();
			pressKey(start[1]!, "ArrowUp");
			flush();

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(start.map((s) => s.textContent)).toEqual(["1", "1", "2025"]);
			expect(end.map((s) => s.textContent)).toEqual(["1", "5", "2025"]);
			expect(
				container.querySelector<HTMLInputElement>('input[name="from"]')!.value,
			).toBe("2025-01-01");
			expect(
				container.querySelector<HTMLInputElement>('input[name="to"]')!.value,
			).toBe("2025-01-05");
		});

		it("re-seeds when a controlled parent clamps an emitted range to a different value", () => {
			const [value, setValue] = createSignal<RangeValue<Date> | null>(
				range(new Date(2025, 0, 1), new Date(2025, 0, 5)),
			);
			const clamped = range(new Date(2025, 0, 3), new Date(2025, 0, 5));
			const onChange = vi.fn(() => {
				setValue(clamped);
			});

			const { container } = render(() => (
				<DateRangeFieldExample
					value={value()}
					onChange={onChange}
					startName="from"
					endName="to"
					hiddenInputs
				/>
			));

			const { start } = getSides(container);

			start[1]!.focus();
			pressKey(start[1]!, "ArrowUp");
			flush();

			expect(start.map((s) => s.textContent)).toEqual(["1", "3", "2025"]);
			expect(
				container.querySelector<HTMLInputElement>('input[name="from"]')!.value,
			).toBe("2025-01-03");
		});

		it("re-seeds the placeholder of both sides when placeholderValue changes", () => {
			const [placeholder, setPlaceholder] = createSignal(new Date(2020, 5, 10));
			const onChange = vi.fn();

			const { container } = render(() => (
				<DateRangeFieldExample
					placeholderValue={placeholder()}
					onChange={onChange}
				/>
			));

			setPlaceholder(new Date(2030, 5, 10));
			flush();

			const { start, end } = getSides(container);
			for (const segment of [...start, ...end]) pressKey(segment, "ArrowUp");

			expect(onChange).toHaveBeenCalledTimes(1);
			const value = onChange.mock.lastCall![0] as RangeValue<Date>;
			expect(value.start.getFullYear()).toBe(2030);
			expect(value.end.getFullYear()).toBe(2030);
		});
	});

	describe("validation", () => {
		it("is invalid when the end is before the start", () => {
			let validity: DateRangeField.DateRangeValidity | undefined;

			function Probe() {
				const ctx = DateRangeField.useDateRangeFieldContext();
				return (
					<span data-testid="probe">
						{(validity = ctx.validity()) && String(ctx.validity().badRange)}
					</span>
				);
			}

			const { getAllByRole, getByText, getByTestId } = render(() => (
				<DateRangeField.Root
					defaultValue={range(new Date(2025, 0, 5), new Date(2025, 0, 1))}
				>
					<DateRangeField.Input type="start">
						{(segment) => <DateRangeField.Segment segment={segment()} />}
					</DateRangeField.Input>
					<DateRangeField.Input type="end">
						{(segment) => <DateRangeField.Segment segment={segment()} />}
					</DateRangeField.Input>
					<DateRangeField.ErrorMessage>
						Invalid range
					</DateRangeField.ErrorMessage>
					<Probe />
				</DateRangeField.Root>
			));

			const root = getAllByRole("group")[0]!;

			expect(root).toHaveAttribute("aria-invalid", "true");
			expect(root).toHaveAttribute("data-invalid");
			expect(getByText("Invalid range")).toBeInTheDocument();
			expect(getByTestId("probe")).toHaveTextContent("true");
			expect(validity?.badRange).toBe(true);
		});

		it("is valid when start and end are equal", () => {
			const { getAllByRole } = render(() => (
				<DateRangeFieldExample
					defaultValue={range(new Date(2025, 0, 5), new Date(2025, 0, 5))}
				/>
			));

			expect(getAllByRole("group")[0]).not.toHaveAttribute("aria-invalid");
		});

		it("is invalid outside of minValue and maxValue", () => {
			const { getAllByRole } = render(() => (
				<>
					<DateRangeFieldExample
						minValue={new Date(2025, 0, 3)}
						defaultValue={range(new Date(2025, 0, 1), new Date(2025, 0, 5))}
					/>
					<DateRangeFieldExample
						maxValue={new Date(2025, 0, 3)}
						defaultValue={range(new Date(2025, 0, 1), new Date(2025, 0, 5))}
					/>
					<DateRangeFieldExample
						minValue={new Date(2025, 0, 1)}
						maxValue={new Date(2025, 0, 5)}
						defaultValue={range(new Date(2025, 0, 1), new Date(2025, 0, 5))}
					/>
				</>
			));

			const roots = getAllByRole("group").filter(
				(el) => !el.hasAttribute("data-range-field-input"),
			);

			expect(roots[0]).toHaveAttribute("aria-invalid", "true");
			expect(roots[1]).toHaveAttribute("aria-invalid", "true");
			expect(roots[2]).not.toHaveAttribute("aria-invalid");
		});

		it("is invalid when a side is unavailable", () => {
			const { getAllByRole } = render(() => (
				<DateRangeFieldExample
					isDateUnavailable={(date) => date.getDay() === 0}
					// January 5, 2025 is a Sunday.
					defaultValue={range(new Date(2025, 0, 2), new Date(2025, 0, 5))}
				/>
			));

			expect(getAllByRole("group")[0]).toHaveAttribute("aria-invalid", "true");
		});

		it("lets an explicit validationState override the computed one", () => {
			const { getAllByRole } = render(() => (
				<DateRangeFieldExample
					validationState="valid"
					defaultValue={range(new Date(2025, 0, 5), new Date(2025, 0, 1))}
				/>
			));

			expect(getAllByRole("group")[0]).not.toHaveAttribute("aria-invalid");
		});

		it("is not invalid while the range is half entered", () => {
			const { container, getAllByRole } = render(() => (
				<DateRangeFieldExample minValue={new Date(2025, 0, 10)} />
			));

			const { start } = getSides(container);
			start[0]!.focus();
			typeText("01052025");

			expect(getAllByRole("group")[0]).not.toHaveAttribute("aria-invalid");
		});

		it("marks every segment invalid", () => {
			const { container } = render(() => (
				<DateRangeFieldExample
					defaultValue={range(new Date(2025, 0, 5), new Date(2025, 0, 1))}
				/>
			));

			const { start, end } = getSides(container);
			for (const segment of [...start, ...end]) {
				expect(segment).toHaveAttribute("data-invalid");
			}
		});
	});

	describe("granularity", () => {
		it("renders the time segments on each side", () => {
			const { container } = render(() => (
				<DateRangeFieldExample granularity="minute" hourCycle={12} />
			));

			const { start, end } = getSides(container);
			const types = start.map((s) => s.getAttribute("data-type"));

			expect(types).toEqual([
				"month",
				"day",
				"year",
				"hour",
				"minute",
				"dayPeriod",
			]);
			expect(end).toHaveLength(6);
		});

		it("drops the day period with a 24-hour cycle", () => {
			const { container } = render(() => (
				<DateRangeFieldExample granularity="minute" hourCycle={24} />
			));

			const { start } = getSides(container);
			expect(start.map((s) => s.getAttribute("data-type"))).not.toContain(
				"dayPeriod",
			);
		});

		it("honors maxGranularity", () => {
			const { container } = render(() => (
				<DateRangeFieldExample maxGranularity="month" />
			));

			const { start } = getSides(container);
			expect(start.map((s) => s.getAttribute("data-type"))).toEqual([
				"month",
				"day",
			]);
		});
	});

	describe("forms", () => {
		it("submits both sides as local ISO strings", () => {
			const { container } = render(() => (
				<form data-testid="form">
					<DateRangeFieldExample
						startName="from"
						endName="to"
						hiddenInputs
						defaultValue={range(new Date(2025, 0, 1), new Date(2025, 0, 5))}
					/>
				</form>
			));

			const form = container.querySelector("form")!;
			const data = new FormData(form);

			expect(data.get("from")).toBe("2025-01-01");
			expect(data.get("to")).toBe("2025-01-05");
		});

		it("serializes the time with a time granularity", () => {
			const { container } = render(() => (
				<form>
					<DateRangeFieldExample
						startName="from"
						endName="to"
						hiddenInputs
						granularity="minute"
						defaultValue={range(
							new Date(2025, 0, 1, 9, 30),
							new Date(2025, 0, 5, 17, 0),
						)}
					/>
				</form>
			));

			const data = new FormData(container.querySelector("form")!);
			expect(data.get("from")).toBe("2025-01-01T09:30");
			expect(data.get("to")).toBe("2025-01-05T17:00");
		});

		it("renders a hidden input only for a side with a name", () => {
			const { container } = render(() => (
				<DateRangeFieldExample startName="from" hiddenInputs />
			));

			expect(container.querySelectorAll("input")).toHaveLength(1);
		});

		it("restores the default value and clears half-typed segments on form reset", () => {
			const onChange = vi.fn();

			const { container } = render(() => (
				<form>
					<DateRangeFieldExample
						onChange={onChange}
						defaultValue={range(new Date(2025, 0, 1), new Date(2025, 0, 5))}
					/>
				</form>
			));

			const { start, end } = getSides(container);

			end[1]!.focus();
			pressKey(end[1]!, "Backspace");
			start[0]!.focus();
			pressKey(start[0]!, "ArrowUp");
			expect(start[0]).toHaveTextContent("2");

			container.querySelector("form")!.reset();
			flush();

			expect(start.map((s) => s.textContent)).toEqual(["1", "1", "2025"]);
			expect(end.map((s) => s.textContent)).toEqual(["1", "5", "2025"]);
		});

		it("clears half-typed segments on form reset with no default value", () => {
			const { container } = render(() => (
				<form>
					<DateRangeFieldExample />
				</form>
			));

			const { start } = getSides(container);

			start[0]!.focus();
			typeText("01");
			expect(start[0]).not.toHaveAttribute("data-placeholder");

			container.querySelector("form")!.reset();
			flush();
			flush();

			expect(start[0]).toHaveAttribute("data-placeholder");
		});

		it("does not call onChange when a pristine field is reset", () => {
			const onChange = vi.fn();

			const { container } = render(() => (
				<form>
					<DateRangeFieldExample onChange={onChange} startName="a" />
				</form>
			));

			container.querySelector("form")!.reset();
			flush();
			flush();

			expect(onChange).not.toHaveBeenCalled();
		});

		it("passes required, disabled and readOnly to the hidden inputs and segments", () => {
			const { container } = render(() => (
				<>
					<DateRangeFieldExample
						startName="from"
						endName="to"
						hiddenInputs
						required
						disabled
					/>
					<DateRangeFieldExample
						startName="from2"
						endName="to2"
						hiddenInputs
						readOnly
					/>
				</>
			));

			const inputs = container.querySelectorAll("input");
			expect(inputs[0]).toBeRequired();
			expect(inputs[0]).toBeDisabled();
			expect(inputs[1]).toBeDisabled();
			expect(inputs[2]).toHaveAttribute("readonly");

			const [disabledStart] = getInputs(container);
			for (const segment of getSegments(disabledStart!)) {
				expect(segment).toHaveAttribute("aria-disabled", "true");
			}
		});

		it("sets a side from an autofilled hidden input", () => {
			const onChange = vi.fn();

			const { container } = render(() => (
				<DateRangeFieldExample
					startName="from"
					endName="to"
					hiddenInputs
					onChange={onChange}
				/>
			));

			const [from, to] = container.querySelectorAll("input");

			fireEvent.change(from!, { target: { value: "2025-03-01" } });
			flush();
			expect(onChange).not.toHaveBeenCalled();

			fireEvent.change(to!, { target: { value: "2025-03-04" } });
			flush();

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenCalledWith({
				start: new Date(2025, 2, 1),
				end: new Date(2025, 2, 4),
			});

			const { start } = getSides(container);
			expect(start.map((s) => s.textContent)).toEqual(["3", "1", "2025"]);
		});

		it("composes HiddenInputs startProps/endProps onChange with autofill", () => {
			const onChange = vi.fn();
			const onStartInputChange = vi.fn();

			const { container } = render(() => (
				<DateRangeField.Root
					startName="from"
					endName="to"
					onChange={onChange}
					defaultValue={range(new Date(2025, 0, 1), new Date(2025, 0, 5))}
				>
					<DateRangeField.Input type="start">
						{(segment) => <DateRangeField.Segment segment={segment()} />}
					</DateRangeField.Input>
					<DateRangeField.Input type="end">
						{(segment) => <DateRangeField.Segment segment={segment()} />}
					</DateRangeField.Input>
					<DateRangeField.HiddenInputs
						startProps={{
							"data-testid": "start-hidden",
							onChange: onStartInputChange,
						}}
					/>
				</DateRangeField.Root>
			));

			const from = container.querySelector<HTMLInputElement>(
				'[data-testid="start-hidden"]',
			)!;
			fireEvent.change(from, { target: { value: "2025-03-01" } });
			flush();

			expect(onStartInputChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenCalledWith({
				start: new Date(2025, 2, 1),
				end: new Date(2025, 0, 5),
			});
		});

		it("propagates disabled and readOnly from InheritedFormStateContext", () => {
			const onChange = vi.fn();
			const [isDisabled, setDisabled] = createSignal(true);
			const [isReadOnly, setReadOnly] = createSignal(false);

			const { container } = render(() => (
				<InheritedFormStateContext value={{ isDisabled, isReadOnly }}>
					<DateRangeFieldExample
						startName="from"
						endName="to"
						hiddenInputs
						onChange={onChange}
						defaultValue={range(new Date(2025, 0, 1), new Date(2025, 0, 5))}
					/>
				</InheritedFormStateContext>
			));

			const root = getAllGroups(container)[0]!;
			const hiddenInputs = container.querySelectorAll("input");
			const { start, end } = getSides(container);

			expect(root).toHaveAttribute("aria-disabled", "true");
			expect(root).toHaveAttribute("data-disabled");
			expect(hiddenInputs[0]).toBeDisabled();
			expect(hiddenInputs[1]).toBeDisabled();
			for (const segment of [...start, ...end]) {
				expect(segment).toHaveAttribute("aria-disabled", "true");
				expect(segment).toHaveAttribute("data-disabled");
			}

			setDisabled(false);
			setReadOnly(true);
			flush();

			expect(root).not.toHaveAttribute("aria-disabled");
			expect(root).toHaveAttribute("aria-readonly", "true");
			expect(root).toHaveAttribute("data-readonly");
			expect(hiddenInputs[0]).toHaveAttribute("readonly");
			expect(hiddenInputs[1]).toHaveAttribute("readonly");

			start[0]!.focus();
			pressKey(start[0]!, "ArrowUp");
			expect(onChange).not.toHaveBeenCalled();
		});
	});

	describe("accessibility and reactivity", () => {
		it("references only existing ids in aria-describedby", () => {
			const { container } = render(() => (
				<DateRangeField.Root
					defaultValue={range(new Date(2025, 0, 1), new Date(2025, 0, 5))}
				>
					<DateRangeField.Label>Trip dates</DateRangeField.Label>
					<DateRangeField.Input type="start">
						{(segment) => <DateRangeField.Segment segment={segment()} />}
					</DateRangeField.Input>
					<DateRangeField.Input type="end">
						{(segment) => <DateRangeField.Segment segment={segment()} />}
					</DateRangeField.Input>
					<DateRangeField.Description>Pick a range</DateRangeField.Description>
				</DateRangeField.Root>
			));

			const elements = [
				...getAllGroups(container),
				...getSides(container).start,
				...getSides(container).end,
			];

			for (const el of elements) {
				const describedBy = el.getAttribute("aria-describedby");
				if (!describedBy) continue;
				for (const id of describedBy.split(/\s+/).filter(Boolean)) {
					expect(document.getElementById(id)).not.toBeNull();
				}
			}
		});

		it("updates value description and resets in a single flush without diagnostics", () => {
			const diagnostics = captureReactivityDiagnostics();

			try {
				const [value, setValue] = createSignal<RangeValue<Date> | null>(null);

				const { container } = render(() => (
					<form>
						<DateRangeFieldExample value={value()} onChange={setValue} />
					</form>
				));
				flush();

				const root = getAllGroups(container)[0]!;
				expect(root.getAttribute("aria-describedby")).toBeNull();

				setValue(range(new Date(2025, 0, 1), new Date(2025, 0, 5)));
				flush();

				const descId = root.getAttribute("aria-describedby");
				expect(descId).toBeTruthy();
				expect(document.getElementById(descId!)).toHaveTextContent(
					"Selected Range:",
				);

				setValue(null);
				flush();

				expect(root.getAttribute("aria-describedby")).toBeNull();
				expect(diagnostics.messages()).toEqual([]);
			} finally {
				diagnostics.stop();
			}
		});

		it("does not log STRICT_READ_UNTRACKED for function spreads on parts", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			const extra = () => ({ "data-extra": "" });

			try {
				const { container } = render(() => (
					<DateRangeField.Root>
						<DateRangeField.Label {...extra}>Trip dates</DateRangeField.Label>
						<DateRangeField.Input type="start" {...extra}>
							{(segment) => (
								<DateRangeField.Segment segment={segment()} {...extra} />
							)}
						</DateRangeField.Input>
						<DateRangeField.Separator {...extra} />
						<DateRangeField.Input type="end" {...extra}>
							{(segment) => (
								<DateRangeField.Segment segment={segment()} {...extra} />
							)}
						</DateRangeField.Input>
					</DateRangeField.Root>
				));
				flush();

				const strict = warn.mock.calls
					.map((c) => String(c[0]).split("\n")[0])
					.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

				expect(strict).toEqual([]);
				expect(
					container.querySelectorAll("[data-extra]").length,
				).toBeGreaterThan(4);
			} finally {
				warn.mockRestore();
			}
		});
	});

	describe("calendar interop", () => {
		function CalendarGrid() {
			return (
				<Calendar.Grid>
					<Calendar.GridBody>
						{(weekIndex) => (
							<Calendar.GridBodyRow weekIndex={weekIndex()}>
								{(date) => (
									<Calendar.GridBodyCell date={date()!}>
										<Calendar.GridBodyCellTrigger />
									</Calendar.GridBodyCell>
								)}
							</Calendar.GridBodyRow>
						)}
					</Calendar.GridBody>
				</Calendar.Grid>
			);
		}

		function getCell(container: HTMLElement, isoDate: string) {
			return container.querySelector<HTMLElement>(
				`[data-value="${isoDate}"][data-type="day"]`,
			)!;
		}

		it("shares one signal with a range Calendar", async () => {
			const [value, setValue] = createSignal<RangeValue<Date> | null>(null);

			const { container } = render(() => (
				<>
					<DateRangeFieldExample value={value()} onChange={setValue} />
					<Calendar.Root
						selectionMode="range"
						value={value()}
						onChange={setValue}
						defaultFocusedValue={new Date(2025, 0, 15)}
					>
						<Calendar.Body>
							<CalendarGrid />
						</Calendar.Body>
					</Calendar.Root>
				</>
			));

			// Clicking two cells fills both inputs.
			fireEvent.click(getCell(container, "2025-01-10"));
			await Promise.resolve();
			fireEvent.click(getCell(container, "2025-01-20"));
			flush();
			flush();

			const { start, end } = getSides(container);
			expect(start.map((s) => s.textContent)).toEqual(["1", "10", "2025"]);
			expect(end.map((s) => s.textContent)).toEqual(["1", "20", "2025"]);

			// Typing a full end date updates the calendar.
			end[1]!.focus();
			typeText("25");
			flush();

			expect(value()?.end).toEqual(new Date(2025, 0, 25));
			expect(
				getCell(container, "2025-01-25").closest("[aria-selected]"),
			).toHaveAttribute("aria-selected", "true");

			// Clearing a segment clears the range and the calendar's selection.
			pressKey(end[1]!, "Backspace");
			pressKey(end[1]!, "Backspace");
			flush();

			expect(value()).toBeNull();
			expect(
				container.querySelectorAll('[role="gridcell"][aria-selected="true"]'),
			).toHaveLength(0);
		});
	});
});
