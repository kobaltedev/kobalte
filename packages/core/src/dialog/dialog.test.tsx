/*
 * Portions of this file are based on code from react-spectrum.
 * Apache License Version 2.0, Copyright 2020 Adobe.
 *
 * Credits to the React Spectrum team:
 * https://github.com/adobe/react-spectrum/blob/810579b671791f1593108f62cdc1893de3a220e3/packages/@react-spectrum/dialog/test/Dialog.test.js
 */

import { installAnimationsMock } from "@kobalte/tests";
import { render } from "@solidjs/testing-library";
import { createSignal } from "solid-js";

import * as Dialog from ".";

describe("Dialog", () => {
	it("should be labelled by its dialog title", () => {
		const { getByRole, getByTestId } = render(() => (
			<Dialog.Root open>
				<Dialog.Content>
					<Dialog.Title data-testid="title">title</Dialog.Title>
				</Dialog.Content>
			</Dialog.Root>
		));

		const panel = getByRole("dialog");
		const title = getByTestId("title");

		expect(panel).toHaveAttribute("aria-labelledby", title.id);
	});

	it("should be described by its dialog description", () => {
		const { getByRole, getByTestId } = render(() => (
			<Dialog.Root open>
				<Dialog.Content>
					<Dialog.Description data-testid="description">
						description
					</Dialog.Description>
				</Dialog.Content>
			</Dialog.Root>
		));

		const panel = getByRole("dialog");
		const description = getByTestId("description");

		expect(panel).toHaveAttribute("aria-describedby", description.id);
	});

	describe("exit animation", () => {
		const animations = installAnimationsMock();

		const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

		const renderDialog = () => {
			const [open, setOpen] = createSignal(true);

			const result = render(() => (
				<Dialog.Root open={open()}>
					<Dialog.Overlay data-testid="overlay" />
					<Dialog.Content>content</Dialog.Content>
				</Dialog.Root>
			));

			return { ...result, setOpen };
		};

		it("should keep the content mounted until its exit animation finishes", async () => {
			const { getByRole, queryByRole, queryByTestId, setOpen } = renderDialog();

			const finish = animations.animate(getByRole("dialog"));

			setOpen(false);
			await wait();

			expect(queryByRole("dialog")).toBeInTheDocument();
			expect(queryByTestId("overlay")).not.toBeInTheDocument();

			finish();
			await wait();

			expect(queryByRole("dialog")).not.toBeInTheDocument();
		});

		it("should keep the overlay mounted until its exit animation finishes", async () => {
			const { getByTestId, queryByRole, queryByTestId, setOpen } =
				renderDialog();

			const finish = animations.animate(getByTestId("overlay"));

			setOpen(false);
			await wait();

			expect(queryByTestId("overlay")).toBeInTheDocument();
			expect(queryByRole("dialog")).not.toBeInTheDocument();

			finish();
			await wait();

			expect(queryByTestId("overlay")).not.toBeInTheDocument();
		});

		it("should restore body pointer events and scrolling at the right time during the exit animation", async () => {
			const { getByRole, queryByRole, setOpen } = renderDialog();

			expect(document.body.style.pointerEvents).toBe("none");
			expect(document.documentElement.style.overflow).toBe("hidden");

			const finish = animations.animate(getByRole("dialog"));

			setOpen(false);
			await wait();

			// Pointer blocking follows the open state, so it ends when the close starts.
			expect(queryByRole("dialog")).toBeInTheDocument();
			expect(document.body.style.pointerEvents).not.toBe("none");
			// Scroll locking follows the mounted content, so it lasts until the exit ends.
			expect(document.documentElement.style.overflow).toBe("hidden");

			finish();
			await wait();

			expect(queryByRole("dialog")).not.toBeInTheDocument();
			expect(document.documentElement.style.overflow).not.toBe("hidden");
		});

		it("should unmount the content and overlay when no exit animation runs", async () => {
			const { queryByRole, queryByTestId, setOpen } = renderDialog();

			setOpen(false);
			await wait();

			expect(queryByRole("dialog")).not.toBeInTheDocument();
			expect(queryByTestId("overlay")).not.toBeInTheDocument();
		});
	});
});
