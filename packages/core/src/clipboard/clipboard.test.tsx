import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import { destroyAnnouncer } from "../live-announcer/index.ts";
import * as Popover from "../popover/index.tsx";
import * as Clipboard from "./index.tsx";

let originalClipboardDescriptor: PropertyDescriptor | undefined;
let originalExecCommandDescriptor: PropertyDescriptor | undefined;

function mockClipboard(writeText?: (text: string) => Promise<void>) {
	Object.defineProperty(navigator, "clipboard", {
		configurable: true,
		writable: true,
		value: writeText ? { writeText } : undefined,
	});
}

function mockExecCommand(result: boolean) {
	const execCommand = vi.fn(() => result);

	Object.defineProperty(document, "execCommand", {
		configurable: true,
		writable: true,
		value: execCommand,
	});

	return execCommand;
}

async function settle() {
	// Let the awaited `writeText` promise resolve, then apply the writes.
	await Promise.resolve();
	await Promise.resolve();
	flush();
}

function ClipboardExample(props: Partial<Clipboard.ClipboardRootProps>) {
	return (
		<Clipboard.Root data-testid="root" value="hello world" {...props}>
			<Clipboard.ValueText data-testid="value-text" />
			<Clipboard.Trigger data-testid="trigger">
				<Clipboard.Indicator data-testid="indicator" fallback="Copy">
					Copied
				</Clipboard.Indicator>
			</Clipboard.Trigger>
		</Clipboard.Root>
	);
}

