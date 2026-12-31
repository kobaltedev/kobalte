import { captureReactivityDiagnostics } from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, For, flush } from "solid-js";
import { vi } from "vitest";

import * as Calendar from ".";

function CalendarExample(props: any) {
	return (
		<Calendar.Root {...props}>
			<Calendar.Header>
				<Calendar.PrevTrigger>Previous</Calendar.PrevTrigger>
				<Calendar.Heading />
				<Calendar.NextTrigger>Next</Calendar.NextTrigger>
			</Calendar.Header>
			<Calendar.Body>
				<Calendar.Grid>
					<Calendar.GridHeader>
						<Calendar.GridHeaderRow>
							{(weekDay) => (
								<Calendar.GridHeaderCell>{weekDay()}</Calendar.GridHeaderCell>
							)}
						</Calendar.GridHeaderRow>
					</Calendar.GridHeader>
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
			</Calendar.Body>
		</Calendar.Root>
	);
}

function getCell(container: HTMLElement, isoDate: string) {
	const el = container.querySelector<HTMLElement>(
		`[data-value="${isoDate}"][data-type="day"]`,
	);
	if (!el) {
		throw new Error(`No day cell trigger found for ${isoDate}`);
	}
	return el;
}

describe("Calendar", () => {
	it("renders a grid of day cells for the visible month", () => {
		const { getByRole } = render(() => (
			<CalendarExample
				selectionMode="single"
				defaultFocusedValue={new Date(2024, 0, 15)}
			/>
		));

		expect(getByRole("grid")).toBeInTheDocument();

		// January 2024 has 31 days.
		const dayButtons = getByRole("grid").querySelectorAll('[data-type="day"]');
		expect(dayButtons.length).toBeGreaterThanOrEqual(31);
	});

	it("does not render a page-level header landmark by default", () => {
		const { queryByRole } = render(() => (
			<CalendarExample
				selectionMode="single"
				defaultFocusedValue={new Date(2024, 0, 15)}
			/>
		));

		expect(queryByRole("banner")).toBeNull();
	});

	it("selects a date by click in 'single' selection mode", () => {
		const onChangeSpy = vi.fn();

		const { container } = render(() => (
			<CalendarExample
				selectionMode="single"
				defaultFocusedValue={new Date(2024, 0, 15)}
				onChange={onChangeSpy}
			/>
		));

		fireEvent.click(getCell(container, "2024-01-15"));

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		expect((onChangeSpy.mock.calls[0]![0] as Date).getDate()).toBe(15);
	});

	it("selects multiple dates by click in 'multiple' selection mode", () => {
		const onChangeSpy = vi.fn();

		const { container } = render(() => (
			<CalendarExample
				selectionMode="multiple"
				defaultFocusedValue={new Date(2024, 0, 15)}
				onChange={onChangeSpy}
			/>
		));

		fireEvent.click(getCell(container, "2024-01-15"));

		expect(onChangeSpy).toHaveBeenCalledTimes(1);
		const dates = onChangeSpy.mock.calls[0]![0] as Date[];
		expect(dates).toHaveLength(1);
		expect(dates[0]!.getDate()).toBe(15);
	});

	it("selects a range by clicking a start then an end date in 'range' selection mode", async () => {
		const onChangeSpy = vi.fn();

		const { container } = render(() => (
			<CalendarExample
				selectionMode="range"
				defaultFocusedValue={new Date(2024, 0, 15)}
				onChange={onChangeSpy}
			/>
		));

		fireEvent.click(getCell(container, "2024-01-10"));

		// Flush the microtask queue so the first click's state update (anchorDate)
		// is committed before the second, separate click reads it — mirrors how a
		// real browser yields between distinct click events.
		await Promise.resolve();

		expect(onChangeSpy).not.toHaveBeenCalled();

		fireEvent.click(getCell(container, "2024-01-20"));

		expect(onChangeSpy).toHaveBeenCalledTimes(1);

		const range = onChangeSpy.mock.calls[0]![0] as {
			start: Date;
			end: Date;
		};

		expect(range.start.getDate()).toBe(10);
		expect(range.end.getDate()).toBe(20);
	});

	describe("contiguous ranges", () => {
		// January 15th 2024 splits the month in two available stretches.
		const isDateUnavailable = (date: Date) =>
			date.getMonth() === 0 && date.getDate() === 15;

		it.each([
			["no bounds", {}],
			["only minValue", { minValue: new Date(2024, 0, 2) }],
			["only maxValue", { maxValue: new Date(2024, 0, 30) }],
			[
				"minValue and maxValue",
				{ minValue: new Date(2024, 0, 2), maxValue: new Date(2024, 0, 30) },
			],
		])(
			"doesn't select past an unavailable date by click with %s",
			(_, bounds) => {
				const onChangeSpy = vi.fn();

				const { container } = render(() => (
					<CalendarExample
						selectionMode="range"
						defaultFocusedValue={new Date(2024, 0, 10)}
						isDateUnavailable={isDateUnavailable}
						onChange={onChangeSpy}
						{...bounds}
					/>
				));

				fireEvent.click(getCell(container, "2024-01-10"));
				flush();

				expect(getCell(container, "2024-01-14")).not.toHaveAttribute(
					"data-disabled",
				);
				expect(getCell(container, "2024-01-20")).toHaveAttribute(
					"data-disabled",
				);

				fireEvent.click(getCell(container, "2024-01-20"));
				flush();

				expect(onChangeSpy).not.toHaveBeenCalled();

				fireEvent.click(getCell(container, "2024-01-14"));
				flush();

				expect(onChangeSpy).toHaveBeenCalledTimes(1);
				expect(onChangeSpy.mock.calls[0]![0]).toEqual({
					start: new Date(2024, 0, 10),
					end: new Date(2024, 0, 14),
				});

				// The whole month is selectable again once the range is committed.
				expect(getCell(container, "2024-01-20")).not.toHaveAttribute(
					"data-disabled",
				);
			},
		);

		it("doesn't select past an unavailable date before the start of the range", () => {
			const onChangeSpy = vi.fn();

			const { container } = render(() => (
				<CalendarExample
					selectionMode="range"
					defaultFocusedValue={new Date(2024, 0, 20)}
					isDateUnavailable={isDateUnavailable}
					onChange={onChangeSpy}
				/>
			));

			fireEvent.click(getCell(container, "2024-01-20"));
			flush();
			fireEvent.click(getCell(container, "2024-01-10"));
			flush();

			expect(onChangeSpy).not.toHaveBeenCalled();
			expect(getCell(container, "2024-01-10")).toHaveAttribute("data-disabled");
			expect(getCell(container, "2024-01-16")).not.toHaveAttribute(
				"data-disabled",
			);
		});

		it("doesn't select past an unavailable date with the keyboard", () => {
			const onChangeSpy = vi.fn();

			const { container, getByRole } = render(() => (
				<CalendarExample
					selectionMode="range"
					defaultFocusedValue={new Date(2024, 0, 10)}
					isDateUnavailable={isDateUnavailable}
					onChange={onChangeSpy}
				/>
			));

			fireEvent.click(getCell(container, "2024-01-10"));
			flush();

			const grid = getByRole("grid");
			fireEvent.keyDown(grid, { key: "ArrowDown" });
			flush();
			fireEvent.keyDown(grid, { key: "Enter" });
			flush();

			expect(onChangeSpy).toHaveBeenCalledTimes(1);
			expect(onChangeSpy.mock.calls[0]![0]).toEqual({
				start: new Date(2024, 0, 10),
				end: new Date(2024, 0, 14),
			});
		});

		it("doesn't select past an unavailable date in another month", () => {
			const onChangeSpy = vi.fn();

			const { container, getByRole } = render(() => (
				<CalendarExample
					selectionMode="range"
					defaultFocusedValue={new Date(2024, 0, 20)}
					isDateUnavailable={(date: Date) =>
						date.getMonth() === 1 && date.getDate() === 5
					}
					onChange={onChangeSpy}
				/>
			));

			fireEvent.click(getCell(container, "2024-01-20"));
			flush();

			const grid = getByRole("grid");
			fireEvent.keyDown(grid, { key: "PageDown" });
			flush();

			expect(getCell(container, "2024-02-04")).toHaveAttribute(
				"data-highlighted",
			);

			fireEvent.click(getCell(container, "2024-02-10"));
			flush();

			expect(onChangeSpy).not.toHaveBeenCalled();

			fireEvent.keyDown(grid, { key: "Enter" });
			flush();

			expect(onChangeSpy).toHaveBeenCalledTimes(1);
			expect(onChangeSpy.mock.calls[0]![0]).toEqual({
				start: new Date(2024, 0, 20),
				end: new Date(2024, 1, 4),
			});
		});

		it("selects past an unavailable date with allowsNonContiguousRanges", () => {
			const onChangeSpy = vi.fn();

			const { container } = render(() => (
				<CalendarExample
					selectionMode="range"
					defaultFocusedValue={new Date(2024, 0, 10)}
					isDateUnavailable={isDateUnavailable}
					allowsNonContiguousRanges
					onChange={onChangeSpy}
				/>
			));

			fireEvent.click(getCell(container, "2024-01-10"));
			flush();
			fireEvent.click(getCell(container, "2024-01-20"));
			flush();

			expect(onChangeSpy).toHaveBeenCalledTimes(1);
			expect(onChangeSpy.mock.calls[0]![0]).toEqual({
				start: new Date(2024, 0, 10),
				end: new Date(2024, 0, 20),
			});
		});
	});

	it("moves focus with arrow keys", async () => {
		const { container, getByRole } = render(() => (
			<CalendarExample
				selectionMode="single"
				defaultFocusedValue={new Date(2024, 0, 15)}
			/>
		));

		const grid = getByRole("grid");

		fireEvent.keyDown(grid, { key: "ArrowRight" });
		await Promise.resolve();

		expect(getCell(container, "2024-01-16")).toHaveAttribute("tabindex", "0");
		expect(getCell(container, "2024-01-15")).toHaveAttribute("tabindex", "-1");
	});

	it("disables cells outside of min/max bounds", () => {
		const { container } = render(() => (
			<CalendarExample
				selectionMode="single"
				defaultFocusedValue={new Date(2024, 0, 15)}
				minValue={new Date(2024, 0, 10)}
				maxValue={new Date(2024, 0, 20)}
			/>
		));

		expect(getCell(container, "2024-01-05")).toHaveAttribute(
			"aria-disabled",
			"true",
		);
		expect(getCell(container, "2024-01-25")).toHaveAttribute(
			"aria-disabled",
			"true",
		);
		expect(getCell(container, "2024-01-15")).not.toHaveAttribute(
			"aria-disabled",
		);
	});

	it("reflects disabled state on the grid", () => {
		const { getByRole } = render(() => (
			<CalendarExample
				selectionMode="single"
				defaultFocusedValue={new Date(2024, 0, 15)}
				disabled
			/>
		));

		expect(getByRole("grid")).toHaveAttribute("aria-disabled", "true");
	});

	describe("visible range follows the focused date (no effect relays)", () => {
		const heading = (container: HTMLElement) =>
			container.querySelector("h2")?.textContent;

		it("moves to the next month in the same flush as a keyboard move", () => {
			const diagnostics = captureReactivityDiagnostics();

			try {
				const { container } = render(() => (
					<CalendarExample
						selectionMode="single"
						defaultFocusedValue={new Date(2024, 0, 31)}
					/>
				));
				flush();

				const cell = getCell(container, "2024-01-31");
				cell.focus();
				flush();
				fireEvent.keyDown(cell, { key: "ArrowRight" });
				flush();

				expect(heading(container)).toBe("February 2024");
				expect(document.activeElement).toBe(getCell(container, "2024-02-01"));

				// A second move inside the grid must not toggle isFocused off and on
				// (focusout/focusin between two cells) from within the focus effect.
				fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
				flush();

				expect(document.activeElement).toBe(getCell(container, "2024-02-08"));
				expect(diagnostics.messages()).toEqual([]);
			} finally {
				diagnostics.stop();
			}
		});

		it("follows a controlled focusedValue and a new minValue", () => {
			const diagnostics = captureReactivityDiagnostics();

			try {
				const [focused, setFocused] = createSignal(new Date(2024, 0, 15));
				const [min, setMin] = createSignal(new Date(2024, 0, 1));

				const { container } = render(() => (
					<CalendarExample
						selectionMode="single"
						focusedValue={focused()}
						onFocusChange={setFocused}
						minValue={min()}
					/>
				));
				flush();
				expect(heading(container)).toBe("January 2024");

				setFocused(new Date(2024, 4, 3));
				flush();
				expect(heading(container)).toBe("May 2024");

				setFocused(new Date(2024, 0, 15));
				flush();
				expect(heading(container)).toBe("January 2024");

				setMin(new Date(2024, 2, 3));
				flush();
				expect(heading(container)).toBe("March 2024");

				expect(diagnostics.messages()).toEqual([]);
			} finally {
				diagnostics.stop();
			}
		});

		it("keeps an uncontrolled focused date constrained after min/max loosen again", () => {
			const onFocusChange = vi.fn();
			const [min, setMin] = createSignal(new Date(2024, 0, 1));

			const { container } = render(() => (
				<CalendarExample
					selectionMode="single"
					defaultFocusedValue={new Date(2024, 0, 15)}
					onFocusChange={onFocusChange}
					minValue={min()}
				/>
			));
			flush();
			expect(heading(container)).toBe("January 2024");

			setMin(new Date(2024, 2, 3));
			flush();
			expect(heading(container)).toBe("March 2024");
			expect(getCell(container, "2024-03-03")).toHaveAttribute("tabindex", "0");

			setMin(new Date(2024, 0, 1));
			flush();
			expect(heading(container)).toBe("March 2024");
			expect(getCell(container, "2024-03-03")).toHaveAttribute("tabindex", "0");
		});

		it("commits a constrained focused date when its cell is focused", () => {
			const onFocusChange = vi.fn();
			const [min, setMin] = createSignal<Date | undefined>(undefined);

			const { container } = render(() => (
				<CalendarExample
					selectionMode="single"
					defaultFocusedValue={new Date(2024, 0, 15)}
					onFocusChange={onFocusChange}
					minValue={min()}
				/>
			));
			flush();

			setMin(new Date(2024, 3, 10));
			flush();
			expect(heading(container)).toBe("April 2024");

			const cell = getCell(container, "2024-04-10");
			fireEvent.mouseDown(cell);
			cell.focus();
			fireEvent.click(cell);
			flush();

			setMin(undefined);
			flush();
			expect(heading(container)).toBe("April 2024");
			expect(document.activeElement).toBe(getCell(container, "2024-04-10"));
		});

		it("reports a constrained date to a controlled owner when its cell is focused", () => {
			const [focused, setFocused] = createSignal(new Date(2024, 0, 15));
			const onFocusChange = vi.fn((date: Date) => setFocused(date));
			const [min, setMin] = createSignal(new Date(2024, 3, 10));

			const { container } = render(() => (
				<CalendarExample
					selectionMode="single"
					focusedValue={focused()}
					onFocusChange={onFocusChange}
					minValue={min()}
				/>
			));
			flush();
			expect(heading(container)).toBe("April 2024");

			getCell(container, "2024-04-10").focus();
			flush();

			expect(onFocusChange).toHaveBeenCalledTimes(1);
			expect(onFocusChange.mock.calls[0][0].getTime()).toBe(
				new Date(2024, 3, 10).getTime(),
			);
			expect(focused().getTime()).toBe(new Date(2024, 3, 10).getTime());

			setMin(new Date(2024, 0, 1));
			flush();
			expect(heading(container)).toBe("April 2024");
		});

		it("does not report a constrained date when tightened bounds move focus to its cell", () => {
			const diagnostics = captureReactivityDiagnostics();

			try {
				const [focused, setFocused] = createSignal(new Date(2024, 0, 15));
				const onFocusChange = vi.fn((date: Date) => setFocused(date));
				const [min, setMin] = createSignal(new Date(2024, 0, 1));

				const { container } = render(() => (
					<CalendarExample
						selectionMode="single"
						focusedValue={focused()}
						onFocusChange={onFocusChange}
						minValue={min()}
					/>
				));
				flush();

				getCell(container, "2024-01-15").focus();
				flush();

				// The cell's focus effect moves DOM focus to the constrained cell. Its focus
				// echo must not call onFocusChange from inside the effect.
				setMin(new Date(2024, 2, 3));
				flush();

				expect(heading(container)).toBe("March 2024");
				expect(document.activeElement).toBe(getCell(container, "2024-03-03"));
				expect(onFocusChange).not.toHaveBeenCalled();
				expect(diagnostics.messages()).toEqual([]);
			} finally {
				diagnostics.stop();
			}
		});

		it("does not report a constrained date to an owner with a fixed focusedValue", () => {
			const onFocusChange = vi.fn();
			const [min, setMin] = createSignal(new Date(2024, 0, 1));

			const { container } = render(() => (
				<CalendarExample
					selectionMode="single"
					focusedValue={new Date(2024, 0, 15)}
					onFocusChange={onFocusChange}
					minValue={min()}
				/>
			));
			flush();

			getCell(container, "2024-01-15").focus();
			flush();

			setMin(new Date(2024, 2, 3));
			flush();

			expect(document.activeElement).toBe(getCell(container, "2024-03-03"));
			expect(onFocusChange).not.toHaveBeenCalled();
		});

		it("does not report an out-of-range controlled focusedValue on autoFocus", () => {
			const onFocusChange = vi.fn();

			const { container } = render(() => (
				<CalendarExample
					selectionMode="single"
					autoFocus
					focusedValue={new Date(2024, 0, 15)}
					onFocusChange={onFocusChange}
					minValue={new Date(2024, 2, 3)}
				/>
			));
			flush();

			expect(document.activeElement).toBe(getCell(container, "2024-03-03"));
			expect(onFocusChange).not.toHaveBeenCalled();
		});

		it("keeps the calendar focused when focus moves between two grids", () => {
			const diagnostics = captureReactivityDiagnostics();

			try {
				const { container } = render(() => (
					<Calendar.Root
						selectionMode="single"
						visibleDuration={{ months: 2 }}
						defaultFocusedValue={new Date(2024, 0, 31)}
					>
						<Calendar.Body>
							<For each={[{ months: 0 }, { months: 1 }]}>
								{(offset) => (
									<Calendar.Grid offset={offset}>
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
								)}
							</For>
						</Calendar.Body>
					</Calendar.Root>
				));
				flush();

				const [first] = container.querySelectorAll<HTMLElement>(
					'[data-value="2024-01-31"][data-type="day"]',
				);
				first.focus();
				flush();
				fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
				flush();

				expect(document.activeElement).toHaveAttribute(
					"data-value",
					"2024-02-01",
				);
				expect(diagnostics.messages()).toEqual([]);
			} finally {
				diagnostics.stop();
			}
		});

		const tabStop = (container: HTMLElement) =>
			container
				.querySelector('[data-type="day"][tabindex="0"]')
				?.getAttribute("data-value");

		it("keeps the visible range on a controlled focusedValue the owner does not update", () => {
			const onFocusChange = vi.fn();

			const { container, getByText } = render(() => (
				<CalendarExample
					selectionMode="single"
					focusedValue={new Date(2024, 0, 15)}
					onFocusChange={onFocusChange}
				/>
			));
			flush();

			// Next trigger (page navigation).
			fireEvent.click(getByText("Next"));
			flush();

			expect(onFocusChange).toHaveBeenCalled();
			expect(heading(container)).toBe("January 2024");
			expect(tabStop(container)).toBe("2024-01-15");

			// PageDown from the grid.
			const cell = getCell(container, "2024-01-15");
			cell.focus();
			flush();
			fireEvent.keyDown(cell, { key: "PageDown" });
			flush();

			expect(heading(container)).toBe("January 2024");
			expect(tabStop(container)).toBe("2024-01-15");
			expect(document.activeElement).toBe(getCell(container, "2024-01-15"));
		});

		it("keeps the visible range when the owner rejects a row move into another month", () => {
			const { container } = render(() => (
				<CalendarExample
					selectionMode="single"
					focusedValue={new Date(2024, 0, 29)}
					onFocusChange={() => {}}
				/>
			));
			flush();

			const cell = getCell(container, "2024-01-29");
			cell.focus();
			flush();
			fireEvent.keyDown(cell, { key: "ArrowDown" });
			flush();

			expect(heading(container)).toBe("January 2024");
			expect(tabStop(container)).toBe("2024-01-29");
			expect(document.activeElement).toBe(getCell(container, "2024-01-29"));
		});

		it("keeps the visible range when the owner only accepts some dates", () => {
			const [focused, setFocused] = createSignal(new Date(2024, 0, 15));

			const { container, getByText } = render(() => (
				<CalendarExample
					selectionMode="single"
					focusedValue={focused()}
					onFocusChange={(date: Date) => {
						if (date.getMonth() === 0) {
							setFocused(date);
						}
					}}
				/>
			));
			flush();

			fireEvent.click(getByText("Next"));
			flush();

			expect(heading(container)).toBe("January 2024");
			expect(tabStop(container)).toBe("2024-01-15");
		});
	});
});
