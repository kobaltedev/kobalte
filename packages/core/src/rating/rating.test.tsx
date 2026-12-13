import { render } from "@solidjs/testing-library";
import { flush, Repeat } from "solid-js";
import { vi } from "vitest";

import * as Rating from ".";

describe("Rating", () => {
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
