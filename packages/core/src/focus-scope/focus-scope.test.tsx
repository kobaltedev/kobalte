import { fireEvent, render, waitFor } from "@solidjs/testing-library";
import { createSignal, flush, Show } from "solid-js";

import * as FocusScope from ".";

function Scope(props: FocusScope.FocusScopeRootProps) {
	return (
		<FocusScope.Root data-testid="scope" {...props}>
			<button type="button">first</button>
			<button type="button">middle</button>
			<button type="button">last</button>
		</FocusScope.Root>
	);
}

describe("FocusScope", () => {
	it("moves focus to the first focusable element on mount", async () => {
		const { getByText } = render(() => <Scope />);

		await waitFor(() => expect(getByText("first")).toHaveFocus());
	});

	it("focuses the container when it has no focusable children", async () => {
		const { getByTestId } = render(() => (
			<FocusScope.Root data-testid="scope">nothing to focus</FocusScope.Root>
		));

		await waitFor(() => expect(getByTestId("scope")).toHaveFocus());
		expect(getByTestId("scope")).toHaveAttribute("tabindex", "-1");
	});

	it("wraps Tab from the last element to the first", async () => {
		const { getByText } = render(() => <Scope />);

		await waitFor(() => expect(getByText("first")).toHaveFocus());

		const last = getByText("last");
		last.focus();
		fireEvent.keyDown(last, { key: "Tab" });

		expect(getByText("first")).toHaveFocus();
	});

	it("wraps Shift+Tab from the first element to the last", async () => {
		const { getByText } = render(() => <Scope />);

		await waitFor(() => expect(getByText("first")).toHaveFocus());

		fireEvent.keyDown(getByText("first"), { key: "Tab", shiftKey: true });

		expect(getByText("last")).toHaveFocus();
	});

	it("restores focus to the previously focused element on unmount", async () => {
		const [show, setShow] = createSignal(false);

		const { getByText, queryByTestId } = render(() => (
			<>
				<button type="button">outside</button>
				<Show when={show()}>
					<Scope />
				</Show>
			</>
		));

		getByText("outside").focus();
		setShow(true);
		flush();

		await waitFor(() => expect(getByText("first")).toHaveFocus());

		setShow(false);
		flush();

		expect(queryByTestId("scope")).toBeNull();
		await waitFor(() => expect(getByText("outside")).toHaveFocus());
	});

	it("does not restore focus when 'restoreFocus' is false", async () => {
		const [show, setShow] = createSignal(false);
		const onUnmountAutoFocus = vi.fn();

		const { getByText } = render(() => (
			<>
				<button type="button">outside</button>
				<Show when={show()}>
					<Scope restoreFocus={false} onUnmountAutoFocus={onUnmountAutoFocus} />
				</Show>
			</>
		));

		getByText("outside").focus();
		setShow(true);
		flush();

		await waitFor(() => expect(getByText("first")).toHaveFocus());

		setShow(false);
		flush();

		await new Promise((r) => setTimeout(r, 50));

		expect(getByText("outside")).not.toHaveFocus();
		expect(onUnmountAutoFocus).not.toHaveBeenCalled();
	});

	it("calls 'onMountAutoFocus' and lets it prevent the focus move", async () => {
		const onMountAutoFocus = vi.fn((e: Event) => e.preventDefault());

		const { getByText } = render(() => (
			<Scope onMountAutoFocus={onMountAutoFocus} />
		));

		await waitFor(() => expect(onMountAutoFocus).toHaveBeenCalledTimes(1));
		expect(getByText("first")).not.toHaveFocus();
	});

	it("calls 'onUnmountAutoFocus' and lets it prevent the focus move", async () => {
		const [show, setShow] = createSignal(true);
		const onUnmountAutoFocus = vi.fn((e: Event) => e.preventDefault());

		const { getByText } = render(() => (
			<>
				<button type="button">outside</button>
				<Show when={show()}>
					<Scope onUnmountAutoFocus={onUnmountAutoFocus} />
				</Show>
			</>
		));

		await waitFor(() => expect(getByText("first")).toHaveFocus());

		setShow(false);
		flush();

		await waitFor(() => expect(onUnmountAutoFocus).toHaveBeenCalledTimes(1));
		expect(getByText("outside")).not.toHaveFocus();
	});

	it("does nothing when not trapped", async () => {
		const { getByText, getByTestId } = render(() => <Scope trapped={false} />);

		await new Promise((r) => setTimeout(r, 50));

		expect(getByText("first")).not.toHaveFocus();
		expect(getByTestId("scope")).not.toHaveAttribute("data-trapped");

		const last = getByText("last");
		last.focus();
		const event = fireEvent.keyDown(last, { key: "Tab" });

		// Not prevented, so the browser's default tab order applies.
		expect(event).toBe(true);
		expect(last).toHaveFocus();
	});

	it("traps once 'trapped' becomes true", async () => {
		const [trapped, setTrapped] = createSignal(false);

		const { getByText, getByTestId } = render(() => (
			<Scope trapped={trapped()} />
		));

		expect(getByTestId("scope")).not.toHaveAttribute("data-trapped");

		setTrapped(true);
		flush();

		expect(getByTestId("scope")).toHaveAttribute("data-trapped");
		await waitFor(() => expect(getByText("first")).toHaveFocus());
	});

	it("can render as another element", () => {
		const { getByTestId } = render(() => (
			<FocusScope.Root as="section" data-testid="scope" trapped={false} />
		));

		expect(getByTestId("scope").tagName).toBe("SECTION");
	});
});
