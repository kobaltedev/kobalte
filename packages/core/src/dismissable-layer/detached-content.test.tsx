import { createPointerEvent } from "@kobalte/tests";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";
import * as Combobox from "../combobox/index.tsx";
import * as Dialog from "../dialog/index.tsx";
import * as DropdownMenu from "../dropdown-menu/index.tsx";
import * as Popover from "../popover/index.tsx";
import * as Select from "../select/index.tsx";

/** An element that, like Solid's clones, belongs to a template's inert document. */
function createDetachedMount() {
	const template = document.createElement("template");
	template.innerHTML = "<div></div>";
	return template.content.firstElementChild as HTMLElement;
}

describe("content inserted after its effects ran (#958)", () => {
	let mount: HTMLElement;

	beforeEach(() => {
		mount = createDetachedMount();
		expect(mount.ownerDocument.body).toBeNull();
	});

	afterEach(() => mount.remove());

	const cases = {
		Dialog: (open: () => boolean) => (
			<Dialog.Root open={open()} modal>
				<Dialog.Portal mount={mount}>
					<Dialog.Content data-testid="content">content</Dialog.Content>
				</Dialog.Portal>
			</Dialog.Root>
		),
		Popover: (open: () => boolean) => (
			<Popover.Root open={open()} modal>
				<Popover.Portal mount={mount}>
					<Popover.Content data-testid="content">content</Popover.Content>
				</Popover.Portal>
			</Popover.Root>
		),
		DropdownMenu: (open: () => boolean) => (
			<DropdownMenu.Root open={open()} modal>
				<DropdownMenu.Trigger>trigger</DropdownMenu.Trigger>
				<DropdownMenu.Portal mount={mount}>
					<DropdownMenu.Content data-testid="content">
						<DropdownMenu.Item>item</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		),
		Select: (open: () => boolean) => (
			<Select.Root
				open={open()}
				modal
				options={["One"]}
				itemComponent={(props) => (
					<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
				)}
			>
				<Select.Trigger>trigger</Select.Trigger>
				<Select.Portal mount={mount}>
					<Select.Content data-testid="content">
						<Select.Listbox />
					</Select.Content>
				</Select.Portal>
			</Select.Root>
		),
		Combobox: (open: () => boolean) => (
			<Combobox.Root
				open={open()}
				modal
				options={["One"]}
				itemComponent={(props) => (
					<Combobox.Item item={props.item}>{props.item.rawValue}</Combobox.Item>
				)}
			>
				<Combobox.Control>
					<Combobox.Input />
				</Combobox.Control>
				<Combobox.Portal mount={mount}>
					<Combobox.Content data-testid="content">
						<Combobox.Listbox />
					</Combobox.Content>
				</Combobox.Portal>
			</Combobox.Root>
		),
	};

	it.each(Object.entries(cases))(
		"makes the rest of the page inert once a modal %s is inserted",
		async (_, renderOverlay) => {
			const [open, setOpen] = createSignal(true);

			render(() => (
				<>
					<button type="button" data-testid="outside">
						outside
					</button>
					{renderOverlay(open)}
				</>
			));
			flush();

			const outside = screen.getByTestId("outside");
			expect(document.body.style.pointerEvents).toBe("");

			document.body.append(mount);
			await Promise.resolve();
			flush();

			expect(screen.getByTestId("content")).toBeInTheDocument();
			expect(outside.closest("[aria-hidden=true]")).not.toBeNull();
			expect(document.body.style.pointerEvents).toBe("none");

			setOpen(false);
			flush();

			expect(outside.closest("[aria-hidden=true]")).toBeNull();
			expect(document.body.style.pointerEvents).toBe("");
		},
	);

	const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

	const renderDialog = () => {
		const onOpenChange = vi.fn();
		render(() => (
			<Dialog.Root open modal onOpenChange={onOpenChange}>
				<Dialog.Portal mount={mount}>
					<Dialog.Content>content</Dialog.Content>
				</Dialog.Portal>
			</Dialog.Root>
		));
		flush();
		return onOpenChange;
	};

	const expectDismissable = (onOpenChange: ReturnType<typeof vi.fn>) => {
		fireEvent(
			document.body,
			createPointerEvent("pointerdown", {
				pointerId: 1,
				pointerType: "mouse",
				button: 0,
			}),
		);
		expect(onOpenChange.mock.calls).toEqual([[false]]);

		fireEvent.keyDown(document.body, { key: "Escape" });
		expect(onOpenChange.mock.calls).toEqual([[false], [false]]);
	};

	it("can be dismissed when the content is inserted in a later task", async () => {
		const onOpenChange = renderDialog();

		await wait(20);
		document.body.append(mount);
		await wait(20);
		flush();

		expectDismissable(onOpenChange);
	});

	it("notices a later insertion inside a shadow root", async () => {
		// jsdom has no ResizeObserver. A browser reports an element once it's
		// laid out, also inside a shadow root.
		// Several observers can watch the same element.
		const observed: Array<[Element, () => void]> = [];
		vi.stubGlobal(
			"ResizeObserver",
			class {
				constructor(private callback: () => void) {}
				observe(element: Element) {
					observed.push([element, this.callback]);
				}
				unobserve() {}
				disconnect() {}
			},
		);
		// jsdom's own frames can stall when many test files share a worker, so the
		// test runs them itself.
		const frames: Array<() => void> = [];
		vi.stubGlobal("requestAnimationFrame", (callback: () => void) =>
			frames.push(callback),
		);
		const host = document.createElement("div");
		document.body.append(host);

		try {
			const onOpenChange = renderDialog();

			await wait(20);
			host.attachShadow({ mode: "open" }).append(mount);
			for (const [element, callback] of observed) {
				if (element.isConnected) callback();
			}
			for (const frame of frames.splice(0)) frame();
			flush();

			expect(document.body.style.pointerEvents).toBe("none");

			// The outside interaction listeners are attached on a timer.
			await wait(20);
			expectDismissable(onOpenChange);
		} finally {
			host.remove();
			vi.unstubAllGlobals();
		}
	});

	it("does nothing when the content is removed before it is inserted", async () => {
		const [open, setOpen] = createSignal(true);
		render(() => cases.Dialog(open));
		flush();

		setOpen(false);
		flush();
		document.body.append(mount);
		await Promise.resolve();
		flush();

		expect(document.body.style.pointerEvents).toBe("");
	});
});
