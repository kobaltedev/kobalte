import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as Pagination from ".";

describe("Pagination", () => {
	it("renders correctly when changing page", async () => {
		const { getByText, queryAllByText } = render(() => (
			<Pagination.Root
				count={7}
				itemComponent={(props) => (
					<Pagination.Item page={props.page}>Page {props.page}</Pagination.Item>
				)}
				ellipsisComponent={() => (
					<Pagination.Ellipsis>Ellipsis</Pagination.Ellipsis>
				)}
			>
				<Pagination.Items />
				<Pagination.Next>Next</Pagination.Next>
			</Pagination.Root>
		));

		const next = getByText("Next");

		expect(getByText("Page 1")).toBeVisible();
		expect(getByText("Page 2")).toBeVisible();
		expect(queryAllByText("Ellipsis")).toHaveLength(1);
		expect(getByText("Page 7")).toBeVisible();

		fireEvent.click(next);
		await Promise.resolve();

		expect(getByText("Page 1")).toBeVisible();
		expect(getByText("Page 2")).toBeVisible();
		expect(getByText("Page 3")).toBeVisible();
		expect(queryAllByText("Ellipsis")).toHaveLength(1);
		expect(getByText("Page 7")).toBeVisible();

		fireEvent.click(next);
		await Promise.resolve();

		expect(getByText("Page 1")).toBeVisible();
		expect(getByText("Page 2")).toBeVisible();
		expect(getByText("Page 3")).toBeVisible();
		expect(getByText("Page 4")).toBeVisible();
		expect(queryAllByText("Ellipsis")).toHaveLength(1);
		expect(getByText("Page 7")).toBeVisible();

		fireEvent.click(next);
		await Promise.resolve();

		expect(getByText("Page 1")).toBeVisible();
		expect(getByText("Page 3")).toBeVisible();
		expect(getByText("Page 4")).toBeVisible();
		expect(getByText("Page 5")).toBeVisible();
		expect(queryAllByText("Ellipsis")).toHaveLength(2);
		expect(getByText("Page 7")).toBeVisible();

		fireEvent.click(next);
		await Promise.resolve();

		expect(getByText("Page 1")).toBeVisible();
		expect(queryAllByText("Ellipsis")).toHaveLength(1);
		expect(getByText("Page 4")).toBeVisible();
		expect(getByText("Page 5")).toBeVisible();
		expect(getByText("Page 6")).toBeVisible();
		expect(getByText("Page 7")).toBeVisible();

		fireEvent.click(next);
		await Promise.resolve();

		expect(getByText("Page 1")).toBeVisible();
		expect(queryAllByText("Ellipsis")).toHaveLength(1);
		expect(getByText("Page 5")).toBeVisible();
		expect(getByText("Page 6")).toBeVisible();
		expect(getByText("Page 7")).toBeVisible();

		fireEvent.click(next);
		await Promise.resolve();

		expect(getByText("Page 1")).toBeVisible();
		expect(queryAllByText("Ellipsis")).toHaveLength(1);
		expect(getByText("Page 6")).toBeVisible();
		expect(getByText("Page 7")).toBeVisible();
	});

	it("renders correct number of pages", () => {
		const { getByText } = render(() => (
			<Pagination.Root
				count={10}
				itemComponent={(props) => (
					<Pagination.Item page={props.page}>Page {props.page}</Pagination.Item>
				)}
				ellipsisComponent={() => <></>}
			>
				<Pagination.Items />
			</Pagination.Root>
		));

		const page1 = getByText("Page 1");
		const page2 = getByText("Page 2");
		const page10 = getByText("Page 10");

		expect(page1).toBeVisible();
		expect(page2).toBeVisible();
		expect(page10).toBeVisible();
	});

	it("renders correct number of siblings", () => {
		const { getByText } = render(() => (
			<Pagination.Root
				count={10}
				defaultPage={4}
				siblingCount={2}
				itemComponent={(props) => (
					<Pagination.Item page={props.page}>Page {props.page}</Pagination.Item>
				)}
				ellipsisComponent={() => <></>}
			>
				<Pagination.Items />
			</Pagination.Root>
		));

		const page1 = getByText("Page 1");
		const page2 = getByText("Page 2");
		const page3 = getByText("Page 3");
		const page4 = getByText("Page 4");
		const page5 = getByText("Page 5");
		const page6 = getByText("Page 6");
		const page10 = getByText("Page 10");

		expect(page1).toBeVisible();
		expect(page2).toBeVisible();
		expect(page3).toBeVisible();
		expect(page4).toBeVisible();
		expect(page5).toBeVisible();
		expect(page6).toBeVisible();
		expect(page10).toBeVisible();
	});

	it("renders correctly when hiding first/last", () => {
		const { getByText, queryByText } = render(() => (
			<Pagination.Root
				count={10}
				defaultPage={4}
				showFirst={false}
				showLast={false}
				itemComponent={(props) => (
					<Pagination.Item page={props.page}>Page {props.page}</Pagination.Item>
				)}
				ellipsisComponent={() => <></>}
			>
				<Pagination.Items />
			</Pagination.Root>
		));

		const page1 = queryByText("Page 1");
		const page3 = getByText("Page 3");
		const page4 = getByText("Page 4");
		const page5 = getByText("Page 5");
		const page10 = queryByText("Page 10");

		expect(page1).not.toBeInTheDocument();
		expect(page3).toBeVisible();
		expect(page4).toBeVisible();
		expect(page5).toBeVisible();
		expect(page10).not.toBeInTheDocument();
	});

	it("renders correct number of siblings with fixedItems=true", () => {
		const { getByText } = render(() => (
			<Pagination.Root
				count={10}
				fixedItems
				page={3}
				itemComponent={(props) => (
					<Pagination.Item page={props.page}>Page {props.page}</Pagination.Item>
				)}
				ellipsisComponent={() => <></>}
			>
				<Pagination.Items />
			</Pagination.Root>
		));

		const page1 = getByText("Page 1");
		const page2 = getByText("Page 2");
		const page3 = getByText("Page 3");
		const page4 = getByText("Page 4");
		const page5 = getByText("Page 5");
		const page10 = getByText("Page 10");

		expect(page1).toBeVisible();
		expect(page2).toBeVisible();
		expect(page3).toBeVisible();
		expect(page4).toBeVisible();
		expect(page5).toBeVisible();
		expect(page10).toBeVisible();
	});

	it("renders correct number of siblings with fixedItems=no-ellipsis", () => {
		const { getByText } = render(() => (
			<Pagination.Root
				count={10}
				fixedItems="no-ellipsis"
				page={3}
				itemComponent={(props) => (
					<Pagination.Item page={props.page}>Page {props.page}</Pagination.Item>
				)}
				ellipsisComponent={() => <></>}
			>
				<Pagination.Items />
			</Pagination.Root>
		));

		const page1 = getByText("Page 1");
		const page2 = getByText("Page 2");
		const page3 = getByText("Page 3");
		const page4 = getByText("Page 4");
		const page10 = getByText("Page 10");

		expect(page1).toBeVisible();
		expect(page2).toBeVisible();
		expect(page3).toBeVisible();
		expect(page4).toBeVisible();
		expect(page10).toBeVisible();
	});

	it.each(["button", "div"] as const)(
		"disables and re-enables controls rendered as %s",
		(as) => {
			const [disabled, setDisabled] = createSignal(true);
			const onPageChange = vi.fn();

			const { getByText } = render(() => (
				<Pagination.Root
					count={5}
					defaultPage={2}
					disabled={disabled()}
					onPageChange={onPageChange}
					itemComponent={(props) => (
						<Pagination.Item as={as} page={props.page}>
							Page {props.page}
						</Pagination.Item>
					)}
					ellipsisComponent={() => <></>}
				>
					<Pagination.Previous as={as}>Previous</Pagination.Previous>
					<Pagination.Items />
					<Pagination.Next as={as}>Next</Pagination.Next>
				</Pagination.Root>
			));

			const previous = getByText("Previous");
			const next = getByText("Next");
			const page4 = getByText("Page 4");

			for (const control of [previous, next, page4]) {
				if (as === "button") {
					expect(control).toBeDisabled();
				} else {
					expect(control).toHaveAttribute("aria-disabled", "true");
				}
				fireEvent.click(control);
			}
			flush();

			expect(onPageChange).not.toHaveBeenCalled();
			expect(getByText("Page 2")).toHaveAttribute("aria-current", "page");

			setDisabled(false);
			flush();

			for (const control of [next, previous, page4]) {
				fireEvent.click(control);
				flush();
			}

			expect(onPageChange.mock.calls).toEqual([[3], [2], [4]]);
			expect(page4).toHaveAttribute("aria-current", "page");
		},
	);

	it.each(["button", "div"] as const)(
		"reacts to disabled on Previous and Next rendered as %s",
		(as) => {
			const [disabled, setDisabled] = createSignal(true);
			const onPageChange = vi.fn();

			const { getByText } = render(() => (
				<Pagination.Root
					count={3}
					defaultPage={2}
					onPageChange={onPageChange}
					itemComponent={() => <></>}
					ellipsisComponent={() => <></>}
				>
					<Pagination.Previous as={as} disabled={disabled()}>
						Previous
					</Pagination.Previous>
					<Pagination.Next as={as} disabled={disabled()}>
						Next
					</Pagination.Next>
				</Pagination.Root>
			));

			const controls = [getByText("Previous"), getByText("Next")];
			for (const control of controls) {
				expect(control).toHaveAttribute("aria-disabled", "true");
				expect(control).toHaveAttribute("data-disabled", "");
				expect(control).toHaveAttribute("tabindex", "-1");
				if (as === "button") expect(control).toBeDisabled();
				fireEvent.click(control);
			}
			flush();

			expect(onPageChange).not.toHaveBeenCalled();

			setDisabled(false);
			flush();

			for (const control of controls) {
				expect(control).not.toHaveAttribute("aria-disabled");
				expect(control).not.toHaveAttribute("data-disabled");
				if (as === "div") {
					expect(control).toHaveAttribute("tabindex", "0");
				} else {
					expect(control).toBeEnabled();
				}
			}
		},
	);

	it("honors disabled={false} on Previous and Next at the ends", () => {
		const { getByText } = render(() => (
			<Pagination.Root
				count={1}
				itemComponent={() => <></>}
				ellipsisComponent={() => <></>}
			>
				<Pagination.Previous disabled={false}>Previous</Pagination.Previous>
				<Pagination.Next disabled={false}>Next</Pagination.Next>
			</Pagination.Root>
		));

		for (const text of ["Previous", "Next"]) {
			const control = getByText(text);
			expect(control).toBeEnabled();
			expect(control).not.toHaveAttribute("aria-disabled");
			expect(control).not.toHaveAttribute("data-disabled");
			expect(control).not.toHaveAttribute("tabindex");
		}
	});

	it("keeps controls disabled when they set disabled to false", () => {
		const { getByText } = render(() => (
			<Pagination.Root
				count={5}
				defaultPage={2}
				disabled
				itemComponent={(props) => (
					<Pagination.Item disabled={false} page={props.page}>
						Page {props.page}
					</Pagination.Item>
				)}
				ellipsisComponent={() => <></>}
			>
				<Pagination.Previous disabled={false}>Previous</Pagination.Previous>
				<Pagination.Items />
				<Pagination.Next disabled={false}>Next</Pagination.Next>
			</Pagination.Root>
		));

		for (const text of ["Previous", "Page 4", "Next"]) {
			expect(getByText(text)).toBeDisabled();
		}
	});

	it.each(["button", "div"] as const)(
		"disables Previous and Next rendered as %s at the ends when they get disabled={undefined}",
		(as) => {
			const onPageChange = vi.fn();

			const { getByText } = render(() => (
				<Pagination.Root
					count={1}
					onPageChange={onPageChange}
					itemComponent={() => <></>}
					ellipsisComponent={() => <></>}
				>
					<Pagination.Previous as={as} disabled={undefined}>
						Previous
					</Pagination.Previous>
					<Pagination.Next as={as} disabled={undefined}>
						Next
					</Pagination.Next>
				</Pagination.Root>
			));

			for (const text of ["Previous", "Next"]) {
				const control = getByText(text);
				if (as === "button") expect(control).toBeDisabled();
				expect(control).toHaveAttribute("aria-disabled", "true");
				expect(control).toHaveAttribute("data-disabled", "");
				expect(control).toHaveAttribute("tabindex", "-1");
				fireEvent.click(control);
			}
			flush();

			expect(onPageChange).not.toHaveBeenCalled();
		},
	);

	it("does not change the page or follow the link of a disabled item", () => {
		const onPageChange = vi.fn();

		const { getByText } = render(() => (
			<Pagination.Root
				count={3}
				onPageChange={onPageChange}
				itemComponent={(props) => (
					<Pagination.Item
						as="a"
						href={`#${props.page}`}
						page={props.page}
						disabled={props.page === 2}
					>
						Page {props.page}
					</Pagination.Item>
				)}
				ellipsisComponent={() => <></>}
			>
				<Pagination.Items />
			</Pagination.Root>
		));

		// fireEvent returns false when the default action was prevented.
		expect(fireEvent.click(getByText("Page 2"))).toBe(false);
		flush();
		expect(onPageChange).not.toHaveBeenCalled();

		expect(fireEvent.click(getByText("Page 3"))).toBe(true);
		flush();
		expect(onPageChange).toHaveBeenCalledWith(3);
	});

	it("does not follow links while disabled", () => {
		const { getByText } = render(() => (
			<Pagination.Root
				count={5}
				defaultPage={2}
				disabled
				itemComponent={(props) => (
					<Pagination.Item as="a" href={`#${props.page}`} page={props.page}>
						Page {props.page}
					</Pagination.Item>
				)}
				ellipsisComponent={() => <></>}
			>
				<Pagination.Previous as="a" href="#1">
					Previous
				</Pagination.Previous>
				<Pagination.Items />
				<Pagination.Next as="a" href="#3">
					Next
				</Pagination.Next>
			</Pagination.Root>
		));

		// fireEvent returns false when the default action was prevented.
		for (const text of ["Previous", "Page 4", "Next"]) {
			expect(fireEvent.click(getByText(text))).toBe(false);
		}
	});

	it("supports default page", () => {
		const onPageChange = vi.fn();

		const { getByText } = render(() => (
			<Pagination.Root
				defaultPage={4}
				onPageChange={onPageChange}
				count={10}
				itemComponent={() => <></>}
				ellipsisComponent={() => <></>}
			>
				<Pagination.Next>Next</Pagination.Next>
			</Pagination.Root>
		));

		expect(onPageChange).not.toBeCalled();

		const next = getByText("Next");

		fireEvent.click(next);

		expect(onPageChange).toBeCalledTimes(1);
		expect(onPageChange).toHaveBeenCalledWith(5);
	});

	it("supports controlled state", () => {
		const onPageChange = vi.fn();

		const { getByText } = render(() => (
			<Pagination.Root
				page={4}
				onPageChange={onPageChange}
				count={10}
				itemComponent={() => <></>}
				ellipsisComponent={() => <></>}
			>
				<Pagination.Next>Next</Pagination.Next>
			</Pagination.Root>
		));

		expect(onPageChange).not.toBeCalled();

		const next = getByText("Next");

		fireEvent.click(next);

		expect(onPageChange).toBeCalledTimes(1);
		expect(onPageChange).toHaveBeenCalledWith(5);
	});
});

describe("Pagination strict reads", () => {
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<Pagination.Root
					count={10}
					defaultPage={5}
					itemComponent={(props) => (
						<Pagination.Item page={props.page} {...extra}>
							{props.page}
						</Pagination.Item>
					)}
					ellipsisComponent={() => (
						<Pagination.Ellipsis {...extra}>...</Pagination.Ellipsis>
					)}
					{...extra}
				>
					<Pagination.Previous {...extra}>Previous</Pagination.Previous>
					<Pagination.Items />
					<Pagination.Next {...extra}>Next</Pagination.Next>
				</Pagination.Root>
			));
			flush();

			// Root, Previous, Next, 5 items (1, 4, 5, 6, 10) and 2 ellipses.
			expect(container.querySelectorAll("[data-extra]")).toHaveLength(10);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
