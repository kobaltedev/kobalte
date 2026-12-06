import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { vi } from "vitest";

import * as Slider from "./index.tsx";

// jsdom does not implement pointer capture.
function stubPointerCapture() {
	const captured = new Set<number>();
	const proto = HTMLElement.prototype as any;
	const original = {
		set: proto.setPointerCapture,
		has: proto.hasPointerCapture,
		release: proto.releasePointerCapture,
	};
	beforeEach(() => {
		captured.clear();
		proto.setPointerCapture = (id: number) => captured.add(id);
		proto.hasPointerCapture = (id: number) => captured.has(id);
		proto.releasePointerCapture = (id: number) => captured.delete(id);
	});
	afterEach(() => {
		proto.setPointerCapture = original.set;
		proto.hasPointerCapture = original.has;
		proto.releasePointerCapture = original.release;
	});
}

function TestSlider(props: Slider.SliderRootProps) {
	return (
		<Slider.Root {...props}>
			<Slider.Track data-testid="track">
				<Slider.Thumb data-testid="thumb">
					<Slider.Input />
				</Slider.Thumb>
			</Slider.Track>
		</Slider.Root>
	);
}

/** Drags the thumb horizontally by `steps` moves of `dx` pixels each. */
function drag(thumb: HTMLElement, steps: number, dx: number) {
	fireEvent.pointerDown(thumb, { pointerId: 1, clientX: 0, clientY: 0 });
	flush();
	for (let i = 1; i <= steps; i++) {
		fireEvent.pointerMove(thumb, { pointerId: 1, clientX: i * dx, clientY: 0 });
		flush();
	}
	fireEvent.pointerUp(thumb, {
		pointerId: 1,
		clientX: steps * dx,
		clientY: 0,
	});
	flush();
}

function mockTrackSize(track: HTMLElement) {
	vi.spyOn(track, "getBoundingClientRect").mockReturnValue({
		width: 100,
		height: 10,
		top: 0,
		left: 0,
		right: 100,
		bottom: 10,
	} as DOMRect);
}

describe("Slider dragging", () => {
	stubPointerCapture();

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("moves an uncontrolled thumb and calls onChange once per move", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider defaultValue={[20]} onChange={onChange} />
		));
		flush();
		mockTrackSize(getByTestId("track"));

		drag(getByTestId("thumb"), 2, 10);

		expect(onChange.mock.calls).toEqual([[[30]], [[40]]]);
		expect(getByTestId("thumb")).toHaveAttribute("aria-valuenow", "40");
	});

	it("moves a controlled thumb", () => {
		const [value, setValue] = createSignal([20]);
		const { getByTestId } = render(() => (
			<TestSlider value={value()} onChange={setValue} />
		));
		flush();
		mockTrackSize(getByTestId("track"));

		drag(getByTestId("thumb"), 2, 10);

		expect(value()).toEqual([40]);
		expect(getByTestId("thumb")).toHaveAttribute("aria-valuenow", "40");
	});

	it("calls onChangeEnd once with the final value when the drag ends", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider defaultValue={[20]} onChangeEnd={onChangeEnd} />
		));
		flush();
		mockTrackSize(getByTestId("track"));

		drag(getByTestId("thumb"), 2, 10);

		expect(onChangeEnd).toHaveBeenCalledTimes(1);
		expect(onChangeEnd).toHaveBeenCalledWith([40]);
	});
});
