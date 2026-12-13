/*
 * Portions of this file are based on code from radix-ui-primitives.
 * MIT Licensed, Copyright (c) 2022 WorkOS.
 *
 * Credits to the Radix UI team:
 * https://github.com/radix-ui/primitives/blob/21a7c97dc8efa79fecca36428eec49f187294085/packages/react/collapsible/src/Collapsible.test.tsx
 */

import { installAnimationsMock, installPointerEvent } from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import type { ComponentProps } from "@solidjs/web";
import { flush } from "solid-js";
import { vi } from "vitest";

import * as Collapsible from ".";

const TRIGGER_TEXT = "Trigger";
const CONTENT_TEXT = "Content";

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

const Example = (props: ComponentProps<typeof Collapsible.Root>) => (
	<Collapsible.Root {...props}>
		<Collapsible.Trigger>{TRIGGER_TEXT}</Collapsible.Trigger>
		<Collapsible.Content>{CONTENT_TEXT}</Collapsible.Content>
	</Collapsible.Root>
);

describe("Collapsible", () => {
	installPointerEvent();

	it("should toggle between open/close the content when clicking the trigger", async () => {
		const { getByText, queryByText } = render(() => <Example />);

		const trigger = getByText(TRIGGER_TEXT);

		fireEvent.click(trigger);
		await Promise.resolve();

		const content = queryByText(CONTENT_TEXT);
		expect(content).toBeVisible();

		fireEvent.click(trigger);
		await Promise.resolve();

		//		expect(content).not.toBeVisible(); // TODO: fix solid-presence vitest
	});

	it("should not open the content when clicking the trigger if disabled", async () => {
		const { getByText, queryByText } = render(() => <Example disabled />);

		const trigger = getByText(TRIGGER_TEXT);

		fireEvent.click(trigger);
		await Promise.resolve();

		const content = queryByText(CONTENT_TEXT);
		expect(content).toBeNull();
	});

	it("should close content when clicking the trigger and collapsible is open uncontrolled", async () => {
		const onOpenChangeSpy = vi.fn();

		const { getByText } = render(() => (
			<Example defaultOpen onOpenChange={onOpenChangeSpy} />
		));

		const trigger = getByText(TRIGGER_TEXT);
		const _content = getByText(CONTENT_TEXT);

		fireEvent.click(trigger);
		await Promise.resolve();

		//		expect(content).not.toBeVisible(); // TODO: fix solid-presence vitest
		expect(onOpenChangeSpy).toHaveBeenCalledWith(false);
	});

	it("should not close content when clicking the trigger and collapsible is open controlled", async () => {
		const onOpenChangeSpy = vi.fn();

		const { getByText } = render(() => (
			<Example open onOpenChange={onOpenChangeSpy} />
		));

		const trigger = getByText(TRIGGER_TEXT);
		const content = getByText(CONTENT_TEXT);

		fireEvent.click(trigger);
		await Promise.resolve();

		expect(content).toBeVisible();
		expect(onOpenChangeSpy).toHaveBeenCalledWith(false);
	});

	describe("exit animation", () => {
		const animations = installAnimationsMock();

		it("should keep the content mounted until its exit animation finishes", async () => {
			const { getByText, queryByText } = render(() => <Example defaultOpen />);

			const finish = animations.animate(getByText(CONTENT_TEXT));

			fireEvent.click(getByText(TRIGGER_TEXT));
			await wait();

			expect(queryByText(CONTENT_TEXT)).toBeInTheDocument();

			finish();
			await wait();

			expect(queryByText(CONTENT_TEXT)).not.toBeInTheDocument();
		});

		it("should unmount the content when no exit animation runs", async () => {
			const { getByText, queryByText } = render(() => <Example defaultOpen />);

			fireEvent.click(getByText(TRIGGER_TEXT));
			await wait();

			expect(queryByText(CONTENT_TEXT)).not.toBeInTheDocument();
		});
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<Collapsible.Root defaultOpen {...extra}>
					<Collapsible.Trigger {...extra}>{TRIGGER_TEXT}</Collapsible.Trigger>
					<Collapsible.Content {...extra}>{CONTENT_TEXT}</Collapsible.Content>
				</Collapsible.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(3);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
