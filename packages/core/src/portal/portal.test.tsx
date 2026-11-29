import { render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";

import * as Portal from ".";

describe("Portal", () => {
	it("mounts its children into the body by default", () => {
		const { container } = render(() => (
			<Portal.Root>
				<div data-testid="content" />
			</Portal.Root>
		));

		const content = screen.getByTestId("content");

		expect(container).not.toContainElement(content);
		expect(document.body).toContainElement(content);
	});

	it("mounts its children into a custom 'mount' element", () => {
		const target = document.createElement("div");
		document.body.appendChild(target);

		const { container } = render(() => (
			<Portal.Root mount={target}>
				<div data-testid="content" />
			</Portal.Root>
		));

		const content = screen.getByTestId("content");

		expect(target).toContainElement(content);
		expect(container).not.toContainElement(content);

		target.remove();
	});

	it("renders its children inline when disabled", () => {
		const { container } = render(() => (
			<div data-testid="parent">
				<Portal.Root disabled>
					<div data-testid="content" />
				</Portal.Root>
			</div>
		));

		const content = screen.getByTestId("content");

		expect(container).toContainElement(content);
		expect(content.parentElement).toBe(screen.getByTestId("parent"));
	});

	it("moves its children when 'disabled' changes", () => {
		const [disabled, setDisabled] = createSignal(true);

		const { container } = render(() => (
			<Portal.Root disabled={disabled()}>
				<div data-testid="content" />
			</Portal.Root>
		));

		expect(container).toContainElement(screen.getByTestId("content"));

		setDisabled(false);
		flush();

		expect(container).not.toContainElement(screen.getByTestId("content"));
		expect(document.body).toContainElement(screen.getByTestId("content"));
	});

	it("removes its children on unmount", () => {
		const { unmount } = render(() => (
			<Portal.Root>
				<div data-testid="content" />
			</Portal.Root>
		));

		expect(screen.queryByTestId("content")).toBeInTheDocument();

		unmount();

		expect(screen.queryByTestId("content")).toBeNull();
	});
});
