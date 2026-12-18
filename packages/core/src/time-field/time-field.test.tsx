import { captureReactivityDiagnostics } from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, vi } from "vitest";

import * as TimeField from ".";
import type { Time } from "./types.ts";

function TimeFieldExample(
	props: TimeField.TimeFieldRootOptions & { hiddenInput?: boolean },
) {
	return (
		<TimeField.Root {...props}>
			<TimeField.Label>Time</TimeField.Label>
			<TimeField.Input>
				{(segment) => <TimeField.Segment segment={segment()} />}
			</TimeField.Input>
			{props.hiddenInput && <TimeField.HiddenInput />}
		</TimeField.Root>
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

describe("TimeField", () => {
	it("renders hour and minute segments for the default granularity", () => {
		const { getAllByRole } = render(() => <TimeFieldExample />);

		const segments = getAllByRole("spinbutton");

		expect(segments.map((s) => s.getAttribute("data-type"))).toEqual([
			"hour",
			"minute",
		]);
		for (const segment of segments) {
			expect(segment).toHaveAttribute("data-placeholder");
		}
	});

	it("renders a dayPeriod segment in a 12-hour field", () => {
		const { getAllByRole } = render(() => (
			<TimeFieldExample hourCycle={12} granularity="second" />
		));

		expect(
			getAllByRole("spinbutton").map((s) => s.getAttribute("data-type")),
		).toEqual(["hour", "minute", "second", "dayPeriod"]);
	});

	it("renders the segments for a default value", () => {
		const { getAllByRole } = render(() => (
			<TimeFieldExample defaultValue={{ hour: 9, minute: 5 }} />
		));

		const [hour, minute] = getAllByRole("spinbutton");

		expect(hour).toHaveTextContent("9");
		expect(minute).toHaveTextContent("05");
	});

	it("commits typed digits segment by segment and advances focus", () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<TimeFieldExample onChange={onChangeSpy} />
		));

		const [hour, minute] = getAllByRole("spinbutton");

		hour!.focus();
		typeText("9");
		// No hour starts with "9" followed by another digit, so focus moves on.
		expect(document.activeElement).toBe(minute);
		expect(onChangeSpy).toHaveBeenLastCalledWith({ hour: 9 });

		typeText("30");
		expect(onChangeSpy).toHaveBeenLastCalledWith({ hour: 9, minute: 30 });
	});

	it("moves focus to the previous segment on Backspace in an empty segment", () => {
		const { getAllByRole } = render(() => (
			<TimeFieldExample defaultValue={{ hour: 9 }} />
		));

		const [hour, minute] = getAllByRole("spinbutton");

		minute!.focus();
		pressKey(minute!, "Backspace");

		expect(document.activeElement).toBe(hour);
	});

	it("removes the last digit on Backspace", () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<TimeFieldExample
				defaultValue={{ hour: 9, minute: 45 }}
				onChange={onChangeSpy}
			/>
		));

		const [, minute] = getAllByRole("spinbutton");

		minute!.focus();
		pressKey(minute!, "Backspace");

		expect(onChangeSpy).toHaveBeenLastCalledWith({ hour: 9, minute: 4 });
	});

	it("wraps around on ArrowUp/ArrowDown", () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<TimeFieldExample
				defaultValue={{ hour: 23, minute: 0 }}
				onChange={onChangeSpy}
			/>
		));

		const [hour, minute] = getAllByRole("spinbutton");

		pressKey(hour!, "ArrowUp");
		expect(onChangeSpy).toHaveBeenLastCalledWith({ hour: 0, minute: 0 });

		pressKey(minute!, "ArrowDown");
		expect(onChangeSpy).toHaveBeenLastCalledWith({ hour: 0, minute: 59 });
	});

	it("shows 12-hour values and toggles the day period", () => {
		const onChangeSpy = vi.fn();

		const { getAllByRole } = render(() => (
			<TimeFieldExample
				hourCycle={12}
				defaultValue={{ hour: 14, minute: 0 }}
				onChange={onChangeSpy}
			/>
		));

		const [hour, , dayPeriod] = getAllByRole("spinbutton");

		expect(hour).toHaveTextContent("2");
		expect(dayPeriod).toHaveTextContent("PM");

		dayPeriod!.focus();
		typeText("a");

		expect(onChangeSpy).toHaveBeenLastCalledWith({ hour: 2, minute: 0 });
		expect(dayPeriod).toHaveTextContent("AM");
	});

	it("is invalid when the value is outside min/max", () => {
		const { getByRole } = render(() => (
			<TimeFieldExample
				value={{ hour: 8, minute: 0 }}
				min={{ hour: 9, minute: 0 }}
			/>
		));

		// TimeField renders boolean aria attributes, so the attribute is present but empty.
		expect(getByRole("group")).toHaveAttribute("data-invalid");
		expect(getByRole("group")).toHaveAttribute("aria-invalid");
	});

	it("is valid inside min/max", () => {
		const { getByRole } = render(() => (
			<TimeFieldExample
				value={{ hour: 10, minute: 0 }}
				min={{ hour: 9, minute: 0 }}
				max={{ hour: 17, minute: 0 }}
			/>
		));

		expect(getByRole("group")).not.toHaveAttribute("aria-invalid");
	});

	it("serializes the display string into the hidden input", () => {
		const { container } = render(() => (
			<TimeFieldExample
				name="time"
				hiddenInput
				defaultValue={{ hour: 9, minute: 5 }}
			/>
		));

		const input =
			container.querySelector<HTMLInputElement>('input[name="time"]')!;

		expect(input.value).toBe("9:05");
	});

	it("serializes midnight and noon with a 12-hour cycle", () => {
		const [value, setValue] = createSignal<Time | undefined>({
			hour: 0,
			minute: 5,
		});

		const { container } = render(() => (
			<TimeFieldExample
				name="time"
				hiddenInput
				hourCycle={12}
				value={value()}
				onChange={setValue}
			/>
		));

		const input =
			container.querySelector<HTMLInputElement>('input[name="time"]')!;
		expect(input.value).toBe("12:05 AM");

		setValue({ hour: 12, minute: 30 });
		flush();
		expect(input.value).toBe("12:30 PM");

		setValue({ hour: 23, minute: 0 });
		flush();
		expect(input.value).toBe("11:00 PM");
	});

	it("parses midnight and noon from an autofilled hidden input", () => {
		const onChangeSpy = vi.fn();

		const { container } = render(() => (
			<TimeFieldExample
				name="time"
				hiddenInput
				hourCycle={12}
				onChange={onChangeSpy}
			/>
		));

		const input =
			container.querySelector<HTMLInputElement>('input[name="time"]')!;

		fireEvent.change(input, { target: { value: "12:05 AM" } });
		flush();
		expect(onChangeSpy.mock.lastCall![0]).toMatchObject({ hour: 0, minute: 5 });

		fireEvent.change(input, { target: { value: "12:30 PM" } });
		flush();
		expect(onChangeSpy.mock.lastCall![0]).toMatchObject({
			hour: 12,
			minute: 30,
		});
	});

	it("restores the default value on form reset", () => {
		const { getAllByRole, container } = render(() => (
			<form>
				<TimeFieldExample
					name="time"
					hiddenInput
					defaultValue={{ hour: 9, minute: 5 }}
				/>
			</form>
		));

		const [hour] = getAllByRole("spinbutton");

		pressKey(hour!, "ArrowUp");
		expect(hour).toHaveTextContent("10");

		container.querySelector("form")!.reset();
		flush();

		expect(hour).toHaveTextContent("9");
	});
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<TimeField.Root
					name="time"
					validationState="invalid"
					defaultValue={{ hour: 9, minute: 30 }}
					{...extra}
				>
					<TimeField.Label {...extra}>Time</TimeField.Label>
					<TimeField.Input {...extra}>
						{(segment) => (
							<TimeField.Segment segment={segment()} data-repeat {...extra} />
						)}
					</TimeField.Input>
					<TimeField.HiddenInput {...extra} />
					<TimeField.Description {...extra}>Help</TimeField.Description>
					<TimeField.ErrorMessage {...extra}>Error</TimeField.ErrorMessage>
				</TimeField.Root>
			));

			flush();

			const segments = container.querySelectorAll("[data-repeat]").length;
			expect(segments).toBeGreaterThan(0);
			// Root, Label, Input, HiddenInput, Description, ErrorMessage + segments.
			expect(container.querySelectorAll("[data-extra]")).toHaveLength(
				6 + segments,
			);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	it("updates the segment aria-label and aria-describedby in the same flush as the Input props", () => {
		const diagnostics = captureReactivityDiagnostics();

		try {
			const [label, setLabel] = createSignal("a");
			const [describedBy, setDescribedBy] = createSignal("x");

			const { getAllByRole } = render(() => (
				<TimeField.Root>
					<TimeField.Label>Time</TimeField.Label>
					<TimeField.Input
						aria-label={label()}
						aria-describedby={describedBy()}
					>
						{(segment) => <TimeField.Segment segment={segment()} />}
					</TimeField.Input>
					<TimeField.Description>Description</TimeField.Description>
				</TimeField.Root>
			));
			flush();

			const hour = getAllByRole("spinbutton")[0];
			expect(hour).toHaveAttribute("aria-label", "hour, a");
			expect(hour.getAttribute("aria-describedby")).toMatch(
				/^x .*-description$/,
			);

			setLabel("b");
			setDescribedBy("y");
			flush();

			expect(hour).toHaveAttribute("aria-label", "hour, b");
			expect(hour.getAttribute("aria-describedby")).toMatch(
				/^y .*-description$/,
			);
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it("auto-advances to the next segment after typing two digits in a two-digit segment", () => {
		const onChangeSpy = vi.fn();
		const { getAllByRole } = render(() => (
			<TimeFieldExample onChange={onChangeSpy} />
		));

		const [hour, minute] = getAllByRole("spinbutton");

		hour!.focus();
		typeText("05");

		expect(onChangeSpy).toHaveBeenLastCalledWith({ hour: 5 });
		expect(document.activeElement).toBe(minute);
	});
});
