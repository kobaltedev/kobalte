import { render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { flush, Repeat } from "solid-js";
import { vi } from "vitest";

import * as Rating from ".";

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
});
