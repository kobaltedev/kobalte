import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import { FormValidationContext } from "../form-control/form-validation-context.ts";
import * as DatePicker from ".";

function DatePickerExample(props: any) {
	return (
		<DatePicker.Root {...props}>
			<DatePicker.Trigger>
				<DatePicker.Value>Pick a date</DatePicker.Value>
			</DatePicker.Trigger>
			<DatePicker.Portal>
				<DatePicker.Content>
					<DatePicker.Calendar>
						<DatePicker.CalendarHeader>
							<DatePicker.CalendarPrevTrigger>
								Previous
							</DatePicker.CalendarPrevTrigger>
							<DatePicker.CalendarHeading />
							<DatePicker.CalendarNextTrigger>
								Next
							</DatePicker.CalendarNextTrigger>
						</DatePicker.CalendarHeader>
						<DatePicker.CalendarBody>
							<DatePicker.CalendarGrid>
								<DatePicker.CalendarGridBody>
									{(weekIndex: any) => (
										<DatePicker.CalendarGridBodyRow weekIndex={weekIndex()}>
											{(date: any) => (
												<DatePicker.CalendarGridBodyCell date={date()!}>
													<DatePicker.CalendarGridBodyCellTrigger />
												</DatePicker.CalendarGridBodyCell>
											)}
										</DatePicker.CalendarGridBodyRow>
									)}
								</DatePicker.CalendarGridBody>
							</DatePicker.CalendarGrid>
						</DatePicker.CalendarBody>
					</DatePicker.Calendar>
				</DatePicker.Content>
			</DatePicker.Portal>
		</DatePicker.Root>
	);
}

// `DatePicker.Content` renders via `<Portal>`, moving it to `document.body`, outside the
// render's own local `container` — so queries for anything inside it (the calendar grid
// cells, the dialog itself) must use `screen` (bound to the whole document) rather than
// the `container`-scoped queries returned by `render()`.
function getCell(isoDate: string) {
	const el = document.body.querySelector<HTMLElement>(
		`[data-value="${isoDate}"][data-type="day"]`,
	);
	if (!el) {
		throw new Error(`No day cell trigger found for ${isoDate}`);
	}
	return el;
}

