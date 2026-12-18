import { cleanup, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";

import * as Presence from ".";

describe("Presence", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllTimers();
		vi.useRealTimers();
	});

	it("renders its children when present", () => {
		const { getByTestId } = render(() => (
			<Presence.Root present>
				<div data-testid="content" />
			</Presence.Root>
		));

		expect(getByTestId("content")).toBeInTheDocument();
	});

	it("does not render its children when not present", () => {
		const { queryByTestId } = render(() => (
			<Presence.Root present={false}>
				<div data-testid="content" />
			</Presence.Root>
		));

		expect(queryByTestId("content")).toBeNull();
	});

	it("unmounts right away without a transition duration", async () => {
		vi.useFakeTimers();
		const [present, setPresent] = createSignal(true);

		const { queryByTestId } = render(() => (
			<Presence.Root present={present()}>
				<div data-testid="content" />
			</Presence.Root>
		));

		setPresent(false);
		flush();
		await vi.advanceTimersByTimeAsync(0);
		flush();

		expect(queryByTestId("content")).toBeNull();
	});

	it("stays mounted for 'transitionDuration' after 'present' becomes false", async () => {
		vi.useFakeTimers();
		const [present, setPresent] = createSignal(true);

		const { queryByTestId } = render(() => (
			<Presence.Root present={present()} transitionDuration={200}>
				<div data-testid="content" />
			</Presence.Root>
		));

		setPresent(false);
		flush();

		await vi.advanceTimersByTimeAsync(150);
		flush();
		expect(queryByTestId("content")).toBeInTheDocument();

		await vi.advanceTimersByTimeAsync(100);
		flush();
		expect(queryByTestId("content")).toBeNull();
	});

	it("passes the transition state to a render function", async () => {
		vi.useFakeTimers();
		const [present, setPresent] = createSignal(true);

		const { getByTestId, queryByTestId } = render(() => (
			<Presence.Root present={present()} transitionDuration={200}>
				{(state) => (
					<div
						data-testid="content"
						data-visible={state.isVisible() ? "" : undefined}
						data-exiting={state.isExiting() ? "" : undefined}
					/>
				)}
			</Presence.Root>
		));

		await vi.advanceTimersByTimeAsync(300);
		flush();

		expect(getByTestId("content")).toHaveAttribute("data-visible");
		expect(getByTestId("content")).not.toHaveAttribute("data-exiting");

		setPresent(false);
		flush();
		await vi.advanceTimersByTimeAsync(50);
		flush();

		expect(getByTestId("content")).not.toHaveAttribute("data-visible");
		expect(getByTestId("content")).toHaveAttribute("data-exiting");

		await vi.advanceTimersByTimeAsync(200);
		flush();

		expect(queryByTestId("content")).toBeNull();
	});

	it("remounts when 'present' becomes true again", async () => {
		vi.useFakeTimers();
		const [present, setPresent] = createSignal(false);

		const { queryByTestId } = render(() => (
			<Presence.Root present={present()} transitionDuration={100}>
				<div data-testid="content" />
			</Presence.Root>
		));

		expect(queryByTestId("content")).toBeNull();

		setPresent(true);
		flush();

		expect(queryByTestId("content")).toBeInTheDocument();
	});

	it("reports 'isEntering' while transitioning in", async () => {
		vi.useFakeTimers();
		const [present, setPresent] = createSignal(false);

		const { getByTestId } = render(() => (
			<Presence.Root present={present()} transitionDuration={200}>
				{(state) => (
					<div
						data-testid="content"
						data-visible={state.isVisible() ? "" : undefined}
						data-entering={state.isEntering() ? "" : undefined}
					/>
				)}
			</Presence.Root>
		));

		setPresent(true);
		flush();

		expect(getByTestId("content")).not.toHaveAttribute("data-visible");
		expect(getByTestId("content")).toHaveAttribute("data-entering");

		await vi.advanceTimersByTimeAsync(50);
		flush();

		expect(getByTestId("content")).toHaveAttribute("data-visible");
		expect(getByTestId("content")).toHaveAttribute("data-entering");

		await vi.advanceTimersByTimeAsync(200);
		flush();

		expect(getByTestId("content")).toHaveAttribute("data-visible");
		expect(getByTestId("content")).not.toHaveAttribute("data-entering");
	});
});