describe("Clipboard", () => {
	beforeEach(() => {
		originalClipboardDescriptor = Object.getOwnPropertyDescriptor(
			navigator,
			"clipboard",
		);
		originalExecCommandDescriptor = Object.getOwnPropertyDescriptor(
			document,
			"execCommand",
		);
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.clearAllTimers();
		vi.useRealTimers();
		vi.restoreAllMocks();
		destroyAnnouncer();

		if (originalClipboardDescriptor) {
			Object.defineProperty(
				navigator,
				"clipboard",
				originalClipboardDescriptor,
			);
		} else {
			Reflect.deleteProperty(navigator, "clipboard");
		}

		if (originalExecCommandDescriptor) {
			Object.defineProperty(
				document,
				"execCommand",
				originalExecCommandDescriptor,
			);
		} else {
			Reflect.deleteProperty(document, "execCommand");
		}
	});

	it("renders the value text", () => {
		const { getByTestId } = render(() => <ClipboardExample />);

		expect(getByTestId("value-text")).toHaveTextContent("hello world");
	});

	it("renders custom value text children", () => {
		const { getByTestId } = render(() => (
			<Clipboard.Root value="secret">
				<Clipboard.ValueText data-testid="value-text">••••</Clipboard.ValueText>
			</Clipboard.Root>
		));

		expect(getByTestId("value-text")).toHaveTextContent("••••");
	});

	it("derives the value text id from the root id", () => {
		const { getByTestId } = render(() => <ClipboardExample id="foo" />);

		expect(getByTestId("root")).toHaveAttribute("id", "foo");
		expect(getByTestId("value-text")).toHaveAttribute("id", "foo-value-text");
	});

	it("renders the trigger as a button", () => {
		const { getByTestId } = render(() => <ClipboardExample />);

		const trigger = getByTestId("trigger");

		expect(trigger.tagName).toBe("BUTTON");
		expect(trigger).toHaveAttribute("type", "button");
	});

	it("writes the value to the clipboard when the trigger is clicked", async () => {
		const writeText = vi.fn(() => Promise.resolve());
		mockClipboard(writeText);

		const { getByTestId } = render(() => <ClipboardExample />);

		fireEvent.click(getByTestId("trigger"));
		await settle();

		expect(writeText).toHaveBeenCalledTimes(1);
		expect(writeText).toHaveBeenCalledWith("hello world");
	});

	it("sets data-copied and swaps the indicator, then resets after the default timeout", async () => {
		mockClipboard(() => Promise.resolve());

		const { getByTestId } = render(() => <ClipboardExample />);

		const root = getByTestId("root");
		const trigger = getByTestId("trigger");
		const indicator = getByTestId("indicator");

		expect(trigger).not.toHaveAttribute("data-copied");
		expect(indicator).toHaveTextContent("Copy");

		fireEvent.click(trigger);
		await settle();

		expect(root).toHaveAttribute("data-copied");
		expect(trigger).toHaveAttribute("data-copied");
		expect(indicator).toHaveAttribute("data-copied");
		expect(getByTestId("value-text")).toHaveAttribute("data-copied");
		expect(indicator).toHaveTextContent("Copied");

		vi.advanceTimersByTime(2999);
		flush();

		expect(trigger).toHaveAttribute("data-copied");

		vi.advanceTimersByTime(1);
		flush();

		expect(root).not.toHaveAttribute("data-copied");
		expect(trigger).not.toHaveAttribute("data-copied");
		expect(indicator).toHaveTextContent("Copy");
	});

	it("respects a custom timeout", async () => {
		mockClipboard(() => Promise.resolve());

		const { getByTestId } = render(() => <ClipboardExample timeout={500} />);

		const trigger = getByTestId("trigger");

		fireEvent.click(trigger);
		await settle();

		expect(trigger).toHaveAttribute("data-copied");

		vi.advanceTimersByTime(500);
		flush();

		expect(trigger).not.toHaveAttribute("data-copied");
	});

	it.each([0, Number.POSITIVE_INFINITY])(
		"keeps the copied state with timeout %s",
		async (timeout) => {
			mockClipboard(() => Promise.resolve());

			const { getByTestId } = render(() => (
				<ClipboardExample timeout={timeout} />
			));

			const trigger = getByTestId("trigger");

			fireEvent.click(trigger);
			await settle();

			vi.advanceTimersByTime(60_000);
			flush();

			expect(trigger).toHaveAttribute("data-copied");
		},
	);

	it("restarts the reset timer when copying again", async () => {
		mockClipboard(() => Promise.resolve());

		const { getByTestId } = render(() => <ClipboardExample timeout={1000} />);

		const trigger = getByTestId("trigger");

		fireEvent.click(trigger);
		await settle();

		vi.advanceTimersByTime(800);
		flush();

		fireEvent.click(trigger);
		await settle();

		vi.advanceTimersByTime(800);
		flush();

		expect(trigger).toHaveAttribute("data-copied");

		vi.advanceTimersByTime(200);
		flush();

		expect(trigger).not.toHaveAttribute("data-copied");
	});

	it("calls onStatusChange when the copied state changes", async () => {
		mockClipboard(() => Promise.resolve());
		const onStatusChange = vi.fn();

		const { getByTestId } = render(() => (
			<ClipboardExample onStatusChange={onStatusChange} />
		));

		fireEvent.click(getByTestId("trigger"));
		await settle();

		expect(onStatusChange).toHaveBeenCalledTimes(1);
		expect(onStatusChange).toHaveBeenLastCalledWith(true);

		vi.advanceTimersByTime(3000);
		flush();

		expect(onStatusChange).toHaveBeenCalledTimes(2);
		expect(onStatusChange).toHaveBeenLastCalledWith(false);
	});

	it("announces the copy through a polite live region", async () => {
		mockClipboard(() => Promise.resolve());

		const { getByTestId } = render(() => <ClipboardExample />);

		fireEvent.click(getByTestId("trigger"));
		await settle();

		const politeLog = document.querySelector(
			'[data-live-announcer] [aria-live="polite"]',
		);

		expect(politeLog).toHaveTextContent("Copied to clipboard");
	});

	it("announces custom translations", async () => {
		mockClipboard(() => Promise.resolve());

		const { getByTestId } = render(() => (
			<ClipboardExample translations={{ copied: "Copié" }} />
		));

		fireEvent.click(getByTestId("trigger"));
		await settle();

		const politeLog = document.querySelector(
			'[data-live-announcer] [aria-live="polite"]',
		);

		expect(politeLog).toHaveTextContent("Copié");
	});

	it("falls back to execCommand when the Clipboard API is unavailable", async () => {
		mockClipboard(undefined);
		const execCommand = mockExecCommand(true);
		const onStatusChange = vi.fn();

		const { getByTestId } = render(() => (
			<ClipboardExample onStatusChange={onStatusChange} />
		));

		const trigger = getByTestId("trigger");
		trigger.focus();

		fireEvent.click(trigger);
		await settle();

		expect(execCommand).toHaveBeenCalledWith("copy");
		expect(trigger).toHaveAttribute("data-copied");
		expect(onStatusChange).toHaveBeenCalledWith(true);

		// The temporary textarea is removed and focus is restored.
		expect(document.querySelector("textarea")).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("calls onCopyError when writeText rejects", async () => {
		const error = new Error("denied");
		mockClipboard(() => Promise.reject(error));
		const onCopyError = vi.fn();
		const onStatusChange = vi.fn();

		const { getByTestId } = render(() => (
			<ClipboardExample
				onCopyError={onCopyError}
				onStatusChange={onStatusChange}
			/>
		));

		fireEvent.click(getByTestId("trigger"));
		await settle();

		expect(onCopyError).toHaveBeenCalledWith(error);
		expect(onStatusChange).not.toHaveBeenCalled();
		expect(getByTestId("trigger")).not.toHaveAttribute("data-copied");
	});

	it("calls onCopyError when the execCommand fallback fails", async () => {
		mockClipboard(undefined);
		mockExecCommand(false);
		const onCopyError = vi.fn();

		const { getByTestId } = render(() => (
			<ClipboardExample onCopyError={onCopyError} />
		));

		fireEvent.click(getByTestId("trigger"));
		await settle();

		expect(onCopyError).toHaveBeenCalledTimes(1);
		expect(onCopyError.mock.calls[0][0]).toBeInstanceOf(Error);
		expect(getByTestId("trigger")).not.toHaveAttribute("data-copied");
	});

	it("keeps an enclosing popover open when using the execCommand fallback", async () => {
		mockClipboard(undefined);
		const execCommand = mockExecCommand(true);
		const onOpenChange = vi.fn();

		render(() => (
			<Popover.Root defaultOpen onOpenChange={onOpenChange}>
				<Popover.Trigger>Open</Popover.Trigger>
				<Popover.Portal>
					<Popover.Content data-testid="content">
						<Clipboard.Root data-testid="root" value="inside">
							<Clipboard.Trigger data-testid="trigger">Copy</Clipboard.Trigger>
						</Clipboard.Root>
					</Popover.Content>
				</Popover.Portal>
			</Popover.Root>
		));

		// Let the dismissable layer register its outside-interaction listeners.
		vi.runAllTimers();
		flush();

		const root = screen.getByTestId("root");
		const trigger = screen.getByTestId("trigger");
		trigger.focus();

		let textareaParent: Element | null = null;
		execCommand.mockImplementation(() => {
			textareaParent =
				document.querySelector("textarea")?.parentElement ?? null;
			return true;
		});

		fireEvent.click(trigger);
		await settle();

		expect(execCommand).toHaveBeenCalledWith("copy");
		expect(textareaParent).toBe(root);
		expect(onOpenChange).not.toHaveBeenCalled();
		expect(screen.getByTestId("content")).toBeInTheDocument();
		expect(trigger).toHaveAttribute("data-copied");
		expect(document.activeElement).toBe(trigger);
	});

	it("calls the user onClick handler and still copies", async () => {
		const writeText = vi.fn(() => Promise.resolve());
		mockClipboard(writeText);
		const onClick = vi.fn();

		const { getByTestId } = render(() => (
			<Clipboard.Root value="x">
				<Clipboard.Trigger data-testid="trigger" onClick={onClick}>
					Copy
				</Clipboard.Trigger>
			</Clipboard.Root>
		));

		fireEvent.click(getByTestId("trigger"));
		await settle();

		expect(onClick).toHaveBeenCalledTimes(1);
		expect(writeText).toHaveBeenCalledTimes(1);
		expect(writeText).toHaveBeenCalledWith("x");
		expect(getByTestId("trigger")).toHaveAttribute("data-copied");
	});

	it("clears the reset timer on unmount", async () => {
		mockClipboard(() => Promise.resolve());
		const onStatusChange = vi.fn();

		const { getByTestId, unmount } = render(() => (
			<ClipboardExample onStatusChange={onStatusChange} />
		));

		fireEvent.click(getByTestId("trigger"));
		await settle();

		// The live announcer schedules its own cleanup timer, so compare against
		// the count right before unmounting rather than an absolute number.
		const timersBefore = vi.getTimerCount();

		unmount();

		expect(vi.getTimerCount()).toBe(timersBefore - 1);

		vi.advanceTimersByTime(3000);

		expect(onStatusChange).toHaveBeenCalledTimes(1);
	});

	it("ignores a copy that resolves after unmount", async () => {
		let resolveWrite!: () => void;
		mockClipboard(
			() =>
				new Promise<void>((resolve) => {
					resolveWrite = resolve;
				}),
		);
		const onStatusChange = vi.fn();
		const onCopyError = vi.fn();

		const { getByTestId, unmount } = render(() => (
			<ClipboardExample
				onStatusChange={onStatusChange}
				onCopyError={onCopyError}
			/>
		));

		fireEvent.click(getByTestId("trigger"));
		await settle();

		unmount();
		const timersBefore = vi.getTimerCount();

		resolveWrite();
		await settle();

		expect(onStatusChange).not.toHaveBeenCalled();
		expect(onCopyError).not.toHaveBeenCalled();
		expect(document.querySelector("[data-live-announcer]")).toBeNull();
		expect(vi.getTimerCount()).toBe(timersBefore);
	});

	it("ignores a copy that rejects after unmount", async () => {
		let rejectWrite!: (error: unknown) => void;
		mockClipboard(
			() =>
				new Promise<void>((_, reject) => {
					rejectWrite = reject;
				}),
		);
		const onStatusChange = vi.fn();
		const onCopyError = vi.fn();

		const { getByTestId, unmount } = render(() => (
			<ClipboardExample
				onStatusChange={onStatusChange}
				onCopyError={onCopyError}
			/>
		));

		fireEvent.click(getByTestId("trigger"));
		await settle();

		unmount();
		const timersBefore = vi.getTimerCount();

		rejectWrite(new Error("denied"));
		await settle();

		expect(onStatusChange).not.toHaveBeenCalled();
		expect(onCopyError).not.toHaveBeenCalled();
		expect(vi.getTimerCount()).toBe(timersBefore);
	});

	it("exposes the copied state through the context", async () => {
		mockClipboard(() => Promise.resolve());

		function Status() {
			const context = Clipboard.useClipboardContext();
			return (
				<span data-testid="status">{context.copied() ? "yes" : "no"}</span>
			);
		}

		const { getByTestId } = render(() => (
			<Clipboard.Root value="x">
				<Status />
				<Clipboard.Trigger data-testid="trigger">Copy</Clipboard.Trigger>
			</Clipboard.Root>
		));

		expect(getByTestId("status")).toHaveTextContent("no");

		fireEvent.click(getByTestId("trigger"));
		await settle();

		expect(getByTestId("status")).toHaveTextContent("yes");
	});

	it("calls onStatusChange once when two copies finish in the same tick", async () => {
		mockClipboard(() => Promise.resolve());
		const onStatusChange = vi.fn();
		let context!: Clipboard.ClipboardContextValue;

		function Capture() {
			context = Clipboard.useClipboardContext();
			return null;
		}

		render(() => (
			<Clipboard.Root value="x" onStatusChange={onStatusChange}>
				<Capture />
			</Clipboard.Root>
		));

		void context.copy();
		void context.copy();
		await settle();

		expect(onStatusChange.mock.calls).toEqual([[true]]);
	});

	it("does not copy when a native button trigger is disabled", async () => {
		const writeText = vi.fn(() => Promise.resolve());
		mockClipboard(writeText);

		const { getByTestId } = render(() => (
			<Clipboard.Root value="x">
				<Clipboard.Trigger data-testid="trigger" disabled>
					Copy
				</Clipboard.Trigger>
			</Clipboard.Root>
		));

		fireEvent.click(getByTestId("trigger"));
		await settle();

		expect(writeText).not.toHaveBeenCalled();
		expect(getByTestId("trigger")).not.toHaveAttribute("data-copied");
	});

	it("does not copy when a non-native trigger is disabled", async () => {
		const writeText = vi.fn(() => Promise.resolve());
		mockClipboard(writeText);

		const { getByTestId } = render(() => (
			<Clipboard.Root value="x">
				<Clipboard.Trigger as="div" data-testid="trigger" disabled>
					Copy
				</Clipboard.Trigger>
			</Clipboard.Root>
		));

		const trigger = getByTestId("trigger");

		expect(trigger).toHaveAttribute("aria-disabled", "true");

		fireEvent.click(trigger);
		await settle();

		expect(writeText).not.toHaveBeenCalled();
		expect(trigger).not.toHaveAttribute("data-copied");
	});

	it("resets the copied state when the value changes", async () => {
		mockClipboard(() => Promise.resolve());
		const onStatusChange = vi.fn();
		const [value, setValue] = createSignal("a");

		const { getByTestId } = render(() => (
			<Clipboard.Root
				data-testid="root"
				value={value()}
				onStatusChange={onStatusChange}
			>
				<Clipboard.Trigger data-testid="trigger">Copy</Clipboard.Trigger>
			</Clipboard.Root>
		));

		fireEvent.click(getByTestId("trigger"));
		await settle();

		expect(getByTestId("root")).toHaveAttribute("data-copied");

		setValue("b");
		flush();

		expect(getByTestId("root")).not.toHaveAttribute("data-copied");
		expect(onStatusChange.mock.calls).toEqual([[true], [false]]);

		// The old reset timer was cleared.
		vi.advanceTimersByTime(3000);
		flush();

		expect(onStatusChange).toHaveBeenCalledTimes(2);
	});

	it("does not call onStatusChange when the value changes before any copy", () => {
		const onStatusChange = vi.fn();
		const [value, setValue] = createSignal("a");

		render(() => (
			<Clipboard.Root value={value()} onStatusChange={onStatusChange} />
		));

		setValue("b");
		flush();

		expect(onStatusChange).not.toHaveBeenCalled();
	});

	it("resets the copied state when a later copy fails", async () => {
		const error = new Error("denied");
		const writeText = vi.fn(() => Promise.resolve());
		mockClipboard(writeText);
		const onCopyError = vi.fn();
		const onStatusChange = vi.fn();

		const { getByTestId } = render(() => (
			<ClipboardExample
				onCopyError={onCopyError}
				onStatusChange={onStatusChange}
			/>
		));

		const trigger = getByTestId("trigger");

		fireEvent.click(trigger);
		await settle();

		expect(trigger).toHaveAttribute("data-copied");

		writeText.mockImplementation(() => Promise.reject(error));

		fireEvent.click(trigger);
		await settle();

		expect(onCopyError).toHaveBeenCalledWith(error);
		expect(trigger).not.toHaveAttribute("data-copied");
		expect(getByTestId("indicator")).toHaveTextContent("Copy");
		expect(onStatusChange.mock.calls).toEqual([[true], [false]]);

		vi.advanceTimersByTime(3000);
		flush();

		expect(onStatusChange).toHaveBeenCalledTimes(2);
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<Clipboard.Root value="x" {...extra}>
					<Clipboard.ValueText {...extra} />
					<Clipboard.Trigger {...extra}>
						<Clipboard.Indicator {...extra} fallback="Copy">
							Copied
						</Clipboard.Indicator>
					</Clipboard.Trigger>
				</Clipboard.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(4);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});

	it("derives ids for nested ValueText and Trigger parts from the root id", () => {
		const { getByTestId } = render(() => (
			<Clipboard.Root id="api-key" value="secret">
				<Clipboard.ValueText data-testid="value" />
				<Clipboard.Trigger data-testid="trigger">Copy</Clipboard.Trigger>
			</Clipboard.Root>
		));

		expect(getByTestId("value")).toHaveAttribute("id", "api-key-value-text");
		expect(getByTestId("trigger")).toHaveAttribute("id", "api-key-trigger");
	});
});
