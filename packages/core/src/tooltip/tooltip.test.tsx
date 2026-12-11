import { installAnimationsMock } from "@kobalte/tests";
import { render } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { vi } from "vitest";

import * as Tooltip from ".";

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

describe("Tooltip", () => {
	describe("exit animation", () => {
		const animations = installAnimationsMock();

		it("should keep the content mounted until its exit animation finishes", async () => {
			const [open, setOpen] = createSignal(true);

			const { getByTestId, queryByTestId } = render(() => (
				<Tooltip.Root open={open()}>
					<Tooltip.Trigger>trigger</Tooltip.Trigger>
					<Tooltip.Content data-testid="content">content</Tooltip.Content>
				</Tooltip.Root>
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

	it("does not log STRICT_READ_UNTRACKED for a reactive placement", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const [placement] = createSignal<"top" | "bottom">("top");

		render(() => (
			<Tooltip.Root placement={placement()}>
				<Tooltip.Trigger>trigger</Tooltip.Trigger>
				<Tooltip.Content>content</Tooltip.Content>
			</Tooltip.Root>
		));

		const strict = warn.mock.calls
			.map((c) => c.join(" "))
			.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

		expect(strict).toEqual([]);
		warn.mockRestore();
	});
});
