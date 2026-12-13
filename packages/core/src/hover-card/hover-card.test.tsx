import { createPointerEvent } from "@kobalte/tests";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as HoverCard from "./index.tsx";

const firePointer = (
	element: Element | Document,
	type: string,
	opts: { clientX?: number; clientY?: number } = {},
) =>
	fireEvent(
		element,
		createPointerEvent(type, {
			pointerId: 1,
			pointerType: "mouse",
			clientX: opts.clientX ?? 0,
			clientY: opts.clientY ?? 0,
		}),
	);

describe("HoverCard", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.clearAllTimers();
		vi.useRealTimers();
		// Restored here rather than at the end of a test body so a failing
		// assertion can't leak console spies into other files (isolate: false).
		vi.restoreAllMocks();
	});

	it("opens on pointer enter and closes when the pointer moves away", async () => {
		const onOpenChange = vi.fn();
		const consoleError = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});
		const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

		const { getByTestId } = render(() => (
			<>
				<div data-testid="outside">Outside</div>
				<HoverCard.Root
					openDelay={100}
					closeDelay={100}
					ignoreSafeArea
					onOpenChange={onOpenChange}
				>
					<HoverCard.Trigger href="#" data-testid="trigger">
						Trigger
					</HoverCard.Trigger>
					<HoverCard.Portal>
						<HoverCard.Content data-testid="content">Content</HoverCard.Content>
					</HoverCard.Portal>
				</HoverCard.Root>
			</>
		));

		const trigger = getByTestId("trigger");

		expect(screen.queryByTestId("content")).not.toBeInTheDocument();

		firePointer(trigger, "pointerenter");
		vi.advanceTimersByTime(100);
		flush();
		await Promise.resolve();
		flush();

		expect(onOpenChange).toHaveBeenLastCalledWith(true);
		expect(screen.getByTestId("content")).toBeVisible();

		// Leave the trigger, then move the pointer over an unrelated element: the
		// document `pointermove` listener added on open schedules the close.
		firePointer(trigger, "pointerleave");
		firePointer(getByTestId("outside"), "pointermove", {
			clientX: 500,
			clientY: 500,
		});
		vi.advanceTimersByTime(100);
		flush();
		await Promise.resolve();
		flush();

		expect(onOpenChange).toHaveBeenLastCalledWith(false);

		// Let presence finish its (zero-length) exit before checking unmount.
		vi.runAllTimers();
		flush();
		await Promise.resolve();
		flush();

		expect(screen.queryByTestId("content")).not.toBeInTheDocument();

		const diagnostics = [...consoleError.mock.calls, ...consoleWarn.mock.calls]
			.flat()
			.map(String)
			.filter((message) => /PRIMITIVE_IN_EFFECT_CALLBACK/.test(message));
		expect(diagnostics).toEqual([]);
	});

	it("removes the document pointermove listener once closed", async () => {
		const onOpenChange = vi.fn();

		const { getByTestId } = render(() => (
			<>
				<div data-testid="outside">Outside</div>
				<HoverCard.Root
					openDelay={100}
					closeDelay={100}
					ignoreSafeArea
					onOpenChange={onOpenChange}
				>
					<HoverCard.Trigger href="#" data-testid="trigger">
						Trigger
					</HoverCard.Trigger>
					<HoverCard.Portal>
						<HoverCard.Content data-testid="content">Content</HoverCard.Content>
					</HoverCard.Portal>
				</HoverCard.Root>
			</>
		));

		const trigger = getByTestId("trigger");
		const outside = getByTestId("outside");

		firePointer(trigger, "pointerenter");
		vi.advanceTimersByTime(100);
		flush();
		await Promise.resolve();
		flush();

		firePointer(trigger, "pointerleave");
		firePointer(outside, "pointermove", { clientX: 500, clientY: 500 });
		vi.runAllTimers();
		flush();
		await Promise.resolve();
		flush();

		expect(onOpenChange).toHaveBeenLastCalledWith(false);
		const timersAfterClose = vi.getTimerCount();

		// A leaked listener would schedule another close timer on this move.
		firePointer(outside, "pointermove", { clientX: 500, clientY: 500 });

		expect(vi.getTimerCount()).toBe(timersAfterClose);
	});

	it("stays open while the pointer moves over the trigger", async () => {
		const onOpenChange = vi.fn();

		const { getByTestId } = render(() => (
			<HoverCard.Root
				openDelay={100}
				closeDelay={100}
				ignoreSafeArea
				onOpenChange={onOpenChange}
			>
				<HoverCard.Trigger href="#" data-testid="trigger">
					Trigger
				</HoverCard.Trigger>
				<HoverCard.Portal>
					<HoverCard.Content data-testid="content">Content</HoverCard.Content>
				</HoverCard.Portal>
			</HoverCard.Root>
		));

		const trigger = getByTestId("trigger");

		firePointer(trigger, "pointerenter");
		vi.advanceTimersByTime(100);
		flush();
		await Promise.resolve();
		flush();

		expect(screen.getByTestId("content")).toBeVisible();

		firePointer(trigger, "pointermove");
		vi.advanceTimersByTime(200);
		flush();
		await Promise.resolve();
		flush();

		expect(onOpenChange).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId("content")).toBeVisible();
	});

	it("does not log STRICT_READ_UNTRACKED for a reactive placement", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const [placement] = createSignal<"top" | "bottom">("top");

		render(() => (
			<HoverCard.Root placement={placement()}>
				<HoverCard.Trigger>trigger</HoverCard.Trigger>
				<HoverCard.Content>content</HoverCard.Content>
			</HoverCard.Root>
		));

		const strict = warn.mock.calls
			.map((c) => c.join(" "))
			.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

		expect(strict).toEqual([]);
		warn.mockRestore();
	});
});