describe("DatePicker", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	it("is closed by default", () => {
		render(() => <DatePickerExample selectionMode="single" />);

		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it("opens on trigger click", async () => {
		render(() => <DatePickerExample selectionMode="single" />);

		fireEvent.click(screen.getByRole("button"));
		await Promise.resolve();

		expect(screen.getByRole("dialog")).toBeInTheDocument();
	});

	it("commits a value and closes in 'single' selection mode when a date is clicked", async () => {
		const onChangeSpy = vi.fn();

		render(() => (
			<DatePickerExample
				selectionMode="single"
				defaultValue={new Date(2024, 0, 15)}
				onChange={onChangeSpy}
			/>
		));

		fireEvent.click(screen.getByRole("button"));
		await Promise.resolve();
		expect(screen.getByRole("dialog")).toBeInTheDocument();

		fireEvent.click(getCell("2024-01-20"));
		await Promise.resolve();

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect((onChangeSpy.mock.calls[0]![0] as Date).getDate()).toBe(20);

		// flush the exit transition timer and Solid's microtask scheduler
		vi.runAllTimers();
		await Promise.resolve();

		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it("commits a value and stays open in 'multiple' selection mode", async () => {
		const onChangeSpy = vi.fn();

		render(() => (
			<DatePickerExample
				selectionMode="multiple"
				defaultValue={[new Date(2024, 0, 15)]}
				onChange={onChangeSpy}
			/>
		));

		fireEvent.click(screen.getByRole("button"));
		await Promise.resolve();
		fireEvent.click(getCell("2024-01-20"));
		await Promise.resolve();

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		const dates = onChangeSpy.mock.calls[0]![0] as Date[];
		expect(dates.map((d) => d.getDate()).sort()).toEqual([15, 20]);
		expect(screen.getByRole("dialog")).toBeInTheDocument();
	});

	it("commits a range and closes in 'range' selection mode", async () => {
		const onChangeSpy = vi.fn();

		render(() => (
			<DatePickerExample
				selectionMode="range"
				placeholderValue={new Date(2024, 0, 15)}
				onChange={onChangeSpy}
			/>
		));

		fireEvent.click(screen.getByRole("button"));
		await Promise.resolve();

		fireEvent.click(getCell("2024-01-10"));
		await Promise.resolve();

		expect(onChangeSpy).not.toHaveBeenCalled();

		fireEvent.click(getCell("2024-01-20"));
		await Promise.resolve();

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		const range = onChangeSpy.mock.calls[0]![0] as {
			start: Date;
			end: Date;
		};
		expect(range.start.getDate()).toBe(10);
		expect(range.end.getDate()).toBe(20);
	});

	describe("form reset", () => {
		const jan = (day: number) => new Date(2024, 0, day);

		async function select(...isoDates: string[]) {
			fireEvent.click(screen.getByRole("button", { expanded: false }));
			await Promise.resolve();
			for (const isoDate of isoDates) {
				fireEvent.click(getCell(isoDate));
				await Promise.resolve();
			}
		}

		function renderInForm(props: any, onReset?: (e: Event) => void) {
			const { container } = render(() => (
				<form onReset={onReset}>
					<DatePickerExample name="date" {...props} />
				</form>
			));
			const form = container.querySelector("form")!;
			return {
				form,
				submitted: () => new FormData(form).get("date"),
				trigger: container.querySelector("button")!,
			};
		}

		it.each([
			{
				selectionMode: "single",
				defaultValue: jan(15),
				picked: ["2024-01-20"],
				changed: "2024-01-20",
				initial: "2024-01-15",
				text: "January 15, 2024",
			},
			{
				selectionMode: "single",
				placeholderValue: jan(15),
				picked: ["2024-01-20"],
				changed: "2024-01-20",
				initial: "",
				text: "Pick a date",
			},
			{
				selectionMode: "multiple",
				defaultValue: [jan(15), jan(16)],
				picked: ["2024-01-20"],
				changed: "2024-01-15,2024-01-16,2024-01-20",
				initial: "2024-01-15,2024-01-16",
				text: "January 15, 2024, January 16, 2024",
			},
			{
				selectionMode: "range",
				defaultValue: { start: jan(15), end: jan(16) },
				picked: ["2024-01-20", "2024-01-22"],
				changed: "2024-01-20/2024-01-22",
				initial: "2024-01-15/2024-01-16",
				text: "January 15, 2024 – January 16, 2024",
			},
		])(
			"goes back to '$initial' in '$selectionMode' selection mode",
			async ({ picked, changed, initial, text, ...props }) => {
				const { form, submitted, trigger } = renderInForm({
					...props,
					closeOnSelect: true,
				});

				// Reset the untouched picker first, then twice after a change.
				form.reset();
				expect(submitted()).toBe(initial);

				for (let i = 0; i < 2; i++) {
					await select(...picked);
					expect(submitted()).toBe(changed);
					vi.runAllTimers();
					await Promise.resolve();

					form.reset();
					expect(submitted()).toBe(initial);
					expect(trigger).toHaveTextContent(text);
				}
			},
		);

		it("asks for the default of a controlled value without changing it", () => {
			const onChange = vi.fn();
			const { form, submitted, trigger } = renderInForm({
				value: jan(20),
				defaultValue: jan(15),
				onChange,
			});

			form.reset();
			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenCalledWith(jan(15));
			expect(submitted()).toBe("2024-01-20");
			expect(trigger).toHaveTextContent("January 20, 2024");
		});

		it("submits the default a controlled value is set to", () => {
			const [value, setValue] = createSignal(jan(20));
			const { form, submitted } = renderInForm({
				get value() {
					return value();
				},
				defaultValue: jan(15),
				onChange: setValue,
			});

			form.reset();
			expect(submitted()).toBe("2024-01-15");
		});

		it("keeps the selected date when the reset is canceled", async () => {
			const { form, submitted, trigger } = renderInForm(
				{ defaultValue: jan(15) },
				(e) => e.preventDefault(),
			);
			await select("2024-01-20");

			form.reset();
			flush();
			expect(submitted()).toBe("2024-01-20");
			expect(trigger).toHaveTextContent("January 20, 2024");
		});
	});

	it.each(["single", "multiple", "range"])(
		"closes on Escape from the calendar grid in '%s' selection mode",
		async (selectionMode) => {
			render(() => (
				<DatePickerExample
					selectionMode={selectionMode}
					placeholderValue={new Date(2024, 0, 15)}
				/>
			));

			const trigger = screen.getByRole("button");
			fireEvent.click(trigger);
			await Promise.resolve();

			const cell = getCell("2024-01-15");
			cell.focus();
			flush();

			fireEvent.keyDown(cell, { key: "Escape" });
			await Promise.resolve();
			vi.runAllTimers();
			await Promise.resolve();

			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
			expect(trigger).toHaveFocus();
		},
	);

	it("cancels a range in progress on the first Escape and closes on the second", async () => {
		const onChangeSpy = vi.fn();

		render(() => (
			<DatePickerExample
				selectionMode="range"
				placeholderValue={new Date(2024, 0, 15)}
				onChange={onChangeSpy}
			/>
		));

		fireEvent.click(screen.getByRole("button"));
		await Promise.resolve();

		const cell = getCell("2024-01-15");
		cell.focus();
		fireEvent.click(cell);
		flush();
		expect(cell).toHaveAttribute("data-selection-start");

		fireEvent.keyDown(cell, { key: "Escape" });
		flush();
		expect(cell).not.toHaveAttribute("data-selection-start");
		expect(screen.getByRole("dialog")).toBeInTheDocument();

		fireEvent.keyDown(cell, { key: "Escape" });
		await Promise.resolve();
		vi.runAllTimers();
		await Promise.resolve();

		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
		expect(onChangeSpy).not.toHaveBeenCalled();
	});

	it("marks the root invalid with a form error for its name", () => {
		render(() => (
			<FormValidationContext
				value={{
					validationBehavior: () => "aria",
					getErrors: (name) => (name === "date" ? ["Fully booked"] : []),
					registerControl: () => () => {},
				}}
			>
				<DatePickerExample selectionMode="single" name="date" />
			</FormValidationContext>
		));

		expect(screen.getAllByRole("group")[0]).toHaveAttribute(
			"aria-invalid",
			"true",
		);
	});

	it("reflects invalid validation state on the input when value is outside min/max", () => {
		render(() => (
			<DatePickerExample
				selectionMode="single"
				value={new Date(2024, 0, 1)}
				minValue={new Date(2024, 5, 1)}
			/>
		));

		expect(document.querySelector('[aria-invalid="true"]')).not.toBeNull();
	});

	it("does not open when disabled", () => {
		render(() => <DatePickerExample selectionMode="single" disabled />);

		fireEvent.click(screen.getByRole("button"));

		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});
});

describe("DatePicker strict reads", () => {
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { unmount } = render(() => (
				<DatePicker.Root
					selectionMode="single"
					defaultOpen
					defaultValue={new Date(2024, 0, 15)}
					validationState="invalid"
					{...extra}
				>
					<DatePicker.Label {...extra}>Date</DatePicker.Label>
					<DatePicker.Trigger {...extra}>
						<DatePicker.Value {...extra}>Pick a date</DatePicker.Value>
					</DatePicker.Trigger>
					<DatePicker.Description {...extra}>Help</DatePicker.Description>
					<DatePicker.ErrorMessage {...extra}>Error</DatePicker.ErrorMessage>
					<DatePicker.Portal>
						<DatePicker.Content {...extra}>
							<DatePicker.Calendar {...extra}>
								<DatePicker.CalendarHeader {...extra}>
									<DatePicker.CalendarPrevTrigger {...extra}>
										Previous
									</DatePicker.CalendarPrevTrigger>
									<DatePicker.CalendarHeading {...extra} />
									<DatePicker.CalendarNextTrigger {...extra}>
										Next
									</DatePicker.CalendarNextTrigger>
								</DatePicker.CalendarHeader>
								<DatePicker.CalendarBody {...extra}>
									<DatePicker.CalendarGrid {...extra}>
										<DatePicker.CalendarGridHeader {...extra}>
											<DatePicker.CalendarGridHeaderRow {...extra}>
												{(weekDay: any) => (
													<DatePicker.CalendarGridHeaderCell
														data-repeat
														{...extra}
													>
														{weekDay()}
													</DatePicker.CalendarGridHeaderCell>
												)}
											</DatePicker.CalendarGridHeaderRow>
										</DatePicker.CalendarGridHeader>
										<DatePicker.CalendarGridBody {...extra}>
											{(weekIndex: any) => (
												<DatePicker.CalendarGridBodyRow
													weekIndex={weekIndex()}
													data-repeat
													{...extra}
												>
													{(date: any) => (
														<DatePicker.CalendarGridBodyCell
															date={date()!}
															data-repeat
															{...extra}
														>
															<DatePicker.CalendarGridBodyCellTrigger
																data-repeat
																{...extra}
															/>
														</DatePicker.CalendarGridBodyCell>
													)}
												</DatePicker.CalendarGridBodyRow>
											)}
										</DatePicker.CalendarGridBody>
									</DatePicker.CalendarGrid>
								</DatePicker.CalendarBody>
							</DatePicker.Calendar>
						</DatePicker.Content>
					</DatePicker.Portal>
				</DatePicker.Root>
			));

			flush();

			// Content is portalled to document.body, so count across the document.
			const repeated = document.querySelectorAll("[data-repeat]").length;
			expect(repeated).toBeGreaterThan(0);
			// Root, Label, Trigger, Value, Description, ErrorMessage, Content,
			// Calendar, Header, PrevTrigger, Heading, NextTrigger, Body, Grid,
			// GridHeader, GridHeaderRow, GridBody + every repeated row/cell.
			expect(document.querySelectorAll("[data-extra]")).toHaveLength(
				17 + repeated,
			);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
			unmount();
		} finally {
			warn.mockRestore();
		}
	});
});
