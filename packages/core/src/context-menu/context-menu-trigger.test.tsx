import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";

import * as ContextMenu from ".";

// https://github.com/kobaltedev/kobalte/issues/646
describe("ContextMenuTrigger onContextMenu", () => {
	it("calls a provided onContextMenu handler when the trigger is not disabled", () => {
		const onContextMenu = vi.fn();
		const onOpenChange = vi.fn();

		const { getByText } = render(() => (
			<ContextMenu.Root onOpenChange={onOpenChange}>
				<ContextMenu.Trigger onContextMenu={onContextMenu}>
					Target
				</ContextMenu.Trigger>
			</ContextMenu.Root>
		));

		fireEvent.contextMenu(getByText("Target"));

		expect(onContextMenu).toHaveBeenCalledTimes(1);
		// The default behavior (opening the menu) is still preserved.
		expect(onOpenChange).toHaveBeenCalledWith(true);
	});

	it("calls a provided onContextMenu handler when the trigger is disabled", () => {
		const onContextMenu = vi.fn();

		const { getByText } = render(() => (
			<ContextMenu.Root>
				<ContextMenu.Trigger disabled onContextMenu={onContextMenu}>
					Target
				</ContextMenu.Trigger>
			</ContextMenu.Root>
		));

		fireEvent.contextMenu(getByText("Target"));

		expect(onContextMenu).toHaveBeenCalledTimes(1);
	});

	it("does not open the menu when the consumer calls preventDefault", () => {
		const onOpenChange = vi.fn();

		const { getByText } = render(() => (
			<ContextMenu.Root onOpenChange={onOpenChange}>
				<ContextMenu.Trigger onContextMenu={(e) => e.preventDefault()}>
					Target
				</ContextMenu.Trigger>
			</ContextMenu.Root>
		));

		fireEvent.contextMenu(getByText("Target"));

		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("still focuses the menu on contextmenu when already open and focus is outside", async () => {
		const { getByText } = render(() => (
			<>
				<button type="button">Outside</button>
				<ContextMenu.Root modal={false}>
					<ContextMenu.Trigger>Target</ContextMenu.Trigger>
					<ContextMenu.Portal>
						<ContextMenu.Content onFocusOutside={(e) => e.preventDefault()}>
							<ContextMenu.Item>Item</ContextMenu.Item>
						</ContextMenu.Content>
					</ContextMenu.Portal>
				</ContextMenu.Root>
			</>
		));

		const target = getByText("Target");
		fireEvent.contextMenu(target);
		flush();
		await Promise.resolve();
		flush();

		const menu = screen.getByRole("menu");
		const outside = getByText("Outside");
		outside.focus();
		expect(document.activeElement).toBe(outside);

		fireEvent.contextMenu(target);
		flush();

		expect(menu.contains(document.activeElement)).toBe(true);
	});

	it("does not log STRICT_READ_UNTRACKED for function-spread props", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { getByText } = render(() => (
				<ContextMenu.Root {...extra}>
					<ContextMenu.Trigger {...extra}>Target</ContextMenu.Trigger>
					<ContextMenu.Portal {...extra}>
						<ContextMenu.Content {...extra}>
							<ContextMenu.Group {...extra}>
								<ContextMenu.GroupLabel {...extra}>
									Group
								</ContextMenu.GroupLabel>
								<ContextMenu.Item {...extra}>
									<ContextMenu.ItemLabel {...extra}>Item</ContextMenu.ItemLabel>
									<ContextMenu.ItemDescription {...extra}>
										Description
									</ContextMenu.ItemDescription>
								</ContextMenu.Item>
							</ContextMenu.Group>
							<ContextMenu.Separator {...extra} />
							<ContextMenu.CheckboxItem defaultChecked {...extra}>
								<ContextMenu.ItemIndicator {...extra} />
								Checkbox
							</ContextMenu.CheckboxItem>
							<ContextMenu.RadioGroup defaultValue="a" {...extra}>
								<ContextMenu.RadioItem value="a" {...extra}>
									<ContextMenu.ItemIndicator {...extra} />A
								</ContextMenu.RadioItem>
							</ContextMenu.RadioGroup>
							<ContextMenu.Sub defaultOpen {...extra}>
								<ContextMenu.SubTrigger {...extra}>More</ContextMenu.SubTrigger>
								<ContextMenu.Portal {...extra}>
									<ContextMenu.SubContent {...extra}>
										<ContextMenu.Item {...extra}>Sub item</ContextMenu.Item>
									</ContextMenu.SubContent>
								</ContextMenu.Portal>
							</ContextMenu.Sub>
						</ContextMenu.Content>
					</ContextMenu.Portal>
				</ContextMenu.Root>
			));

			fireEvent.contextMenu(getByText("Target"));
			flush();
			await Promise.resolve();
			flush();

			expect(document.body.querySelectorAll("[data-extra]")).toHaveLength(16);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});
