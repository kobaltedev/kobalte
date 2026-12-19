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
		document.documentElement.removeAttribute("dir");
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

	it("flips horizontal arrow keys in RTL from locale", async () => {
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

	it("follows dir=rtl on an ancestor when the locale is LTR", async () => {
		const { getByTestId, getByText } = render(() => (
			<div dir="rtl">
				<BasicToolbar />
			</div>
		));

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "ArrowLeft");
		expect(document.activeElement).toBe(getByText("Italic"));

		press(getByText("Italic"), "ArrowRight");
		expect(document.activeElement).toBe(getByText("Bold"));
	});

	it("follows dir=rtl on the document when the locale is LTR", async () => {
		document.documentElement.setAttribute("dir", "rtl");

		const { getByTestId, getByText } = render(() => <BasicToolbar />);

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "ArrowLeft");
		expect(document.activeElement).toBe(getByText("Italic"));
	});

	it("lets dir=ltr win over an RTL locale", async () => {
		const { getByTestId, getByText } = render(() => (
			<I18nProvider locale="ar-AE">
				<div dir="ltr">
					<BasicToolbar />
				</div>
			</I18nProvider>
		));

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "ArrowRight");
		expect(document.activeElement).toBe(getByText("Italic"));
	});

	it("falls back to the locale direction for dir=auto", async () => {
		const { getByTestId, getByText } = render(() => (
			<div dir="auto">
				<BasicToolbar />
			</div>
		));

		getByTestId("before").focus();
		await user.tab();
		flush();

		press(getByText("Bold"), "ArrowRight");
		expect(document.activeElement).toBe(getByText("Italic"));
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

	it("disables every item when the root is disabled without setting aria-disabled on the toolbar", async () => {
		const onBold = vi.fn();
		const { getByRole, getByText } = render(() => (
			<BasicToolbar disabled onBold={onBold} />
		));

		const toolbar = getByRole("toolbar");
		expect(toolbar).not.toHaveAttribute("aria-disabled");
		expect(toolbar).toHaveAttribute("data-disabled", "");
		expect(getByText("Bold")).toHaveAttribute("aria-disabled", "true");
		expect(getByText("Bold")).toHaveAttribute("data-disabled", "");
		expect(getByText("Help")).toHaveAttribute("aria-disabled", "true");
		expect(getByText("Help")).toHaveAttribute("data-disabled", "");
		expect(getByText("Help")).not.toHaveAttribute("href");

		await user.click(getByText("Bold"));
		flush();

		expect(onBold).not.toHaveBeenCalled();
	});

	it("does not allow consumer props to clobber managed ARIA or data attributes", () => {
		const { getByRole, getByText, getByTestId } = render(() => (
			<Toolbar.Root
				aria-label="Formatting"
				disabled
				{...({
					role: "group",
					"aria-orientation": "vertical",
					"data-orientation": "vertical",
					"data-disabled": "custom",
				} as Record<string, unknown>)}
			>
				<Toolbar.Button
					disabled
					{...({
						"aria-disabled": "false",
						"data-disabled": "custom",
						"data-orientation": "vertical",
						tabindex: 5,
					} as Record<string, unknown>)}
				>
					Bold
				</Toolbar.Button>
				<Toolbar.Separator
					data-testid="separator"
					{...({
						orientation: "horizontal",
						"aria-orientation": "horizontal",
						"data-orientation": "horizontal",
					} as Record<string, unknown>)}
				/>
				<Toolbar.Link
					disabled
					href="#help"
					{...({
						"aria-disabled": "false",
						"data-disabled": "custom",
						"data-orientation": "vertical",
						tabindex: 5,
					} as Record<string, unknown>)}
				>
					Help
				</Toolbar.Link>
			</Toolbar.Root>
		));

		const toolbar = getByRole("toolbar");
		expect(toolbar).toHaveAttribute("aria-orientation", "horizontal");
		expect(toolbar).toHaveAttribute("data-orientation", "horizontal");
		expect(toolbar).toHaveAttribute("data-disabled", "");
		expect(toolbar).not.toHaveAttribute("aria-disabled");

		const bold = getByText("Bold");
		expect(bold).toHaveAttribute("aria-disabled", "true");
		expect(bold).toHaveAttribute("data-disabled", "");
		expect(bold).toHaveAttribute("data-orientation", "horizontal");
		expect(bold).not.toHaveAttribute("tabindex", "5");

		const separator = getByTestId("separator");
		expect(separator).toHaveAttribute("aria-orientation", "vertical");
		expect(separator).toHaveAttribute("data-orientation", "vertical");

		const help = getByText("Help");
		expect(help).toHaveAttribute("aria-disabled", "true");
		expect(help).toHaveAttribute("data-disabled", "");
		expect(help).toHaveAttribute("data-orientation", "horizontal");
		expect(help).not.toHaveAttribute("tabindex", "5");
		expect(help).not.toHaveAttribute("href");
	});

	it("supports polymorphic `as` on root and items", () => {
		const { getByRole, getByText } = render(() => (
			<Toolbar.Root as="section" aria-label="Formatting">
				<Toolbar.Button as="span">Bold</Toolbar.Button>
				<Toolbar.Link as="span" href="#help">
					Help
				</Toolbar.Link>
			</Toolbar.Root>
		));

		expect(getByRole("toolbar").tagName).toBe("SECTION");
		expect(getByText("Bold").tagName).toBe("SPAN");
		expect(getByText("Bold")).toHaveAttribute("role", "button");
		expect(getByText("Help").tagName).toBe("SPAN");
		expect(getByText("Help")).toHaveAttribute("role", "link");
	});

	it("does not log STRICT_READ_UNTRACKED for function prop spreads", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		const { container } = render(() => (
			<Toolbar.Root aria-label="Formatting" {...extra}>
				<Toolbar.Button {...extra}>Bold</Toolbar.Button>
				<Toolbar.Separator {...extra} />
				<Toolbar.Link href="#help" {...extra}>
					Help
				</Toolbar.Link>
			</Toolbar.Root>
		));
		flush();

		const strict = warn.mock.calls
			.map((c) => String(c[0]).split("\n")[0])
			.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

		expect(strict).toEqual([]);
		expect(container.querySelectorAll("[data-extra]")).toHaveLength(4);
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
