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

	describe("hide outside", () => {
		const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

		const outside: HTMLElement[] = [];

		const addToBody = (attrs: Record<string, string> = {}) => {
			const el = document.createElement("div");
			for (const [name, value] of Object.entries(attrs)) {
				el.setAttribute(name, value);
			}
			document.body.appendChild(el);
			outside.push(el);
			return el;
		};

		afterEach(() => {
			for (const el of outside.splice(0)) el.remove();
		});

		it("should aria-hide everything outside a modal dialog while open and restore it on close", async () => {
			const sibling = addToBody();
			const topLayer = addToBody({ "data-kb-top-layer": "" });
			const announcer = addToBody({ "data-live-announcer": "true" });

			const [open, setOpen] = createSignal(false);

			render(() => (
				<Dialog.Root open={open()}>
					<Dialog.Portal>
						<Dialog.Content>content</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			));

			setOpen(true);
			await wait();

			const dialog = document.querySelector<HTMLElement>("[role=dialog]")!;
			expect(dialog).toBeInTheDocument();
			expect(sibling).toHaveAttribute("aria-hidden", "true");
			expect(topLayer).not.toHaveAttribute("aria-hidden");
			expect(announcer).not.toHaveAttribute("aria-hidden");
			expect(dialog.closest("[aria-hidden]")).toBeNull();

			const late = addToBody();
			await wait();

			expect(late).toHaveAttribute("aria-hidden", "true");

			// A top layer nested in content added while open stays visible.
			const lateWrapper = addToBody();
			const lateTopLayer = document.createElement("div");
			lateTopLayer.setAttribute("data-kb-top-layer", "");
			lateWrapper.appendChild(lateTopLayer);
			await wait();

			expect(lateTopLayer.closest('[aria-hidden="true"]')).toBeNull();

			setOpen(false);
			await wait();

			expect(sibling).not.toHaveAttribute("aria-hidden");
			expect(late).not.toHaveAttribute("aria-hidden");
		});

		it("should not aria-hide anything outside a non-modal dialog", async () => {
			const sibling = addToBody();

			render(() => (
				<Dialog.Root open modal={false}>
					<Dialog.Portal>
						<Dialog.Content>content</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			));

			await wait();

			expect(sibling).not.toHaveAttribute("aria-hidden");
		});

		it("should keep the lower dialog's nodes hidden until both stacked dialogs close", async () => {
			const sibling = addToBody();

			const [outerOpen, setOuterOpen] = createSignal(true);
			const [innerOpen, setInnerOpen] = createSignal(false);

			render(() => (
				<Dialog.Root open={outerOpen()}>
					<Dialog.Portal>
						<Dialog.Content>
							outer
							<Dialog.Root open={innerOpen()}>
								<Dialog.Portal>
									<Dialog.Content>inner</Dialog.Content>
								</Dialog.Portal>
							</Dialog.Root>
						</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			));

			await wait();
			setInnerOpen(true);
			await wait();

			const [outer, inner] = Array.from(
				document.querySelectorAll<HTMLElement>("[role=dialog]"),
			);
			expect(inner.closest("[aria-hidden]")).toBeNull();
			expect(outer.closest("[aria-hidden]")).not.toBeNull();
			expect(sibling).toHaveAttribute("aria-hidden", "true");

			setInnerOpen(false);
			await wait();

			expect(outer.closest("[aria-hidden]")).toBeNull();
			expect(sibling).toHaveAttribute("aria-hidden", "true");

			setOuterOpen(false);
			await wait();

			expect(sibling).not.toHaveAttribute("aria-hidden");
		});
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
