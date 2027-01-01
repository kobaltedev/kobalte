import { fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { flush, Repeat } from "solid-js";
import { vi } from "vitest";

import { I18nProvider } from "../i18n/index.tsx";
import * as Rating from ".";

function Stars(props: Rating.RatingRootProps) {
	return (
		<Rating.Root {...props}>
			<Rating.Control>
				<Repeat count={5}>
					{() => (
						<Rating.Item>
							<Rating.ItemControl />
						</Rating.Item>
					)}
				</Repeat>
			</Rating.Control>
			<Rating.HiddenInput data-testid="input" />
		</Rating.Root>
	);
}

describe("Rating", () => {
	it("goes back to no value when its form is reset", async () => {
		const { container, getAllByRole, getByTestId } = render(() => (
			<form>
				<Rating.Root name="stars">
					<Rating.Control>
						<Repeat count={5}>
							{() => (
								<Rating.Item>
									<Rating.ItemControl />
								</Rating.Item>
							)}
						</Repeat>
					</Rating.Control>
					<Rating.HiddenInput data-testid="input" />
				</Rating.Root>
			</form>
		));
		const items = getAllByRole("radio");
		const input = getByTestId("input");
		expect(input).toHaveValue("0");

		items[2].click();
		flush();
		expect(input).toHaveValue("3");

		container.querySelector("form")!.reset();
		await Promise.resolve();
		flush();
		expect(input).toHaveValue("0");

		items[0].focus();
		await userEvent.keyboard("{ArrowRight}");
		expect(input).toHaveValue("1");
		expect(items[0]).toHaveAttribute("aria-checked", "true");
	});

	it.each([
		["defaultValue", { defaultValue: 3 }],
		["value", { value: 3 }],
	])(
		"keeps the hidden input at 3 when its form is reset with %s",
		async (_, props) => {
			const { container, getByTestId } = render(() => (
				<form>
					<Rating.Root name="stars" {...props}>
						<Rating.HiddenInput data-testid="input" />
					</Rating.Root>
				</form>
			));

			container.querySelector("form")!.reset();
			await Promise.resolve();
			flush();
			expect(getByTestId("input")).toHaveValue("3");
		},
	);

	it("keeps its form invalid while it is required and has no value", async () => {
		const { container, getAllByRole, getByTestId } = render(() => (
			<form>
				<Stars name="stars" required />
			</form>
		));
		const form = container.querySelector("form")!;
		const items = getAllByRole("radio");
		expect(form.checkValidity()).toBe(false);

		items[2].click();
		flush();
		expect(getByTestId("input")).toHaveValue("3");
		expect(form.checkValidity()).toBe(true);

		form.reset();
		await Promise.resolve();
		flush();
		expect(form.checkValidity()).toBe(false);

		// Browsers focus the invalid input.
		getByTestId("input").focus();
		expect(items[0]).toHaveFocus();
		await userEvent.keyboard("{ArrowRight}");
		expect(form.checkValidity()).toBe(true);

		await userEvent.keyboard("{ArrowLeft}");
		expect(form.checkValidity()).toBe(false);
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<Rating.Root defaultValue={2} validationState="invalid" {...extra}>
					<Rating.Label {...extra}>Label</Rating.Label>
					<Rating.Control {...extra}>
						<Repeat count={2}>
							{() => (
								<Rating.Item {...extra}>
									<Rating.ItemControl {...extra} />
									<Rating.ItemLabel {...extra}>Star</Rating.ItemLabel>
									<Rating.ItemDescription {...extra}>
										Item description
									</Rating.ItemDescription>
								</Rating.Item>
							)}
						</Repeat>
					</Rating.Control>
					<Rating.Description {...extra}>Description</Rating.Description>
					<Rating.ErrorMessage {...extra}>Error</Rating.ErrorMessage>
				</Rating.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(13);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	it("can be reached with Tab when it has no value", async () => {
		const onChange = vi.fn();
		const { getAllByRole } = render(() => <Stars onChange={onChange} />);
		const items = getAllByRole("radio");

		await userEvent.tab();
		expect(document.activeElement).toBe(items[0]);
		expect(items.map((item) => item.tabIndex)).toEqual([0, -1, -1, -1, -1]);

		await userEvent.keyboard("{ArrowRight}{ArrowRight}");
		expect(onChange).toHaveBeenLastCalledWith(2);
		expect(document.activeElement).toBe(items[1]);
		expect(items.map((item) => item.tabIndex)).toEqual([-1, 0, -1, -1, -1]);
	});

	it("can be reached again after ArrowLeft cleared it", async () => {
		const { getAllByRole } = render(() => <Stars defaultValue={1} />);
		const items = getAllByRole("radio");

		await userEvent.tab();
		await userEvent.keyboard("{ArrowLeft}");
		expect(items[0]).toHaveAttribute("aria-checked", "false");

		await userEvent.tab();
		expect(document.activeElement).toBe(document.body);
		await userEvent.tab();
		expect(document.activeElement).toBe(items[0]);
	});

	it("selects the focused item with Space when it has no value", async () => {
		const onChange = vi.fn();
		const { getAllByRole } = render(() => <Stars onChange={onChange} />);
		const items = getAllByRole("radio");

		items[0].focus();
		await userEvent.keyboard(" ");
		expect(onChange).toHaveBeenLastCalledWith(1);
		expect(items[0]).toHaveAttribute("aria-checked", "true");
	});

	it("keeps the value on Space after End", async () => {
		const { getAllByRole, getByTestId } = render(() => <Stars />);

		getAllByRole("radio")[0].focus();
		await userEvent.keyboard("{End} ");
		expect(getByTestId("input")).toHaveValue("5");
	});

	it("keeps a half value on Space", async () => {
		const { getAllByRole, getByTestId } = render(() => (
			<Stars defaultValue={2.5} allowHalf />
		));

		getAllByRole("radio")[2].focus();
		await userEvent.keyboard(" ");
		expect(getByTestId("input")).toHaveValue("2.5");
	});

	describe.each([
		["LTR", "en-US", "{ArrowRight}", 10],
		["RTL", "ar-EG", "{ArrowLeft}", 90],
	])("in %s", (_dir, locale, nextKey, firstHalfX) => {
		const setup = (props: Rating.RatingRootProps = {}) => {
			const { getAllByRole, getByTestId } = render(() => (
				<I18nProvider locale={locale}>
					<Stars {...props} />
				</I18nProvider>
			));
			return { items: getAllByRole("radio"), input: getByTestId("input") };
		};
		const highlighted = (items: HTMLElement[]) =>
			items.map((item) => item.hasAttribute("data-highlighted"));

		it.each([false, true])(
			"checks the item clicked without a pointer move (allowHalf: %s)",
			(allowHalf) => {
				const { items, input } = setup({ allowHalf });

				items[1].click();
				flush();
				expect(input).toHaveValue("2");
				expect(items[1]).toHaveAttribute("aria-checked", "true");
				expect(document.activeElement).toBe(items[1]);
				expect(highlighted(items)).toEqual([true, true, false, false, false]);
			},
		);

		it("sets the same value when the pointer moves before the click", () => {
			const { items, input } = setup();

			fireEvent.pointerMove(items[1]);
			flush();
			expect(highlighted(items)).toEqual([true, true, false, false, false]);

			items[1].click();
			flush();
			expect(input).toHaveValue("2");
			expect(items[1]).toHaveAttribute("aria-checked", "true");
			expect(document.activeElement).toBe(items[1]);
		});

		it("sets a half value from the first half of an item", () => {
			const { items, input } = setup({ allowHalf: true });
			vi.spyOn(items[1], "getBoundingClientRect").mockReturnValue(
				new DOMRect(0, 0, 100, 100),
			);

			fireEvent.pointerMove(items[1], { clientX: firstHalfX });
			flush();
			items[1].click();
			flush();
			expect(input).toHaveValue("1.5");
			expect(items[1]).toHaveAttribute("aria-checked", "true");
		});

		it("focuses the checked item on arrow keys", async () => {
			const { items, input } = setup({ defaultValue: 2 });

			await userEvent.tab();
			expect(document.activeElement).toBe(items[1]);
			await userEvent.keyboard(nextKey);
			expect(input).toHaveValue("3");
			expect(items[2]).toHaveAttribute("aria-checked", "true");
			expect(document.activeElement).toBe(items[2]);
		});

		it.each(["horizontal", "vertical"] as const)(
			"lowers the value on ArrowUp and raises it on ArrowDown (%s)",
			async (orientation) => {
				const { items, input } = setup({ defaultValue: 2, orientation });

				await userEvent.tab();
				await userEvent.keyboard("{ArrowDown}");
				expect(input).toHaveValue("3");
				expect(document.activeElement).toBe(items[2]);
				await userEvent.keyboard("{ArrowUp}{ArrowUp}");
				expect(input).toHaveValue("1");
				expect(document.activeElement).toBe(items[0]);
			},
		);

		it("starts at the first item without a value", async () => {
			const { items, input } = setup();

			await userEvent.tab();
			expect(document.activeElement).toBe(items[0]);
			items[1].focus();
			await userEvent.keyboard(" ");
			expect(input).toHaveValue("2");
		});
	});

	it.each([
		["rtl", "en-US", "{ArrowLeft}", 90],
		["ltr", "ar-EG", "{ArrowRight}", 10],
	] as const)(
		"follows dir=%s over the %s locale",
		async (dir, locale, nextKey, firstHalfX) => {
			const { getAllByRole, getByTestId } = render(() => (
				<I18nProvider locale={locale}>
					<div dir={dir}>
						<Stars allowHalf defaultValue={2} />
					</div>
				</I18nProvider>
			));
			const items = getAllByRole("radio");
			const input = getByTestId("input");

			await userEvent.tab();
			await userEvent.keyboard(nextKey);
			expect(input).toHaveValue("2.5");

			vi.spyOn(items[3], "getBoundingClientRect").mockReturnValue(
				new DOMRect(0, 0, 100, 100),
			);
			fireEvent.pointerMove(items[3], { clientX: firstHalfX });
			flush();
			items[3].click();
			flush();
			expect(input).toHaveValue("3.5");
		},
	);
});
