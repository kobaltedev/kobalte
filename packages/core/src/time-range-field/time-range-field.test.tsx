import { captureReactivityDiagnostics } from "@kobalte/tests";
import type { RangeValue } from "@kobalte/utils";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, vi } from "vitest";
import { InheritedFormStateContext } from "../form-control/inherited-form-state-context.ts";
import { I18nProvider } from "../i18n/index.tsx";
import type { Time } from "../time-field/types.ts";
import {
	isTimeComplete,
	parseTime,
	resolveTimeGranularity,
	serializeTime,
	toSeconds,
} from "../time-field/utils.ts";
import * as TimeRangeField from "./index.tsx";

function TimeRangeFieldExample(
	props: TimeRangeField.TimeRangeFieldRootOptions & {
		hiddenInputs?: boolean;
	},
) {
	return (
		<TimeRangeField.Root {...props}>
			<TimeRangeField.Label>Opening hours</TimeRangeField.Label>
			<TimeRangeField.Input type="start">
				{(segment) => <TimeRangeField.Segment segment={segment()} />}
			</TimeRangeField.Input>
			<TimeRangeField.Separator data-testid="separator" />
			<TimeRangeField.Input type="end">
				{(segment) => <TimeRangeField.Segment segment={segment()} />}
			</TimeRangeField.Input>
			{props.hiddenInputs && <TimeRangeField.HiddenInputs />}
			<TimeRangeField.ErrorMessage>Invalid range</TimeRangeField.ErrorMessage>
		</TimeRangeField.Root>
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

function getSides(container: HTMLElement) {
	const [start, end] = getInputs(container).map((input) =>
		Array.from(input.querySelectorAll<HTMLElement>('[role="spinbutton"]')),
	);
	return { start: start!, end: end! };
}

function getRoot(container: HTMLElement) {
	return container.querySelector<HTMLElement>(
		'[role="group"]:not([data-range-field-input])',
	)!;
}

const range = (start: Time, end: Time): RangeValue<Time> => ({ start, end });

afterEach(() => {
	vi.restoreAllMocks();
	vi.useRealTimers();
});

describe("TimeRangeField", () => {
	it("renders the segments of both sides, labelled start and end time", () => {
		const { container, getByTestId, getByText } = render(() => (
			<TimeRangeFieldExample hourCycle={24} />
		));

		const { start, end } = getSides(container);
		const [startInput, endInput] = getInputs(container);

		expect(start.map((s) => s.getAttribute("data-type"))).toEqual([
			"hour",
			"minute",
		]);
		expect(end).toHaveLength(2);
		expect(startInput).toHaveAttribute("role", "group");
		expect(startInput).toHaveAttribute("aria-label", "Start time");
		expect(endInput).toHaveAttribute("aria-label", "End time");
		expect(startInput!.getAttribute("aria-labelledby")).toContain(
			getByText("Opening hours").id,
		);
		expect(getByTestId("separator")).toHaveAttribute("aria-hidden", "true");
	});

	it("adds a day period on each side with a 12-hour cycle", () => {
		const { container } = render(() => (
			<TimeRangeFieldExample hourCycle={12} />
		));

		const { start, end } = getSides(container);
		expect(start.map((s) => s.getAttribute("data-type"))).toEqual([
			"hour",
			"minute",
			"dayPeriod",
		]);
		expect(end).toHaveLength(3);
	});

	it("renders both sides of a default value and a controlled value", () => {
		const [value, setValue] = createSignal<RangeValue<Time> | null>(
			range({ hour: 9, minute: 0 }, { hour: 17, minute: 30 }),
		);

		const { container } = render(() => (
			<TimeRangeFieldExample hourCycle={24} value={value()} />
		));

		let { start, end } = getSides(container);
		expect(start.map((s) => s.textContent)).toEqual(["9", "00"]);
		expect(end.map((s) => s.textContent)).toEqual(["17", "30"]);

		setValue(range({ hour: 8, minute: 15 }, { hour: 12, minute: 45 }));
		flush();

		({ start, end } = getSides(container));
		expect(start.map((s) => s.textContent)).toEqual(["8", "15"]);
		expect(end.map((s) => s.textContent)).toEqual(["12", "45"]);
	});

	it("moves from the start to the end and emits only complete ranges", () => {
		const onChange = vi.fn();

		const { container } = render(() => (
			<TimeRangeFieldExample hourCycle={24} onChange={onChange} />
		));

		const { start, end } = getSides(container);

		start[0]!.focus();
		typeText("0930");

		expect(document.activeElement).toBe(end[0]);
		expect(onChange).not.toHaveBeenCalled();

		typeText("17");
		expect(onChange).not.toHaveBeenCalled();

		typeText("45");
		expect(onChange).toHaveBeenLastCalledWith({
			start: { hour: 9, minute: 30 },
			end: { hour: 17, minute: 45 },
		});
	});

	it("crosses the boundary with the arrow keys", () => {
		const { container } = render(() => (
			<TimeRangeFieldExample hourCycle={24} />
		));

		const { start, end } = getSides(container);

		start[1]!.focus();
		pressKey(start[1]!, "ArrowRight");
		expect(document.activeElement).toBe(end[0]);

		pressKey(end[0]!, "ArrowLeft");
		expect(document.activeElement).toBe(start[1]);
	});

	it("reverses the arrow keys in an RTL locale", () => {
		const { container } = render(() => (
			<I18nProvider locale="he">
				<TimeRangeFieldExample hourCycle={24} />
			</I18nProvider>
		));

		const { start, end } = getSides(container);

		start[1]!.focus();
		pressKey(start[1]!, "ArrowLeft");
		expect(document.activeElement).toBe(end[0]);

		pressKey(end[0]!, "ArrowRight");
		expect(document.activeElement).toBe(start[1]);
	});

	it('follows dir="rtl" even under an LTR locale', () => {
		const { container } = render(() => (
			<div dir="rtl">
				<TimeRangeFieldExample hourCycle={24} />
			</div>
		));

		const { start, end } = getSides(container);

		start[1]!.focus();
		pressKey(start[1]!, "ArrowLeft");
		expect(document.activeElement).toBe(end[0]);

		pressKey(end[0]!, "ArrowRight");
		expect(document.activeElement).toBe(start[1]);
	});

	it('follows dir="ltr" over an RTL locale', () => {
		const { container } = render(() => (
			<I18nProvider locale="he">
				<div dir="ltr">
					<TimeRangeFieldExample hourCycle={24} />
				</div>
			</I18nProvider>
		));

		const { start, end } = getSides(container);

		start[1]!.focus();
		pressKey(start[1]!, "ArrowRight");
		expect(document.activeElement).toBe(end[0]);

		pressKey(end[0]!, "ArrowLeft");
		expect(document.activeElement).toBe(start[1]);
	});

	it("moves to the last start segment on Backspace in an empty first end segment", () => {
		const { container } = render(() => (
			<TimeRangeFieldExample hourCycle={24} />
		));

		const { start, end } = getSides(container);

		end[0]!.focus();
		pressKey(end[0]!, "Backspace");

		expect(document.activeElement).toBe(start[1]);
	});

	it("emits null when a complete range is cleared and keeps the other side", () => {
		const onChange = vi.fn();

		const { container } = render(() => (
			<TimeRangeFieldExample
				hourCycle={24}
				onChange={onChange}
				defaultValue={range({ hour: 9, minute: 5 }, { hour: 17, minute: 30 })}
			/>
		));

		const { start, end } = getSides(container);

		start[1]!.focus();
		pressKey(start[1]!, "Backspace");

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith(null);
		expect(end.map((s) => s.textContent)).toEqual(["17", "30"]);
		expect(getInputs(container)[0]).toHaveAttribute("data-placeholder-shown");
	});

	describe("labelling without a Label part", () => {
		function Unlabelled(props: TimeRangeField.TimeRangeFieldRootProps) {
			return (
				<TimeRangeField.Root hourCycle={24} {...props}>
					<TimeRangeField.Input type="start">
						{(segment) => <TimeRangeField.Segment segment={segment()} />}
					</TimeRangeField.Input>
					<TimeRangeField.Input type="end">
						{(segment) => <TimeRangeField.Segment segment={segment()} />}
					</TimeRangeField.Input>
				</TimeRangeField.Root>
			);
		}

		it("labels the inputs and segments with the root's aria-label", () => {
			const { container } = render(() => (
				<Unlabelled id="hours" aria-label="Opening hours" />
			));

			const [start, end] = getInputs(container);

			expect(getRoot(container)).toHaveAttribute("aria-label", "Opening hours");
			expect(start!.getAttribute("aria-labelledby")).toBe(`hours ${start!.id}`);
			expect(end!.getAttribute("aria-labelledby")).toBe(`hours ${end!.id}`);

			const [hour] = getSides(container).start;
			expect(hour!.getAttribute("aria-labelledby")).toContain(
				`hours ${start!.id}`,
			);
		});

		it("labels the inputs with the root's external aria-labelledby", () => {
			const { container } = render(() => (
				<>
					<span id="ext">Opening hours</span>
					<Unlabelled aria-labelledby="ext" />
				</>
			));

			const [start, end] = getInputs(container);

			expect(start!.getAttribute("aria-labelledby")).toBe(`ext ${start!.id}`);
			expect(end!.getAttribute("aria-labelledby")).toBe(`ext ${end!.id}`);
		});
	});

	it("describes a midnight-to-noon range as the segments show it", () => {
		const { container } = render(() => (
			<TimeRangeFieldExample
				hourCycle={12}
				defaultValue={range({ hour: 0, minute: 5 }, { hour: 12, minute: 30 })}
			/>
		));

		const { start, end } = getSides(container);
		expect(start.map((s) => s.textContent)).toEqual(["12", "05", "AM"]);
		expect(end.map((s) => s.textContent)).toEqual(["12", "30", "PM"]);

		const descriptionId = getRoot(container)
			.getAttribute("aria-describedby")!
			.split(" ")[0]!;
		expect(document.getElementById(descriptionId)).toHaveTextContent(
			"Selected Range: 12:05 AM to 12:30 PM",
		);
	});

	it("pads minutes in the range description with a 24-hour cycle", () => {
		const { container } = render(() => (
			<TimeRangeFieldExample
				hourCycle={24}
				defaultValue={range({ hour: 9, minute: 5 }, { hour: 13, minute: 0 })}
			/>
		));

		const descriptionId = getRoot(container)
			.getAttribute("aria-describedby")!
			.split(" ")[0]!;
		expect(document.getElementById(descriptionId)).toHaveTextContent(
			"Selected Range: 9:05 to 13:00",
		);
	});

	it("re-seeds after a rejected clear when the parent clears", () => {
		const [value, setValue] = createSignal<RangeValue<Time> | null>(
			range({ hour: 9, minute: 0 }, { hour: 17, minute: 30 }),
		);
		const onChange = vi.fn((next: RangeValue<Time> | null) => {
			if (next) setValue(next);
		});

		const { container } = render(() => (
			<TimeRangeFieldExample
				hourCycle={24}
				value={value()}
				onChange={onChange}
			/>
		));

		const { start, end } = getSides(container);

		start[1]!.focus();
		pressKey(start[1]!, "Backspace");
		expect(onChange).toHaveBeenCalledWith(null);

		setValue(null);
		flush();

		expect(end.every((s) => s.hasAttribute("data-placeholder"))).toBe(true);
	});

	it("holds the controlled value and hidden inputs when the parent ignores onChange", () => {
		const onChange = vi.fn();
		const controlled = range({ hour: 9, minute: 0 }, { hour: 17, minute: 30 });

		const { container } = render(() => (
			<TimeRangeFieldExample
				hourCycle={24}
				value={controlled}
				onChange={onChange}
				startName="from"
				endName="to"
				hiddenInputs
			/>
		));

		const { start, end } = getSides(container);

		start[0]!.focus();
		pressKey(start[0]!, "ArrowUp");
		flush();

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(start.map((s) => s.textContent)).toEqual(["9", "00"]);
		expect(end.map((s) => s.textContent)).toEqual(["17", "30"]);
		expect(
			container.querySelector<HTMLInputElement>('input[name="from"]')!.value,
		).toBe("09:00");
		expect(
			container.querySelector<HTMLInputElement>('input[name="to"]')!.value,
		).toBe("17:30");
	});

	it("re-seeds when a controlled parent clamps an emitted range to a different value", () => {
		const [value, setValue] = createSignal<RangeValue<Time> | null>(
			range({ hour: 9, minute: 0 }, { hour: 17, minute: 30 }),
		);
		const onChange = vi.fn(() => {
			setValue(range({ hour: 12, minute: 0 }, { hour: 17, minute: 30 }));
		});

		const { container } = render(() => (
			<TimeRangeFieldExample
				hourCycle={24}
				value={value()}
				onChange={onChange}
				startName="from"
				endName="to"
				hiddenInputs
			/>
		));

		const { start } = getSides(container);

		start[0]!.focus();
		pressKey(start[0]!, "ArrowUp");
		flush();

		expect(start.map((s) => s.textContent)).toEqual(["12", "00"]);
		expect(
			container.querySelector<HTMLInputElement>('input[name="from"]')!.value,
		).toBe("12:00");
	});

	describe("validation", () => {
		it("is invalid when the range crosses midnight", () => {
			const { container, getByText } = render(() => (
				<TimeRangeFieldExample
					defaultValue={range({ hour: 22, minute: 0 }, { hour: 2, minute: 0 })}
				/>
			));

			expect(getRoot(container)).toHaveAttribute("aria-invalid", "true");
			expect(getRoot(container)).toHaveAttribute("data-invalid");
			expect(getByText("Invalid range")).toBeInTheDocument();
		});

		it("is valid when start and end are equal", () => {
			const { container } = render(() => (
				<TimeRangeFieldExample
					defaultValue={range({ hour: 9, minute: 0 }, { hour: 9, minute: 0 })}
				/>
			));

			expect(getRoot(container)).not.toHaveAttribute("aria-invalid");
		});

		it("is invalid outside of min and max", () => {
			const { container } = render(() => (
				<>
					<TimeRangeFieldExample
						min={{ hour: 9, minute: 0 }}
						defaultValue={range(
							{ hour: 8, minute: 0 },
							{ hour: 10, minute: 0 },
						)}
					/>
					<TimeRangeFieldExample
						max={{ hour: 17, minute: 0 }}
						defaultValue={range(
							{ hour: 9, minute: 0 },
							{ hour: 18, minute: 0 },
						)}
					/>
				</>
			));

			const roots = container.querySelectorAll(
				'[role="group"]:not([data-range-field-input])',
			);
			expect(roots[0]).toHaveAttribute("aria-invalid", "true");
			expect(roots[1]).toHaveAttribute("aria-invalid", "true");
		});

		it("lets an explicit validationState override the computed one", () => {
			const { container } = render(() => (
				<TimeRangeFieldExample
					validationState="valid"
					defaultValue={range({ hour: 22, minute: 0 }, { hour: 2, minute: 0 })}
				/>
			));

			expect(getRoot(container)).not.toHaveAttribute("aria-invalid");
		});

		it("is not invalid while the range is half entered", () => {
			const { container } = render(() => (
				<TimeRangeFieldExample hourCycle={24} min={{ hour: 12, minute: 0 }} />
			));

			const { start } = getSides(container);
			start[0]!.focus();
			typeText("0930");

			expect(getRoot(container)).not.toHaveAttribute("aria-invalid");
		});
	});

	describe("forms", () => {
		it("submits both sides as 24-hour times", () => {
			const { container } = render(() => (
				<form>
					<TimeRangeFieldExample
						hourCycle={12}
						startName="opens"
						endName="closes"
						hiddenInputs
						defaultValue={range(
							{ hour: 9, minute: 5 },
							{ hour: 17, minute: 30 },
						)}
					/>
				</form>
			));

			const data = new FormData(container.querySelector("form")!);
			expect(data.get("opens")).toBe("09:05");
			expect(data.get("closes")).toBe("17:30");
		});

		it("includes seconds with a second granularity", () => {
			const { container } = render(() => (
				<form>
					<TimeRangeFieldExample
						granularity="second"
						startName="opens"
						endName="closes"
						hiddenInputs
						defaultValue={range(
							{ hour: 9, minute: 5, second: 7 },
							{ hour: 17, minute: 30, second: 0 },
						)}
					/>
				</form>
			));

			const data = new FormData(container.querySelector("form")!);
			expect(data.get("opens")).toBe("09:05:07");
			expect(data.get("closes")).toBe("17:30:00");
		});

		it("restores the default value on form reset", () => {
			const { container } = render(() => (
				<form>
					<TimeRangeFieldExample
						hourCycle={24}
						defaultValue={range(
							{ hour: 9, minute: 0 },
							{ hour: 17, minute: 0 },
						)}
					/>
				</form>
			));

			const { start } = getSides(container);
			start[0]!.focus();
			pressKey(start[0]!, "ArrowUp");
			expect(start[0]).toHaveTextContent("10");

			container.querySelector("form")!.reset();
			flush();

			expect(getSides(container).start[0]).toHaveTextContent("9");
		});

		it("clears a half-typed side on form reset", () => {
			const { container } = render(() => (
				<form>
					<TimeRangeFieldExample hourCycle={24} />
				</form>
			));

			const { start } = getSides(container);
			start[0]!.focus();
			typeText("09");
			expect(start[0]).not.toHaveAttribute("data-placeholder");

			container.querySelector("form")!.reset();
			flush();

			expect(getSides(container).start[0]).toHaveAttribute("data-placeholder");
		});

		it("does not call onChange when a pristine field is reset", () => {
			const onChange = vi.fn();

			const { container } = render(() => (
				<form>
					<TimeRangeFieldExample onChange={onChange} startName="a" />
				</form>
			));

			container.querySelector("form")!.reset();
			flush();
			flush();

			expect(onChange).not.toHaveBeenCalled();
		});

		it("passes required and disabled to the hidden inputs", () => {
			const { container } = render(() => (
				<TimeRangeFieldExample
					startName="opens"
					endName="closes"
					hiddenInputs
					required
					disabled
				/>
			));

			const inputs = container.querySelectorAll("input");
			expect(inputs).toHaveLength(2);
			expect(inputs[0]).toBeRequired();
			expect(inputs[1]).toBeDisabled();
		});

		it("sets a side from an autofilled hidden input", () => {
			const onChange = vi.fn();

			const { container } = render(() => (
				<TimeRangeFieldExample
					hourCycle={24}
					startName="opens"
					endName="closes"
					hiddenInputs
					defaultValue={range({ hour: 9, minute: 0 }, { hour: 17, minute: 0 })}
					onChange={onChange}
				/>
			));

			const [opens] = container.querySelectorAll("input");
			fireEvent.change(opens!, { target: { value: "08:15" } });
			flush();

			expect(onChange).toHaveBeenLastCalledWith({
				start: { hour: 8, minute: 15, second: 0 },
				end: { hour: 17, minute: 0 },
			});
		});

		it("composes HiddenInputs startProps/endProps onChange with autofill", () => {
			const onChange = vi.fn();
			const onStartInputChange = vi.fn();

			const { container } = render(() => (
				<TimeRangeField.Root
					hourCycle={24}
					startName="opens"
					endName="closes"
					defaultValue={range({ hour: 9, minute: 0 }, { hour: 17, minute: 0 })}
					onChange={onChange}
				>
					<TimeRangeField.Input type="start">
						{(segment) => <TimeRangeField.Segment segment={segment()} />}
					</TimeRangeField.Input>
					<TimeRangeField.Input type="end">
						{(segment) => <TimeRangeField.Segment segment={segment()} />}
					</TimeRangeField.Input>
					<TimeRangeField.HiddenInputs
						startProps={{
							"data-testid": "start-hidden",
							onChange: onStartInputChange,
						}}
					/>
				</TimeRangeField.Root>
			));

			const opens = container.querySelector<HTMLInputElement>(
				'[data-testid="start-hidden"]',
			)!;
			fireEvent.change(opens, { target: { value: "08:15" } });
			flush();

			expect(onStartInputChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenLastCalledWith({
				start: { hour: 8, minute: 15, second: 0 },
				end: { hour: 17, minute: 0 },
			});
		});

		it("propagates disabled and readOnly from InheritedFormStateContext", () => {
			const onChange = vi.fn();
			const [isDisabled, setDisabled] = createSignal(true);
			const [isReadOnly, setReadOnly] = createSignal(false);

			const { container } = render(() => (
				<InheritedFormStateContext value={{ isDisabled, isReadOnly }}>
					<TimeRangeFieldExample
						hourCycle={24}
						startName="opens"
						endName="closes"
						hiddenInputs
						onChange={onChange}
						defaultValue={range(
							{ hour: 9, minute: 0 },
							{ hour: 17, minute: 0 },
						)}
					/>
				</InheritedFormStateContext>
			));

			const root = getRoot(container);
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
				<TimeRangeField.Root
					hourCycle={24}
					defaultValue={range({ hour: 9, minute: 0 }, { hour: 17, minute: 30 })}
				>
					<TimeRangeField.Label>Opening hours</TimeRangeField.Label>
					<TimeRangeField.Input type="start">
						{(segment) => <TimeRangeField.Segment segment={segment()} />}
					</TimeRangeField.Input>
					<TimeRangeField.Input type="end">
						{(segment) => <TimeRangeField.Segment segment={segment()} />}
					</TimeRangeField.Input>
					<TimeRangeField.Description>Daily hours</TimeRangeField.Description>
				</TimeRangeField.Root>
			));

			const elements = [
				getRoot(container),
				...getInputs(container),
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

		it("updates value description in the same flush without diagnostics", () => {
			const diagnostics = captureReactivityDiagnostics();

			try {
				const [value, setValue] = createSignal<RangeValue<Time> | null>(null);

				const { container } = render(() => (
					<TimeRangeFieldExample
						hourCycle={24}
						value={value()}
						onChange={setValue}
					/>
				));
				flush();

				const root = getRoot(container);
				expect(root.getAttribute("aria-describedby")).toBeNull();

				setValue(range({ hour: 9, minute: 0 }, { hour: 17, minute: 30 }));
				flush();

				const descId = root.getAttribute("aria-describedby");
				expect(descId).toBeTruthy();
				expect(document.getElementById(descId!)).toHaveTextContent(
					"Selected Range: 9:00 to 17:30",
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
					<TimeRangeField.Root hourCycle={24}>
						<TimeRangeField.Label {...extra}>
							Opening hours
						</TimeRangeField.Label>
						<TimeRangeField.Input type="start" {...extra}>
							{(segment) => (
								<TimeRangeField.Segment segment={segment()} {...extra} />
							)}
						</TimeRangeField.Input>
						<TimeRangeField.Separator {...extra} />
						<TimeRangeField.Input type="end" {...extra}>
							{(segment) => (
								<TimeRangeField.Segment segment={segment()} {...extra} />
							)}
						</TimeRangeField.Input>
					</TimeRangeField.Root>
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

	describe("utils", () => {
		it("isTimeComplete follows the granularity", () => {
			const minute = resolveTimeGranularity("minute");
			const second = resolveTimeGranularity("second");

			expect(isTimeComplete(undefined, minute)).toBe(false);
			expect(isTimeComplete({ hour: 9 }, minute)).toBe(false);
			expect(isTimeComplete({ hour: 9, minute: 0 }, minute)).toBe(true);
			expect(isTimeComplete({ hour: 9, minute: 0 }, second)).toBe(false);
			expect(isTimeComplete({ hour: 9 }, resolveTimeGranularity("hour"))).toBe(
				true,
			);
		});

		it("converts, serializes and parses times", () => {
			expect(toSeconds({ hour: 1, minute: 2, second: 3 })).toBe(3723);
			expect(
				serializeTime({ hour: 7, minute: 5 }, resolveTimeGranularity("minute")),
			).toBe("07:05");
			expect(parseTime("07:05")).toEqual({ hour: 7, minute: 5, second: 0 });
			expect(parseTime("7:05:09")).toEqual({ hour: 7, minute: 5, second: 9 });
			expect(parseTime("25:00")).toBeUndefined();
			expect(parseTime("nope")).toBeUndefined();
		});
	});
});
