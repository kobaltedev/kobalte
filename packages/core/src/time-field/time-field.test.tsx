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

	it.each([
		["AM", 9, "1030", { hour: 10, minute: 30 }],
		["AM", 9, "1230", { hour: 0, minute: 30 }],
		["AM", 9, "230", { hour: 2, minute: 30 }],
		["PM", 15, "1030", { hour: 22, minute: 30 }],
		["PM", 15, "1130", { hour: 23, minute: 30 }],
		["PM", 15, "1230", { hour: 12, minute: 30 }],
		["PM", 15, "0130", { hour: 13, minute: 30 }],
	])(
		"types a 12-hour time in the %s with the hour %i: %s",
		(_, hour, text, expected) => {
			const onChangeSpy = vi.fn();

			const { getAllByRole } = render(() => (
				<TimeFieldExample
					hourCycle={12}
					defaultValue={{ hour, minute: 0 }}
					onChange={onChangeSpy}
				/>
			));

			getAllByRole("spinbutton")[0]!.focus();
			typeText(text);

			expect(onChangeSpy).toHaveBeenLastCalledWith(expected);
		},
	);

	it.each([
		["Home", 9, 0],
		["End", 9, 11],
		["Home", 15, 12],
		["End", 15, 23],
		// 10 PM is shown as "10", so "1" is left.
		["Backspace", 22, 13],
		["Backspace", 15, undefined],
	])(
		"stays in the day period on %s in a 12-hour field with the hour %i",
		(key, hour, expected) => {
			const onChangeSpy = vi.fn();

			const { getAllByRole } = render(() => (
				<TimeFieldExample
					hourCycle={12}
					defaultValue={{ hour, minute: 0 }}
					onChange={onChangeSpy}
				/>
			));

			pressKey(getAllByRole("spinbutton")[0]!, key);

			expect(onChangeSpy).toHaveBeenLastCalledWith({
				hour: expected,
				minute: 0,
			});
		},
	);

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

	it("is not invalid when empty or cleared even with min/max set", () => {
		const { getByRole, getAllByRole, container } = render(() => (
			<form>
				<TimeFieldExample
					min={{ hour: 9, minute: 0 }}
					max={{ hour: 17, minute: 0 }}
				/>
			</form>
		));

		const group = getByRole("group");
		const [hour, minute] = getAllByRole("spinbutton");

		// Empty field with min/max starts valid.
		expect(group).not.toHaveAttribute("aria-invalid");
		expect(group).not.toHaveAttribute("data-invalid");

		// Explicit midnight (00:00) is below min and becomes invalid.
		hour!.focus();
		typeText("0000");
		expect(group).toHaveAttribute("aria-invalid");
		expect(group).toHaveAttribute("data-invalid");

		// Clearing all segments via Backspace leaves { hour: undefined, minute: undefined } -> valid.
		pressKey(minute!, "Backspace");
		pressKey(hour!, "Backspace");
		expect(group).not.toHaveAttribute("aria-invalid");
		expect(group).not.toHaveAttribute("data-invalid");

		// Typing an out-of-range value then resetting the form returns to valid.
		hour!.focus();
		typeText("0800");
		expect(group).toHaveAttribute("aria-invalid");

		container.querySelector("form")!.reset();
		flush();
		expect(group).not.toHaveAttribute("aria-invalid");
		expect(group).not.toHaveAttribute("data-invalid");
	});

	it("still respects explicit validationState on an empty field and empty object value", () => {
		const [value, setValue] = createSignal<Time | undefined>({});
		const { getByRole } = render(() => (
			<TimeFieldExample value={value()} min={{ hour: 9, minute: 0 }} />
		));
		expect(getByRole("group")).not.toHaveAttribute("aria-invalid");

		setValue({ hour: 0, minute: 0 });
		flush();
		expect(getByRole("group")).toHaveAttribute("aria-invalid");

		const { getByRole: getExplicitGroup } = render(() => (
			<TimeFieldExample
				min={{ hour: 9, minute: 0 }}
				validationState="invalid"
			/>
		));
		expect(getExplicitGroup("group")).toHaveAttribute("aria-invalid");
	});

	it.each<[string, Time, TimeField.TimeFieldRootOptions, boolean]>([
		["only a minute", { minute: 30 }, { min: { hour: 9 } }, false],
		[
			"an hour min can still allow",
			{ hour: 10 },
			{ min: { hour: 10, minute: 30 } },
			false,
		],
		["an hour before min", { hour: 8 }, { min: { hour: 9 } }, true],
		["an hour after max", { hour: 18 }, { max: { hour: 17, minute: 0 } }, true],
		[
			"a missing second that can't reach min",
			{ hour: 8, minute: 59 },
			{ min: { hour: 9 }, granularity: "second" },
			true,
		],
		[
			"a hidden minute, which counts as 0",
			{ hour: 9 },
			{ min: { hour: 9, minute: 30 }, granularity: "hour" },
			true,
		],
	])("validates a partial time with %s", (_, value, props, isInvalid) => {
		const { getByRole } = render(() => (
			<TimeFieldExample value={value} {...props} />
		));

		expect(getByRole("group").hasAttribute("aria-invalid")).toBe(isInvalid);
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

	it.each<[string, Time | undefined, string, TimeField.TimeFieldRootOptions]>([
		["an empty field", undefined, "", {}],
		["an empty 12-hour field", undefined, "", { hourCycle: 12 }],
		["a field without minutes", { hour: 9 }, "", {}],
		["a field with only hours", { hour: 9 }, "9", { granularity: "hour" }],
		["midnight", { hour: 0, minute: 0 }, "0:00", {}],
	])("submits %s (%o) as '%s'", (_, defaultValue, expected, props) => {
		const { container } = render(() => (
			<form>
				<TimeFieldExample
					name="time"
					hiddenInput
					defaultValue={defaultValue}
					{...props}
				/>
			</form>
		));

		const form = container.querySelector("form")!;
		expect(new FormData(form).get("time")).toBe(expected);
	});

	it("keeps its form invalid while it is required and incomplete", () => {
		const { container, getAllByRole } = render(() => (
			<form>
				<TimeFieldExample name="time" hiddenInput required />
			</form>
		));

		const form = container.querySelector("form")!;
		const [hour, minute] = getAllByRole("spinbutton");
		expect(form.checkValidity()).toBe(false);

		// Browsers focus the invalid input.
		container.querySelector<HTMLInputElement>('input[name="time"]')!.focus();
		expect(hour).toHaveFocus();

		typeText("9");
		expect(form.checkValidity()).toBe(false);

		typeText("5");
		expect(form.checkValidity()).toBe(true);

		pressKey(minute!, "Backspace");
		expect(form.checkValidity()).toBe(false);
	});

	it.each([
		["3", 15],
		["Home", 12],
		["End", 23],
	])(
		"uses the day period of the placeholder on %s in an empty 12-hour field",
		(key, expected) => {
			const onChangeSpy = vi.fn();

			const { getAllByRole } = render(() => (
				<TimeFieldExample
					hourCycle={12}
					placeholder={{ hour: 15, minute: 0 }}
					onChange={onChangeSpy}
				/>
			));

			const hour = getAllByRole("spinbutton")[0]!;
			hour.focus();
			if (key.length === 1) typeText(key);
			else {
				fireEvent.keyDown(hour, { key });
				flush();
			}

			expect(onChangeSpy).toHaveBeenLastCalledWith({ hour: expected });
		},
	);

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
