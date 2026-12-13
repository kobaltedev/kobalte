import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as Dialog from "../dialog/index.tsx";
import * as Toast from "../toast/index.tsx";
import { DismissableLayer } from "./dismissable-layer.tsx";

describe("DismissableLayer top-layer interactions", () => {
	// jsdom does not implement pointer capture (used by Toast.Root on pointerup).
	const proto = HTMLElement.prototype as unknown as {
		hasPointerCapture?: (pointerId: number) => boolean;
		releasePointerCapture?: (pointerId: number) => void;
	};
	const originalHasPointerCapture = proto.hasPointerCapture;
	const originalReleasePointerCapture = proto.releasePointerCapture;

	beforeEach(() => {
		vi.useFakeTimers();
		proto.hasPointerCapture = () => false;
		proto.releasePointerCapture = () => {};
	});

	afterEach(() => {
		cleanup();
		Toast.toaster.clear();
		flush();
		vi.clearAllTimers();
		vi.useRealTimers();
		if (originalHasPointerCapture) {
			proto.hasPointerCapture = originalHasPointerCapture;
		} else {
			delete proto.hasPointerCapture;
		}
		if (originalReleasePointerCapture) {
			proto.releasePointerCapture = originalReleasePointerCapture;
		} else {
			delete proto.releasePointerCapture;
		}
	});

	function registerOutsideListeners() {
		flush();
		vi.runOnlyPendingTimers();
		flush();
	}

	it("ignores outside pointer and focus interactions within a top layer", () => {
		const onPointerDownOutside = vi.fn();
		const onFocusOutside = vi.fn();
		const onInteractOutside = vi.fn();
		const onDismiss = vi.fn();
		const { getByRole } = render(() => (
			<>
				<DismissableLayer
					onPointerDownOutside={onPointerDownOutside}
					onFocusOutside={onFocusOutside}
					onInteractOutside={onInteractOutside}
					onDismiss={onDismiss}
				/>
				<div data-kb-top-layer="">
					<button type="button">Top layer action</button>
				</div>
				<button type="button">Outside action</button>
			</>
		));
		registerOutsideListeners();

		const topLayerAction = getByRole("button", { name: "Top layer action" });
		fireEvent.pointerDown(topLayerAction, { pointerType: "mouse" });
		topLayerAction.focus();

		expect(topLayerAction).toHaveFocus();
		expect(onPointerDownOutside).not.toHaveBeenCalled();
		expect(onFocusOutside).not.toHaveBeenCalled();
		expect(onInteractOutside).not.toHaveBeenCalled();
		expect(onDismiss).not.toHaveBeenCalled();

		const outsideAction = getByRole("button", { name: "Outside action" });
		fireEvent.pointerDown(outsideAction, { pointerType: "mouse" });
		expect(onPointerDownOutside).toHaveBeenCalledTimes(1);
		expect(onInteractOutside).toHaveBeenCalledTimes(1);
		expect(onDismiss).toHaveBeenCalledTimes(1);

		outsideAction.focus();
		expect(onFocusOutside).toHaveBeenCalledTimes(1);
		expect(onInteractOutside).toHaveBeenCalledTimes(2);
		expect(onDismiss).toHaveBeenCalledTimes(2);
	});

	it("recognizes a top-layer host when the layer and pointer target share a shadow root", () => {
		const onDismiss = vi.fn();
		const { container } = render(() => <div data-kb-top-layer="" />);
		const host = container.firstElementChild!;
		const shadowContainer = document.createElement("div");
		host.attachShadow({ mode: "open" }).append(shadowContainer);

		const { getByRole } = render(
			() => (
				<>
					<DismissableLayer onDismiss={onDismiss} />
					<button type="button">Shadow action</button>
				</>
			),
			{ container: shadowContainer },
		);
		registerOutsideListeners();

		const action = getByRole("button", { name: "Shadow action" });
		fireEvent.pointerDown(action, { composed: true, pointerType: "mouse" });
		expect(onDismiss).not.toHaveBeenCalled();

		host.removeAttribute("data-kb-top-layer");
		fireEvent.pointerDown(action, { composed: true, pointerType: "mouse" });
		expect(onDismiss).toHaveBeenCalledTimes(1);
	});

	it.each(["click", "focus"] as const)(
		"respects Toast.Region topLayer on %s outside a dialog",
		async (interaction) => {
			const onOpenChange = vi.fn();
			const onPointerDownOutside = vi.fn();
			const onFocusOutside = vi.fn();
			const onInteractOutside = vi.fn();
			const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
			const { getByRole } = render(() => (
				<>
					<Dialog.Root defaultOpen modal={false} onOpenChange={onOpenChange}>
						<Dialog.Content
							onPointerDownOutside={onPointerDownOutside}
							onFocusOutside={onFocusOutside}
							onInteractOutside={onInteractOutside}
						>
							<Dialog.Title>Dialog</Dialog.Title>
						</Dialog.Content>
					</Dialog.Root>
					<Toast.Region regionId="top-layer">
						<Toast.List />
					</Toast.Region>
					<Toast.Region regionId="ordinary" topLayer={false}>
						<Toast.List />
					</Toast.Region>
				</>
			));
			for (const [region, label] of [
				["top-layer", "Top layer action"],
				["ordinary", "Ordinary toast action"],
			]) {
				Toast.toaster.show(
					(props) => (
						<Toast.Root toastId={props.toastId} persistent>
							<button type="button">{label}</button>
						</Toast.Root>
					),
					{ region },
				);
			}
			registerOutsideListeners();

			const interact = async (target: HTMLElement) => {
				if (interaction === "click") {
					await user.click(target);
				} else {
					target.focus();
				}
			};
			const topLayerAction = getByRole("button", { name: "Top layer action" });
			await interact(topLayerAction);

			expect(topLayerAction).toHaveFocus();
			expect(getByRole("dialog")).toHaveAttribute("data-expanded");
			expect(onPointerDownOutside).not.toHaveBeenCalled();
			expect(onFocusOutside).not.toHaveBeenCalled();
			expect(onInteractOutside).not.toHaveBeenCalled();
			expect(onOpenChange).not.toHaveBeenCalled();

			await interact(getByRole("button", { name: "Ordinary toast action" }));
			const onOutside =
				interaction === "click" ? onPointerDownOutside : onFocusOutside;
			expect(onOutside).toHaveBeenCalledTimes(1);
			expect(onInteractOutside).toHaveBeenCalled();
			expect(onOpenChange).toHaveBeenCalledWith(false);
		},
	);
});
