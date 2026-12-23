import { render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { flush, Repeat } from "solid-js";
import { vi } from "vitest";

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
});
