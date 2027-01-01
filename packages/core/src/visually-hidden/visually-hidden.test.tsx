import { render } from "@solidjs/testing-library";

import * as VisuallyHidden from ".";

describe("VisuallyHidden", () => {
	it("renders a span by default", () => {
		const { getByTestId } = render(() => (
			<VisuallyHidden.Root data-testid="hidden">Label</VisuallyHidden.Root>
		));

		const el = getByTestId("hidden");

		expect(el.tagName).toBe("SPAN");
		expect(el).toHaveTextContent("Label");
	});

	it("applies the visually hidden styles", () => {
		const { getByTestId } = render(() => (
			<VisuallyHidden.Root data-testid="hidden">Label</VisuallyHidden.Root>
		));

		const el = getByTestId("hidden");

		expect(el.style.position).toBe("absolute");
		expect(el.style.width).toBe("1px");
		expect(el.style.height).toBe("1px");
		expect(el.style.overflow).toBe("hidden");
		expect(el.style.whiteSpace).toBe("nowrap");
	});

	it("keeps the content in the accessibility tree", () => {
		const { getByRole } = render(() => (
			<button type="button">
				<span aria-hidden="true">x</span>
				<VisuallyHidden.Root>Close</VisuallyHidden.Root>
			</button>
		));

		expect(getByRole("button", { name: "Close" })).toBeInTheDocument();
	});

	it("merges a user style object", () => {
		const { getByTestId } = render(() => (
			<VisuallyHidden.Root data-testid="hidden" style={{ color: "red" }}>
				Label
			</VisuallyHidden.Root>
		));

		const el = getByTestId("hidden");

		expect(el.style.color).toBe("red");
		expect(el.style.position).toBe("absolute");
	});

	it("merges a user style string", () => {
		const { getByTestId } = render(() => (
			<VisuallyHidden.Root data-testid="hidden" style="color: red">
				Label
			</VisuallyHidden.Root>
		));

		const el = getByTestId("hidden");

		expect(el.style.color).toBe("red");
		expect(el.style.position).toBe("absolute");
	});

	it("can render as another element", () => {
		const { getByTestId } = render(() => (
			<VisuallyHidden.Root as="div" data-testid="hidden">
				Label
			</VisuallyHidden.Root>
		));

		expect(getByTestId("hidden").tagName).toBe("DIV");
	});

	it("forwards the ref", () => {
		let ref: HTMLElement | undefined;

		render(() => (
			<VisuallyHidden.Root ref={(el) => (ref = el)}>Label</VisuallyHidden.Root>
		));

		expect(ref).toBeInstanceOf(HTMLSpanElement);
	});
});
