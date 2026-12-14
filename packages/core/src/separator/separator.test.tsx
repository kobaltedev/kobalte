import { captureReactivityDiagnostics } from "@kobalte/tests";
import { render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";

import * as Separator from ".";

describe("Separator", () => {
	it("should render an 'hr' by default", () => {
		const { getByRole } = render(() => <Separator.Root />);

		const separator = getByRole("separator");

		expect(separator).toBeInstanceOf(HTMLHRElement);
	});

	it("should not have implicit 'aria-orientation' by default", () => {
		const { getByRole } = render(() => <Separator.Root />);

		const separator = getByRole("separator");

		expect(separator).not.toHaveAttribute("aria-orientation");
	});

	it("should not have implicit 'role=separator' by default", () => {
		const { getByRole } = render(() => <Separator.Root />);

		const separator = getByRole("separator");

		expect(separator).not.toHaveAttribute("role", "separator");
	});

	it("should not have implicit 'aria-orientation' when 'orientation=horizontal'", () => {
		const { getByRole } = render(() => (
			<Separator.Root orientation="horizontal" />
		));

		const separator = getByRole("separator");

		expect(separator).not.toHaveAttribute("aria-orientation");
	});

	it("should have 'aria-orientation' set to vertical when 'orientation=vertical'", () => {
		const { getByRole } = render(() => (
			<Separator.Root orientation="vertical" />
		));

		const separator = getByRole("separator");

		expect(separator).toHaveAttribute("aria-orientation", "vertical");
	});

	it("should have 'role=separator' when rendered element is not 'hr'", () => {
		const { getByRole } = render(() => <Separator.Root as="span" />);

		const separator = getByRole("separator");

		expect(separator).toBeInstanceOf(HTMLSpanElement);
		expect(separator).toHaveAttribute("role", "separator");
	});

	it("should have 'data-orientation=horizontal' when 'orientation=horizontal'", () => {
		const { getByRole } = render(() => (
			<Separator.Root orientation="horizontal" />
		));

		const separator = getByRole("separator");

		expect(separator).toHaveAttribute("data-orientation", "horizontal");
	});

	it("should have 'data-orientation=vertical' when 'orientation=vertical'", () => {
		const { getByRole } = render(() => (
			<Separator.Root orientation="vertical" />
		));

		const separator = getByRole("separator");

		expect(separator).toHaveAttribute("data-orientation", "vertical");
	});
});

describe("Separator tag name reactivity", () => {
	// The remaining EFFECT_WRITES_OWN_SOURCE comes from deriving the role from
	// the element ref; only the tag name relay is checked here.
	const tagNameRelays = (messages: string[]) =>
		messages.filter(
			(message) =>
				message.includes("createTagName") ||
				message.startsWith("[EFFECT_RELAY_TEAR]"),
		);

	it("resolves the tag name of a non-hr element without relaying it through an effect", () => {
		const diagnostics = captureReactivityDiagnostics();

		try {
			const { getByRole } = render(() => <Separator.Root as="div" />);
			flush();

			expect(getByRole("separator")).toBeInstanceOf(HTMLDivElement);
			expect(tagNameRelays(diagnostics.messages())).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});

	it("follows an `as` change without relaying the tag name through an effect", () => {
		const [as, setAs] = createSignal("div");

		const { container } = render(() => <Separator.Root as={as()} />);
		flush();

		expect(container.firstElementChild).toHaveAttribute("role", "separator");

		const diagnostics = captureReactivityDiagnostics();

		try {
			setAs("hr");
			flush();

			expect(tagNameRelays(diagnostics.messages())).toEqual([]);
		} finally {
			diagnostics.stop();
		}

		expect(container.firstElementChild).toBeInstanceOf(HTMLHRElement);
		expect(container.firstElementChild).not.toHaveAttribute("role");
	});
});
