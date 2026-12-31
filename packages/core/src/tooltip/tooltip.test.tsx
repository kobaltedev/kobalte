import { createPointerEvent, installAnimationsMock } from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as Tooltip from ".";

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

describe("Tooltip", () => {
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

		try {
			const extra = () => ({ "data-extra": "" });

			const { baseElement: container } = render(() => (
				<Tooltip.Root defaultOpen {...extra}>
					<Tooltip.Trigger {...extra}>trigger</Tooltip.Trigger>
					<Tooltip.Portal {...extra}>
						<Tooltip.Content {...extra}>
							<Tooltip.Arrow {...extra} />
							content
						</Tooltip.Content>
					</Tooltip.Portal>
				</Tooltip.Root>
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

	describe("open delay", () => {
		const hover = (element: Element, type: "pointerenter" | "pointerleave") =>
			fireEvent(
				element,
				createPointerEvent(type, { pointerId: 1, pointerType: "mouse" }),
			);

		const renderTooltip = (
			name: string,
			onOpenChange = vi.fn<(isOpen: boolean) => void>(),
		) => {
			const { getByText, unmount } = render(() => (
				<Tooltip.Root openDelay={300} onOpenChange={onOpenChange}>
					<Tooltip.Trigger>{name}</Tooltip.Trigger>
				</Tooltip.Root>
			));

			return { trigger: getByText(name), onOpenChange, unmount };
		};

		// Test files share modules. If another file just closed a tooltip, the next one
		// opens without a delay for 300ms.
		beforeAll(() => wait(350));

		beforeEach(() => {
			vi.useFakeTimers();
		});

		afterEach(() => {
			vi.clearAllTimers();
			vi.useRealTimers();
		});

		it("opens after the open delay when the trigger is not clicked", () => {
			const onOpenChange = vi.fn();

			const { getByText } = render(() => (
				<Tooltip.Root
					openDelay={300}
					closeDelay={0}
					onOpenChange={onOpenChange}
				>
					<Tooltip.Trigger>trigger</Tooltip.Trigger>
					<Tooltip.Portal>
						<Tooltip.Content>content</Tooltip.Content>
					</Tooltip.Portal>
				</Tooltip.Root>
			));

			const trigger = getByText("trigger");

			hover(trigger, "pointerenter");
			vi.advanceTimersByTime(299);
			flush();

			expect(onOpenChange).not.toHaveBeenCalled();

			vi.advanceTimersByTime(1);
			flush();

			expect(onOpenChange).toHaveBeenCalledWith(true);
			expect(trigger).toHaveAttribute("aria-describedby");

			// Leave and let the shared warm-up state cool down for the next test.
			hover(trigger, "pointerleave");
			vi.advanceTimersByTime(1000);
			flush();
		});

		it("does not open after the trigger is clicked during the open delay", () => {
			const onOpenChange = vi.fn();

			const { getByText } = render(() => (
				<Tooltip.Root openDelay={300} onOpenChange={onOpenChange}>
					<Tooltip.Trigger>trigger</Tooltip.Trigger>
					<Tooltip.Portal>
						<Tooltip.Content>content</Tooltip.Content>
					</Tooltip.Portal>
				</Tooltip.Root>
			));

			const trigger = getByText("trigger");

			hover(trigger, "pointerenter");
			vi.advanceTimersByTime(100);
			fireEvent.click(trigger);
			vi.advanceTimersByTime(500);
			flush();

			expect(onOpenChange).not.toHaveBeenCalled();
			expect(trigger).not.toHaveAttribute("aria-describedby");
		});

		it("waits for the open delay after an open tooltip unmounts", () => {
			const first = renderTooltip("first trigger");

			hover(first.trigger, "pointerenter");
			vi.advanceTimersByTime(300);
			flush();
			expect(first.onOpenChange).toHaveBeenCalledWith(true);

			first.unmount();
			vi.advanceTimersByTime(60_000);
			expect(first.onOpenChange.mock.calls).toEqual([[true]]);

			const second = renderTooltip("second trigger");
			hover(second.trigger, "pointerenter");
			vi.advanceTimersByTime(299);
			flush();
			expect(second.onOpenChange).not.toHaveBeenCalled();

			vi.advanceTimersByTime(1);
			flush();
			expect(second.onOpenChange).toHaveBeenCalledWith(true);
		});

		it("does not open after unmounting during the open delay", () => {
			const { trigger, onOpenChange, unmount } = renderTooltip("trigger");

			hover(trigger, "pointerenter");
			vi.advanceTimersByTime(100);
			unmount();
			vi.advanceTimersByTime(1000);
			flush();

			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("waits for the open delay after a tooltip unmounts itself when it opens", () => {
			const first = renderTooltip("first trigger");
			const second = renderTooltip(
				"second trigger",
				vi.fn(() => second.unmount()),
			);
			const third = renderTooltip("third trigger");

			hover(first.trigger, "pointerenter");
			vi.advanceTimersByTime(300);
			flush();

			hover(second.trigger, "pointerenter");
			flush();
			expect(second.onOpenChange).toHaveBeenCalledWith(true);

			vi.advanceTimersByTime(1000);
			hover(third.trigger, "pointerenter");
			vi.advanceTimersByTime(299);
			flush();
			expect(third.onOpenChange).not.toHaveBeenCalled();
		});

		it.each([
			[100, true],
			[300, false],
		])(
			"after leaving and unmounting a tooltip, the next one opens at once %ims later: %s",
			(ms, atOnce) => {
				const first = renderTooltip("first trigger");
				const second = renderTooltip("second trigger");

				hover(first.trigger, "pointerenter");
				vi.advanceTimersByTime(300);
				flush();

				hover(first.trigger, "pointerleave");
				first.unmount();
				vi.advanceTimersByTime(ms);

				hover(second.trigger, "pointerenter");
				flush();
				expect(second.onOpenChange).toHaveBeenCalledTimes(atOnce ? 1 : 0);
			},
		);

		it("keeps the pending open delay when an unrelated tooltip unmounts", () => {
			const pending = renderTooltip("pending trigger");
			const unrelated = renderTooltip("unrelated trigger");

			hover(pending.trigger, "pointerenter");
			vi.advanceTimersByTime(100);
			unrelated.unmount();
			vi.advanceTimersByTime(199);
			flush();
			expect(pending.onOpenChange).not.toHaveBeenCalled();

			vi.advanceTimersByTime(1);
			flush();
			expect(pending.onOpenChange).toHaveBeenCalledWith(true);
		});

		it("keeps the next tooltip immediate when an unrelated tooltip unmounts", () => {
			const first = renderTooltip("first trigger");
			const unrelated = renderTooltip("unrelated trigger");
			const second = renderTooltip("second trigger");

			hover(first.trigger, "pointerenter");
			vi.advanceTimersByTime(300);
			flush();
			expect(first.onOpenChange).toHaveBeenCalledWith(true);

			unrelated.unmount();
			hover(second.trigger, "pointerenter");
			flush();
			expect(second.onOpenChange).toHaveBeenCalledWith(true);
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
