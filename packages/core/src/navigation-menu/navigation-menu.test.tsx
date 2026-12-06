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
});
