import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, vi } from "vitest";

import * as DateField from ".";

function DateFieldExample(
	props: DateField.DateFieldRootOptions & { hiddenInput?: boolean },
) {
	return (
		<DateField.Root {...props}>
			<DateField.Label>Date</DateField.Label>
			<DateField.Input>
				{(segment) => <DateField.Segment segment={segment()} />}
			</DateField.Input>
			{props.hiddenInput && <DateField.HiddenInput />}
		</DateField.Root>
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

afterEach(() => {
	vi.restoreAllMocks();
	vi.useRealTimers();
});

describe("DateField", () => {
	it("renders a segment per date part for the default granularity", () => {
		const { getAllByRole } = render(() => <DateFieldExample />);

		const segments = getAllByRole("spinbutton");

		// month, day, year (default granularity is "day", maxGranularity "year").
		expect(segments).toHaveLength(3);
	});

	it("renders the segments for a default value", () => {
		const { getByText } = render(() => (
			// January 15, 2024 (native Date months are 0-indexed).
			<DateFieldExample defaultValue={new Date(2024, 0, 15)} />
		));

		expect(getByText("1")).toBeInTheDocument();
		expect(getByText("15")).toBeInTheDocument();
		expect(getByText("2024")).toBeInTheDocument();
	});

	it("increments a segment on ArrowUp and commits the change", () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<DateFieldExample
				defaultValue={new Date(2024, 0, 15)}
				onChange={onChangeSpy}
			/>
		));

		const [, daySegment] = getAllByRole("spinbutton");

		fireEvent.keyDown(daySegment!, { key: "ArrowUp" });

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect((onChangeSpy.mock.calls[0]![0] as Date).getDate()).toBe(16);
	});

	it("does not commit a value until all segments are filled in (uncontrolled)", () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<DateFieldExample onChange={onChangeSpy} />
		));

		const [monthSegment] = getAllByRole("spinbutton");

		// Only the month segment has been touched, day/year are still placeholders.
		fireEvent.keyDown(monthSegment!, { key: "ArrowUp" });

		expect(onChangeSpy).not.toHaveBeenCalled();
	});

	it("reflects disabled state on segments", () => {
		const { getAllByRole } = render(() => <DateFieldExample disabled />);

		for (const segment of getAllByRole("spinbutton")) {
			expect(segment).toHaveAttribute("aria-disabled", "true");
		}
	});

	it("has 'invalid' validation state when value is outside min/max", () => {
		const { getByRole } = render(() => (
			<DateFieldExample
				value={new Date(2024, 0, 1)}
				minValue={new Date(2024, 5, 1)}
			/>
		));

		expect(getByRole("group")).toHaveAttribute("aria-invalid", "true");
	});

	it("commits a typed date and advances focus between segments", () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<DateFieldExample onChange={onChangeSpy} />
		));

		const [month, day, year] = getAllByRole("spinbutton");

		month!.focus();
		typeText("3");
		// "3" can't be followed by another digit for a month, so focus moves on.
		expect(document.activeElement).toBe(day);

		typeText("14");
		expect(document.activeElement).toBe(year);
		expect(onChangeSpy).not.toHaveBeenCalled();

		typeText("2025");

		expect(onChangeSpy).toHaveBeenCalled();
		const committed = onChangeSpy.mock.lastCall![0] as Date;
		expect(committed.getFullYear()).toBe(2025);
		expect(committed.getMonth()).toBe(2);
		expect(committed.getDate()).toBe(14);
	});

	it("clears a segment on Backspace and keeps the other segments", () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<DateFieldExample
				defaultValue={new Date(2024, 0, 5)}
				onChange={onChangeSpy}
			/>
		));

		const [month, day, year] = getAllByRole("spinbutton");

		day!.focus();
		pressKey(day!, "Backspace");

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect(onChangeSpy).toHaveBeenCalledWith(undefined);
		expect(day).toHaveAttribute("data-placeholder");
		expect(day).toHaveTextContent("dd");
		expect(month).toHaveTextContent("1");
		expect(year).toHaveTextContent("2024");

		// Typing the day again completes the date.
		typeText("7");

		expect(onChangeSpy).toHaveBeenCalledTimes(2);
		expect((onChangeSpy.mock.lastCall![0] as Date).getDate()).toBe(7);
	});

	it("commits as soon as the last placeholder segment is set with ArrowUp", () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<DateFieldExample onChange={onChangeSpy} />
		));

		const [month, day, year] = getAllByRole("spinbutton");

		pressKey(month!, "ArrowUp");
		pressKey(day!, "ArrowUp");
		expect(onChangeSpy).not.toHaveBeenCalled();

		pressKey(year!, "ArrowUp");
		expect(onChangeSpy).toHaveBeenCalledTimes(1);
	});

	it("removes the last digit of a two-digit segment on Backspace", () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<DateFieldExample
				defaultValue={new Date(2024, 0, 15)}
				onChange={onChangeSpy}
			/>
		));

		const [, day] = getAllByRole("spinbutton");

		day!.focus();
		pressKey(day!, "Backspace");

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect((onChangeSpy.mock.calls[0]![0] as Date).getDate()).toBe(1);
	});

	it("restores the default value on form reset", () => {
		const { getAllByRole, container } = render(() => (
			<form>
				<DateFieldExample
					defaultValue={new Date(2024, 0, 15)}
					name="date"
					hiddenInput
				/>
			</form>
		));

		const [, day] = getAllByRole("spinbutton");

		fireEvent.keyDown(day!, { key: "ArrowUp" });
		flush();

		const input =
			container.querySelector<HTMLInputElement>('input[name="date"]')!;
		expect(input.value).toBe("2024-01-16");

		container.querySelector("form")!.reset();
		flush();

		expect(input.value).toBe("2024-01-15");
		expect(day).toHaveTextContent("15");
	});

	it("sets the day period with a/p in a 12-hour field", () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<DateFieldExample
				granularity="minute"
				hourCycle={12}
				defaultValue={new Date(2024, 0, 15, 9, 30)}
				onChange={onChangeSpy}
			/>
		));

		const dayPeriod = getAllByRole("spinbutton").find(
			(el) => el.getAttribute("data-type") === "dayPeriod",
		)!;

		dayPeriod.focus();
		typeText("p");

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect((onChangeSpy.mock.calls[0]![0] as Date).getHours()).toBe(21);
		expect(dayPeriod).toHaveTextContent("PM");
	});

	it("resets the segments to placeholders when a controlled value becomes undefined", () => {
		const [value, setValue] = createSignal<Date | undefined>(
			new Date(2024, 0, 15),
		);

		const { getAllByRole } = render(() => (
			<DateFieldExample value={value()} onChange={setValue} />
		));

		const [month, day, year] = getAllByRole("spinbutton");
		expect(day).toHaveTextContent("15");

		setValue(undefined);
		flush();

		expect(month).toHaveAttribute("data-placeholder");
		expect(day).toHaveAttribute("data-placeholder");
		expect(year).toHaveAttribute("data-placeholder");
	});
	it("re-seeds the placeholder date when placeholderValue changes while empty", () => {
		const [placeholder, setPlaceholder] = createSignal(new Date(2020, 5, 10));
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<DateFieldExample
				placeholderValue={placeholder()}
				onChange={onChangeSpy}
			/>
		));

		setPlaceholder(new Date(2030, 5, 10));
		flush();

		const [month, day, year] = getAllByRole("spinbutton");

		pressKey(month!, "ArrowUp");
		pressKey(day!, "ArrowUp");
		pressKey(year!, "ArrowUp");

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect((onChangeSpy.mock.calls[0]![0] as Date).getFullYear()).toBe(2030);
	});

	it("clears partly entered segments on form reset with no default value", () => {
		const { getAllByRole, container } = render(() => (
			<form>
				<DateFieldExample />
			</form>
		));

		const [month, day, year] = getAllByRole("spinbutton");

		pressKey(month!, "ArrowUp");
		pressKey(day!, "ArrowUp");
		pressKey(year!, "ArrowUp");

		day!.focus();
		pressKey(day!, "Backspace");
		pressKey(day!, "Backspace");
		expect(day).toHaveAttribute("data-placeholder");
		expect(month).not.toHaveAttribute("data-placeholder");

		container.querySelector("form")!.reset();
		flush();
		flush();

		expect(month).toHaveAttribute("data-placeholder");
		expect(day).toHaveAttribute("data-placeholder");
		expect(year).toHaveAttribute("data-placeholder");
	});
});
