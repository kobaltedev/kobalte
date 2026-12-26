import { cleanup, render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";

import * as Combobox from "./combobox/index.tsx";
import * as Dialog from "./dialog/index.tsx";
import * as DropdownMenu from "./dropdown-menu/index.tsx";
import * as Popover from "./popover/index.tsx";
import * as Select from "./select/index.tsx";

const OVERLAYS: [name: string, component: () => JSX.Element][] = [
	[
		"Dialog",
		() => (
			<Dialog.Root defaultOpen>
				<Dialog.Portal>
					<Dialog.Content data-testid="content" />
				</Dialog.Portal>
			</Dialog.Root>
		),
	],
	[
		"Popover",
		() => (
			<Popover.Root defaultOpen preventScroll>
				<Popover.Trigger>Open</Popover.Trigger>
				<Popover.Portal>
					<Popover.Content data-testid="content" />
				</Popover.Portal>
			</Popover.Root>
		),
	],
	[
		"DropdownMenu",
		() => (
			<DropdownMenu.Root defaultOpen>
				<DropdownMenu.Trigger>Open</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content data-testid="content" />
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		),
	],
	[
		"Select",
		() => (
			<Select.Root
				defaultOpen
				preventScroll
				options={["One", "Two"]}
				itemComponent={(props) => (
					<Select.Item item={props.item}>{props.item.rawValue}</Select.Item>
				)}
			>
				<Select.Trigger>Open</Select.Trigger>
				<Select.Portal>
					<Select.Content data-testid="content">
						<Select.Listbox />
					</Select.Content>
				</Select.Portal>
			</Select.Root>
		),
	],
	[
		"Combobox",
		() => (
			<Combobox.Root
				defaultOpen
				preventScroll
				options={["One", "Two"]}
				itemComponent={(props) => (
					<Combobox.Item item={props.item}>{props.item.rawValue}</Combobox.Item>
				)}
			>
				<Combobox.Control>
					<Combobox.Input />
				</Combobox.Control>
				<Combobox.Portal>
					<Combobox.Content data-testid="content">
						<Combobox.Listbox />
					</Combobox.Content>
				</Combobox.Portal>
			</Combobox.Root>
		),
	],
];

function isWheelBlocked(element: Element, ctrlKey: boolean) {
	const event = new WheelEvent("wheel", {
		deltaY: -100,
		ctrlKey,
		bubbles: true,
		cancelable: true,
	});
	element.dispatchEvent(event);
	return event.defaultPrevented;
}

function isTouchMoveBlocked(element: Element, fingers: number) {
	const touches = Array.from({ length: fingers }, (_, i) => ({
		identifier: i,
		target: element,
		clientX: 10 + i * 50,
		clientY: 10,
	}));

	const dispatch = (type: string, moveBy: number) => {
		const moved = touches.map((touch) => ({
			...touch,
			clientY: touch.clientY + moveBy,
		}));
		const event = new Event(type, { bubbles: true, cancelable: true });
		Object.assign(event, { touches: moved, changedTouches: moved });
		element.dispatchEvent(event);
		return event.defaultPrevented;
	};

	dispatch("touchstart", 0);
	return dispatch("touchmove", 30);
}

describe("zoom while an overlay locks scroll (#623)", () => {
	it.each(OVERLAYS)(
		"%s allows Ctrl+wheel and two-finger pinch zoom while blocking scroll",
		async (_, component) => {
			render(component);
			try {
				flush();
				await Promise.resolve();
				flush();

				const content = document.querySelector("[data-testid=content]")!;
				expect(content).toBeTruthy();

				for (const element of [content, document.body]) {
					expect(isWheelBlocked(element, false)).toBe(true);
					expect(isWheelBlocked(element, true)).toBe(false);
					expect(isTouchMoveBlocked(element, 1)).toBe(true);
					expect(isTouchMoveBlocked(element, 2)).toBe(false);
				}
			} finally {
				cleanup();
			}
		},
	);
});
