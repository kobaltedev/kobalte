import { installAnimationsMock } from "@kobalte/tests";
import { render } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { vi } from "vitest";

import * as NavigationMenu from ".";

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

describe("NavigationMenu", () => {
	beforeAll(() => {
		vi.stubGlobal(
			"ResizeObserver",
			class {
				observe() {}
				unobserve() {}
				disconnect() {}
			},
		);
	});

	afterAll(() => {
		vi.unstubAllGlobals();
	});

	describe("exit animation", () => {
		const animations = installAnimationsMock();

		it("should keep the viewport mounted until its exit animation finishes", async () => {
			const [value, setValue] = createSignal<string | undefined>("learn");

			const { getByTestId, queryByTestId } = render(() => (
				<NavigationMenu.Root value={value()} autoFocusMenu>
					<NavigationMenu.Menu value="learn">
						<NavigationMenu.Trigger>Learn</NavigationMenu.Trigger>
						<NavigationMenu.Portal>
							<NavigationMenu.Content>content</NavigationMenu.Content>
						</NavigationMenu.Portal>
					</NavigationMenu.Menu>
					<NavigationMenu.Viewport data-testid="viewport" />
				</NavigationMenu.Root>
			));
			await wait();

			const finish = animations.animate(getByTestId("viewport"));

			setValue(undefined);
			await wait();

			expect(queryByTestId("viewport")).toBeInTheDocument();

			finish();
			await wait();

			expect(queryByTestId("viewport")).not.toBeInTheDocument();
		});
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			render(() => (
				<NavigationMenu.Root defaultValue="learn" autoFocusMenu {...extra}>
					<NavigationMenu.Menu value="learn" {...extra}>
						<NavigationMenu.Trigger {...extra}>
							Learn
							<NavigationMenu.Icon {...extra} />
						</NavigationMenu.Trigger>
						<NavigationMenu.Portal {...extra}>
							<NavigationMenu.Content {...extra}>
								<NavigationMenu.Item href="#a" {...extra}>
									<NavigationMenu.ItemLabel {...extra}>
										Item
									</NavigationMenu.ItemLabel>
									<NavigationMenu.ItemDescription {...extra}>
										Description
									</NavigationMenu.ItemDescription>
								</NavigationMenu.Item>
							</NavigationMenu.Content>
						</NavigationMenu.Portal>
					</NavigationMenu.Menu>
					<NavigationMenu.Menu value="other" {...extra}>
						<NavigationMenu.Trigger {...extra}>Other</NavigationMenu.Trigger>
					</NavigationMenu.Menu>
					<NavigationMenu.Viewport {...extra}>
						<NavigationMenu.Arrow {...extra} />
					</NavigationMenu.Viewport>
				</NavigationMenu.Root>
			));
			await wait();

			expect(document.body.querySelectorAll("[data-extra]")).toHaveLength(10);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
