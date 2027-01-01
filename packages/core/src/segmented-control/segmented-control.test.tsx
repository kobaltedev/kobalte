import { render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import userEvent from "@testing-library/user-event";
import { flush } from "solid-js";
import { vi } from "vitest";

import * as SegmentedControl from ".";

describe("SegmentedControl", () => {
	let originalResizeObserver: PropertyDescriptor | undefined;

	beforeAll(() => {
		originalResizeObserver = Object.getOwnPropertyDescriptor(
			globalThis,
			"ResizeObserver",
		);
		Object.defineProperty(globalThis, "ResizeObserver", {
			configurable: true,
			writable: true,
			value: class ResizeObserver {
				observe() {}
				unobserve() {}
				disconnect() {}
			},
		});
	});

	afterAll(() => {
		if (originalResizeObserver) {
			Object.defineProperty(
				globalThis,
				"ResizeObserver",
				originalResizeObserver,
			);
		} else {
			delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
		}
	});

	it("supports manual keyboard activation", async () => {
		const user = userEvent.setup({ delay: null });
		// The handler is typed for the `div` that is rendered by default.
		const onKeyDown = vi.fn<JSX.EventHandler<HTMLDivElement, KeyboardEvent>>();
		const { getAllByRole } = render(() => (
			<SegmentedControl.Root
				activationMode="manual"
				defaultValue="a"
				onKeyDown={onKeyDown}
			>
				<SegmentedControl.Item value="a">
					<SegmentedControl.ItemInput />
				</SegmentedControl.Item>
				<SegmentedControl.Item value="b">
					<SegmentedControl.ItemInput />
				</SegmentedControl.Item>
			</SegmentedControl.Root>
		));
		const [first, second] = getAllByRole("radio");
		first.focus();

		await user.keyboard("{ArrowRight}");
		expect(onKeyDown).toHaveBeenCalledOnce();
		expect(second).toHaveFocus();
		expect(first).toBeChecked();
		await user.keyboard(" ");
		flush();
		expect(second).toBeChecked();
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<SegmentedControl.Root
					defaultValue="a"
					validationState="invalid"
					{...extra}
				>
					<SegmentedControl.Label {...extra}>Label</SegmentedControl.Label>
					<SegmentedControl.Indicator {...extra} />
					<SegmentedControl.Item value="a" {...extra}>
						<SegmentedControl.ItemInput {...extra} />
						<SegmentedControl.ItemControl {...extra}>
							<SegmentedControl.ItemIndicator {...extra} />
						</SegmentedControl.ItemControl>
						<SegmentedControl.ItemLabel {...extra}>
							A
						</SegmentedControl.ItemLabel>
						<SegmentedControl.ItemDescription {...extra}>
							Item description
						</SegmentedControl.ItemDescription>
					</SegmentedControl.Item>
					<SegmentedControl.Description {...extra}>
						Description
					</SegmentedControl.Description>
					<SegmentedControl.ErrorMessage {...extra}>
						Error
					</SegmentedControl.ErrorMessage>
				</SegmentedControl.Root>
			));

			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(11);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
