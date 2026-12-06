import { installAnimationsMock } from "@kobalte/tests";
import { render } from "@solidjs/testing-library";
import { createSignal } from "solid-js";

import * as Popover from ".";

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

describe("Popover", () => {
	describe("exit animation", () => {
		const animations = installAnimationsMock();

		it("should keep the content mounted until its exit animation finishes", async () => {
			const [open, setOpen] = createSignal(true);

			const { getByTestId, queryByTestId } = render(() => (
				<Popover.Root open={open()}>
					<Popover.Trigger>trigger</Popover.Trigger>
					<Popover.Content data-testid="content">content</Popover.Content>
				</Popover.Root>
			));

			const finish = animations.animate(getByTestId("content"));

			setOpen(false);
			await wait();

			expect(queryByTestId("content")).toBeInTheDocument();

			finish();
			await wait();

			expect(queryByTestId("content")).not.toBeInTheDocument();
		});
	});
});
