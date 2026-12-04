import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { flush } from "solid-js";
import { vi } from "vitest";
import { I18nProvider } from "../i18n/index.tsx";
import * as Toolbar from "./index.tsx";

function press(el: Element, key: string) {
	fireEvent.keyDown(el, { key });
	flush();
}

function BasicToolbar(props: {
	orientation?: "horizontal" | "vertical";
	loop?: boolean;
	disabled?: boolean;
	onBold?: () => void;
	onItalic?: () => void;
}) {
	return (
		<>
			<button type="button" data-testid="before">
				before
			</button>
			<Toolbar.Root
				aria-label="Formatting"
				orientation={props.orientation}
				loop={props.loop}
				disabled={props.disabled}
			>
				<Toolbar.Button onClick={props.onBold}>Bold</Toolbar.Button>
				<Toolbar.Button onClick={props.onItalic} disabled>
					Italic
				</Toolbar.Button>
				<Toolbar.Separator data-testid="separator" />
				<Toolbar.Link href="#help">Help</Toolbar.Link>
			</Toolbar.Root>
			<button type="button" data-testid="after">
				after
			</button>
		</>
	);
}

describe("Toolbar", () => {
	let user: ReturnType<typeof userEvent.setup>;

	beforeEach(() => {
		user = userEvent.setup({ delay: null });
	});

	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	it("renders role=toolbar with aria-orientation", () => {
		const { getByRole } = render(() => <BasicToolbar />);

		const toolbar = getByRole("toolbar");
		expect(toolbar).toHaveAttribute("aria-orientation", "horizontal");
		expect(toolbar).toHaveAttribute("data-orientation", "horizontal");
		expect(toolbar).toHaveAttribute("aria-label", "Formatting");
	});

	it("renders vertical aria-orientation", () => {
		const { getByRole } = render(() => <BasicToolbar orientation="vertical" />);

		expect(getByRole("toolbar")).toHaveAttribute(
			"aria-orientation",
			"vertical",
		);
	});

	it("is a single tab stop", async () => {
		const { getByTestId, getByText } = render(() => <BasicToolbar />);

		getByTestId("before").focus();

		await user.tab();
		flush();
		expect(document.activeElement).toBe(getByText("Bold"));

		await user.tab();
		flush();
		expect(document.activeElement).toBe(getByTestId("after"));

		await user.tab({ shift: true });
		flush();
		expect(document.activeElement).toBe(getByText("Bold"));
	});

	it("remembers the last focused item as the tab stop", async () => {
		const { getByTestId, getByText } = render(() => <BasicToolbar />);

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "ArrowRight");
		expect(document.activeElement).toBe(getByText("Italic"));

		await user.tab();
		flush();
		expect(document.activeElement).toBe(getByTestId("after"));

		await user.tab({ shift: true });
		flush();
		expect(document.activeElement).toBe(getByText("Italic"));
		expect(getByText("Italic")).toHaveAttribute("tabindex", "0");
		expect(getByText("Bold")).toHaveAttribute("tabindex", "-1");
	});

	it("moves focus with ArrowLeft/ArrowRight and skips separators", async () => {
		const { getByTestId, getByText } = render(() => <BasicToolbar />);

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "ArrowRight");
		expect(document.activeElement).toBe(getByText("Italic"));

		press(getByText("Italic"), "ArrowRight");
		expect(document.activeElement).toBe(getByText("Help"));

		press(getByText("Help"), "ArrowLeft");
		expect(document.activeElement).toBe(getByText("Italic"));

		// Up/Down do nothing in a horizontal toolbar.
		press(getByText("Italic"), "ArrowDown");
		expect(document.activeElement).toBe(getByText("Italic"));
	});

	it("supports Home and End", async () => {
		const { getByTestId, getByText } = render(() => <BasicToolbar />);

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "End");
		expect(document.activeElement).toBe(getByText("Help"));

		press(getByText("Help"), "Home");
		expect(document.activeElement).toBe(getByText("Bold"));
	});

	it("wraps around by default", async () => {
		const { getByTestId, getByText } = render(() => <BasicToolbar />);

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "ArrowLeft");
		expect(document.activeElement).toBe(getByText("Help"));

		press(getByText("Help"), "ArrowRight");
		expect(document.activeElement).toBe(getByText("Bold"));
	});

	it("does not wrap when loop is false", async () => {
		const { getByTestId, getByText } = render(() => (
			<BasicToolbar loop={false} />
		));

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "ArrowLeft");
		expect(document.activeElement).toBe(getByText("Bold"));

		press(getByText("Bold"), "End");
		press(getByText("Help"), "ArrowRight");
		expect(document.activeElement).toBe(getByText("Help"));
	});

	it("uses ArrowUp/ArrowDown in a vertical toolbar", async () => {
		const { getByTestId, getByText } = render(() => (
			<BasicToolbar orientation="vertical" />
		));

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "ArrowDown");
		expect(document.activeElement).toBe(getByText("Italic"));

		press(getByText("Italic"), "ArrowUp");
		expect(document.activeElement).toBe(getByText("Bold"));

		// Left/Right do nothing in a vertical toolbar.
		press(getByText("Bold"), "ArrowRight");
		expect(document.activeElement).toBe(getByText("Bold"));
	});

	it("flips horizontal arrow keys in RTL", async () => {
		const { getByTestId, getByText } = render(() => (
			<I18nProvider locale="ar-AE">
				<BasicToolbar />
			</I18nProvider>
		));

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "ArrowLeft");
		expect(document.activeElement).toBe(getByText("Italic"));

		press(getByText("Italic"), "ArrowRight");
		expect(document.activeElement).toBe(getByText("Bold"));
	});

	it("keeps disabled buttons focusable but does not fire click", async () => {
		const onItalic = vi.fn();
		const { getByTestId, getByText } = render(() => (
			<BasicToolbar onItalic={onItalic} />
		));

		const italic = getByText("Italic");

		expect(italic).not.toHaveAttribute("disabled");
		expect(italic).toHaveAttribute("aria-disabled", "true");
		expect(italic).toHaveAttribute("data-disabled");

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "ArrowRight");
		expect(document.activeElement).toBe(italic);

		await user.click(italic);
		flush();
		await user.keyboard("{Enter}");
		flush();

		expect(onItalic).not.toHaveBeenCalled();
	});

	it("fires click on enabled buttons", async () => {
		const onBold = vi.fn();
		const { getByText } = render(() => <BasicToolbar onBold={onBold} />);

		await user.click(getByText("Bold"));
		flush();

		expect(onBold).toHaveBeenCalledTimes(1);
		expect(getByText("Bold")).toHaveAttribute("tabindex", "0");
	});

	it("keeps focus on a non-first item focused by pointer before any keyboard focus", async () => {
		const { getByText } = render(() => <BasicToolbar />);

		await user.click(getByText("Help"));
		flush();

		expect(document.activeElement).toBe(getByText("Help"));
		expect(getByText("Help")).toHaveAttribute("tabindex", "0");
		expect(getByText("Bold")).toHaveAttribute("tabindex", "-1");

		press(getByText("Help"), "ArrowLeft");

		expect(document.activeElement).toBe(getByText("Italic"));
	});

	it("keeps focus on a non-first item focused programmatically", () => {
		const { getByText } = render(() => <BasicToolbar />);

		getByText("Italic").focus();
		flush();

		expect(document.activeElement).toBe(getByText("Italic"));
		expect(getByText("Italic")).toHaveAttribute("tabindex", "0");
	});

	it("disables every item when the root is disabled", async () => {
		const onBold = vi.fn();
		const { getByRole, getByText } = render(() => (
			<BasicToolbar disabled onBold={onBold} />
		));

		expect(getByRole("toolbar")).toHaveAttribute("aria-disabled", "true");
		expect(getByText("Bold")).toHaveAttribute("aria-disabled", "true");
		expect(getByText("Help")).toHaveAttribute("aria-disabled", "true");
		expect(getByText("Help")).not.toHaveAttribute("href");

		await user.click(getByText("Bold"));
		flush();

		expect(onBold).not.toHaveBeenCalled();
	});

	it("renders the separator perpendicular to the toolbar", () => {
		const { getByTestId, unmount } = render(() => <BasicToolbar />);

		expect(getByTestId("separator")).toHaveAttribute(
			"data-orientation",
			"vertical",
		);
		expect(getByTestId("separator")).toHaveAttribute(
			"aria-orientation",
			"vertical",
		);

		unmount();

		const vertical = render(() => <BasicToolbar orientation="vertical" />);

		expect(vertical.getByTestId("separator")).toHaveAttribute(
			"data-orientation",
			"horizontal",
		);
		expect(vertical.getByTestId("separator")).not.toHaveAttribute(
			"aria-orientation",
		);
	});

	it("renders links with href", () => {
		const { getByText } = render(() => <BasicToolbar />);

		expect(getByText("Help")).toHaveAttribute("href", "#help");
		expect(getByText("Help")).toHaveAttribute("tabindex", "-1");
	});

	it("does not swallow Escape", async () => {
		const onKeyDown = vi.fn();
		const { getByTestId, getByText } = render(() => (
			// biome-ignore lint/a11y/noStaticElementInteractions: test listener
			<div onKeyDown={(e) => onKeyDown(e.defaultPrevented)}>
				<BasicToolbar />
			</div>
		));

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "Escape");

		expect(onKeyDown).toHaveBeenCalledWith(false);
	});
});
