import { installAnimationsMock } from "@kobalte/tests";
import { render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as DropdownMenu from "../dropdown-menu/index.tsx";
import * as Popover from "../popover/index.tsx";

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

describe("Popper auto update", () => {
	const animations = installAnimationsMock();

	// floating-ui observes the anchor and the positioner while it auto updates.
	const observed = new Map<object, Set<Element>>();
	const isObserved = (el: Element) =>
		[...observed.values()].some((elements) => elements.has(el));

	beforeEach(() => {
		vi.stubGlobal(
			"ResizeObserver",
			class {
				constructor() {
					observed.set(this, new Set());
				}
				observe(el: Element) {
					observed.get(this)?.add(el);
				}
				unobserve(el: Element) {
					observed.get(this)?.delete(el);
				}
				disconnect() {
					observed.get(this)?.clear();
				}
			},
		);
	});

	afterEach(() => {
		observed.clear();
		vi.unstubAllGlobals();
	});

	const positionerOf = (testId: string) =>
		screen
			.getByTestId(testId)
			.closest<HTMLElement>("[data-popper-positioner]")!;

	const renderPopover = () => {
		const [open, setOpen] = createSignal(true);
		render(() => (
			<Popover.Root open={open()}>
				<Popover.Trigger data-testid="trigger">trigger</Popover.Trigger>
				<Popover.Portal>
					<Popover.Content data-testid="content">content</Popover.Content>
				</Popover.Portal>
			</Popover.Root>
		));
		return setOpen;
	};

	it("stops when the content closes and starts again when it reopens", async () => {
		const setOpen = renderPopover();
		await wait();
		const trigger = screen.getByTestId("trigger");

		for (let i = 0; i < 2; i++) {
			const positioner = positionerOf("content");
			expect(isObserved(positioner)).toBe(true);

			setOpen(false);
			await wait();
			expect(isObserved(positioner)).toBe(false);
			expect(isObserved(trigger)).toBe(false);

			setOpen(true);
			await wait();
		}

		expect(isObserved(positionerOf("content"))).toBe(true);
	});

	it("keeps running until the exit animation finishes", async () => {
		const setOpen = renderPopover();
		await wait();
		const positioner = positionerOf("content");
		const finish = animations.animate(screen.getByTestId("content"));

		setOpen(false);
		await wait();
		expect(isObserved(positioner)).toBe(true);

		finish();
		await wait();
		expect(isObserved(positioner)).toBe(false);
	});

	it("follows the new positioner when the content is replaced", async () => {
		const [key, setKey] = createSignal("a");
		const content = (id: string) => (
			<Popover.Content data-testid={id}>{id}</Popover.Content>
		);
		render(() => (
			<Popover.Root open>
				<Popover.Trigger>trigger</Popover.Trigger>
				<Popover.Portal>
					{key() === "a" ? content("a") : content("b")}
				</Popover.Portal>
			</Popover.Root>
		));
		await wait();
		const previous = positionerOf("a");

		setKey("b");
		flush();
		await wait();
		expect(isObserved(previous)).toBe(false);
		expect(isObserved(positionerOf("b"))).toBe(true);
	});

	it("stops for a closed submenu while its parent stays open", async () => {
		const [open, setOpen] = createSignal(true);
		render(() => (
			<DropdownMenu.Root open>
				<DropdownMenu.Trigger>trigger</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content data-testid="menu">
						<DropdownMenu.Sub open={open()}>
							<DropdownMenu.SubTrigger>sub</DropdownMenu.SubTrigger>
							<DropdownMenu.Portal>
								<DropdownMenu.SubContent data-testid="submenu">
									<DropdownMenu.Item>item</DropdownMenu.Item>
								</DropdownMenu.SubContent>
							</DropdownMenu.Portal>
						</DropdownMenu.Sub>
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		));
		await wait();
		const submenu = positionerOf("submenu");
		expect(isObserved(submenu)).toBe(true);

		setOpen(false);
		await wait();
		expect(isObserved(submenu)).toBe(false);
		expect(isObserved(positionerOf("menu"))).toBe(true);
	});
});
