import { captureReactivityDiagnostics } from "@kobalte/tests";
import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, For, flush, Show } from "solid-js";
import { vi } from "vitest";

import { I18nProvider } from "../i18n/i18n-provider.tsx";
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

/** Drags horizontally by `steps` moves of `dx` pixels each. */
function drag(target: HTMLElement, steps: number, dx: number, start = 0) {
	fireEvent.pointerDown(target, { pointerId: 1, clientX: start, clientY: 0 });
	flush();
	for (let i = 1; i <= steps; i++) {
		fireEvent.pointerMove(target, {
			pointerId: 1,
			clientX: start + i * dx,
			clientY: 0,
		});
		flush();
	}
	fireEvent.pointerUp(target, {
		pointerId: 1,
		clientX: start + steps * dx,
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

	it.each(
		[
			{ initial: [80], min: 0, max: 60, expected: [60] },
			{ initial: [20], min: 40, max: 100, expected: [40] },
			{ initial: [20, 80], min: 30, max: 60, expected: [30, 60] },
		].flatMap((bounds) =>
			[false, true].map((controlled) => ({ ...bounds, controlled })),
		),
	)(
		"clamps $initial when the bounds become $min to $max during a drag (controlled: $controlled)",
		({ initial, min, max, expected, controlled }) => {
			const [bounds, setBounds] = createSignal({ min: 0, max: 100 });
			const onChange = vi.fn();
			const onChangeEnd = vi.fn();
			const { getAllByTestId } = render(() => (
				<Slider.Root
					value={controlled ? initial : undefined}
					defaultValue={initial}
					minValue={bounds().min}
					maxValue={bounds().max}
					onChange={onChange}
					onChangeEnd={onChangeEnd}
				>
					<Slider.Track>
						<For each={initial}>
							{() => <Slider.Thumb data-testid="thumb" />}
						</For>
					</Slider.Track>
				</Slider.Root>
			));
			flush();
			const thumbs = getAllByTestId("thumb");

			fireEvent.pointerDown(thumbs[0], { pointerId: 1, clientX: 0 });
			flush();
			setBounds({ min, max });
			flush();

			expect(
				thumbs.map((thumb) => Number(thumb.getAttribute("aria-valuenow"))),
			).toEqual(expected);

			fireEvent.pointerUp(thumbs[0], { pointerId: 1, clientX: 0 });
			flush();

			expect(onChange).not.toHaveBeenCalled();
			expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith(expected);
		},
	);

	it.each([
		{ value: -10, expected: "0" },
		{ value: 120, expected: "100" },
	])("shows an initial $value at the nearest bound", ({ value, expected }) => {
		const { getByTestId } = render(() => <TestSlider defaultValue={[value]} />);
		flush();

		expect(getByTestId("thumb")).toHaveAttribute("aria-valuenow", expected);
	});

	it("reports every thumb inside the current bounds when a drag goes on after they changed", () => {
		const [maxValue, setMaxValue] = createSignal(100);
		const onChange = vi.fn();
		const { getAllByTestId, getByTestId } = render(() => (
			<Slider.Root
				defaultValue={[20, 80]}
				maxValue={maxValue()}
				onChange={onChange}
			>
				<Slider.Track data-testid="track">
					<Slider.Thumb data-testid="thumb" />
					<Slider.Thumb data-testid="thumb" />
				</Slider.Track>
			</Slider.Root>
		));
		flush();
		mockTrackSize(getByTestId("track"));
		const [thumb] = getAllByTestId("thumb");

		fireEvent.pointerDown(thumb, { pointerId: 1, clientX: 0 });
		flush();
		setMaxValue(50);
		flush();
		fireEvent.pointerMove(thumb, { pointerId: 1, clientX: 20 });
		flush();

		// 20 of 50 is 40% of the track, and the move adds 20%.
		expect(onChange.mock.calls).toEqual([[[30, 50]]]);
	});

	it.each(["thumb", "track"])(
		"calls onChangeEnd when the browser cancels a drag of the %s",
		(part) => {
			const onChangeEnd = vi.fn();
			const { getByTestId } = render(() => (
				<TestSlider defaultValue={[20]} onChangeEnd={onChangeEnd} />
			));
			flush();
			mockTrackSize(getByTestId("track"));
			const target = getByTestId(part);

			fireEvent.pointerDown(target, { pointerId: 1, clientX: 20, clientY: 0 });
			flush();
			fireEvent.pointerMove(target, { pointerId: 1, clientX: 40, clientY: 0 });
			flush();
			expect(onChangeEnd).not.toHaveBeenCalled();

			fireEvent.pointerCancel(target, { pointerId: 1 });
			flush();

			expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([40]);
		},
	);

	it("finishes the drag when the thumb loses focus before the pointer is released", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider defaultValue={[20]} onChangeEnd={onChangeEnd} />
		));
		flush();
		mockTrackSize(getByTestId("track"));
		const thumb = getByTestId("thumb");

		fireEvent.pointerDown(thumb, { pointerId: 1, clientX: 0, clientY: 0 });
		flush();
		fireEvent.pointerMove(thumb, { pointerId: 1, clientX: 10, clientY: 0 });
		flush();
		thumb.blur();
		flush();
		fireEvent.pointerMove(thumb, { pointerId: 1, clientX: 20, clientY: 0 });
		flush();
		fireEvent.pointerUp(thumb, { pointerId: 1, clientX: 20, clientY: 0 });
		flush();

		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([40]);
		expect(thumb).not.toHaveFocus();
	});

	it.each(["thumb", "track"])(
		"calls onChangeEnd once when pointer capture is lost during a drag of the %s",
		(part) => {
			const onChangeEnd = vi.fn();
			const { getByTestId } = render(() => (
				<TestSlider defaultValue={[20]} onChangeEnd={onChangeEnd} />
			));
			flush();
			mockTrackSize(getByTestId("track"));
			const target = getByTestId(part);

			fireEvent.pointerDown(target, { pointerId: 1, clientX: 20, clientY: 0 });
			flush();
			fireEvent.pointerMove(target, { pointerId: 1, clientX: 40, clientY: 0 });
			flush();
			expect(onChangeEnd).not.toHaveBeenCalled();

			// Pointer capture is already released when `lostpointercapture` fires.
			target.releasePointerCapture(1);
			fireEvent(
				target,
				new Event("lostpointercapture", { bubbles: true, cancelable: false }),
			);
			flush();

			// A later `pointerup` should not fire `onChangeEnd` again.
			fireEvent.pointerUp(target, { pointerId: 1, clientX: 40, clientY: 0 });
			flush();

			expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([40]);
		},
	);

	it("does not pull focus back when focus moves to another thumb mid-drag", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<Slider.Root defaultValue={[20, 80]} onChangeEnd={onChangeEnd}>
				<Slider.Track data-testid="track">
					<Slider.Thumb data-testid="thumb-0">
						<Slider.Input />
					</Slider.Thumb>
					<Slider.Thumb data-testid="thumb-1">
						<Slider.Input />
					</Slider.Thumb>
				</Slider.Track>
			</Slider.Root>
		));
		flush();
		mockTrackSize(getByTestId("track"));
		const thumb0 = getByTestId("thumb-0");
		const thumb1 = getByTestId("thumb-1");

		fireEvent.pointerDown(thumb0, { pointerId: 1, clientX: 0, clientY: 0 });
		flush();
		fireEvent.pointerMove(thumb0, { pointerId: 1, clientX: 10, clientY: 0 });
		flush();
		thumb1.focus();
		flush();
		fireEvent.pointerUp(thumb0, { pointerId: 1, clientX: 10, clientY: 0 });
		flush();

		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([30, 80]);
		expect(thumb1).toHaveFocus();
	});
});

describe("Slider in RTL", () => {
	stubPointerCapture();

	afterEach(() => {
		vi.restoreAllMocks();
	});

	function renderSlider(
		props: Slider.SliderRootProps,
		locale: "ar-AE" | "en-US" = "ar-AE",
	) {
		const { getByTestId } = render(() => (
			<I18nProvider locale={locale}>
				<TestSlider defaultValue={[50]} {...props} />
			</I18nProvider>
		));
		flush();
		mockTrackSize(getByTestId("track"));

		return { thumb: getByTestId("thumb"), track: getByTestId("track") };
	}

	it.each([
		["en-US", false, "left", "translateX(-50%)"],
		["en-US", true, "right", "translateX(50%)"],
		["ar-AE", false, "right", "translateX(50%)"],
		["ar-AE", true, "left", "translateX(-50%)"],
	] as const)(
		"centers the thumb on its value (%s, inverted: %s)",
		(locale, inverted, edge, transform) => {
			const { thumb } = renderSlider({ inverted }, locale);

			expect(thumb.style[edge]).toBe("calc(50%)");
			expect(thumb.style.transform).toBe(transform);
		},
	);

	it.each([
		["en-US", false, 70],
		["en-US", true, 30],
		["ar-AE", false, 30],
		["ar-AE", true, 70],
	] as const)(
		"follows the pointer when dragged to the right (%s, inverted: %s)",
		(locale, inverted, expected) => {
			const { thumb } = renderSlider({ inverted }, locale);

			drag(thumb, 2, 10, 50);

			expect(thumb).toHaveAttribute("aria-valuenow", String(expected));
		},
	);

	it("keeps following the pointer after a press on the track", () => {
		const { thumb, track } = renderSlider({});

		// 20px from the left is 80% from the right, where the slider starts.
		drag(track, 1, 10, 20);

		expect(thumb).toHaveAttribute("aria-valuenow", "70");
	});

	it.each([
		["horizontal", "ArrowUp", 51],
		["horizontal", "ArrowDown", 49],
		["horizontal", "ArrowRight", 49],
		["horizontal", "ArrowLeft", 51],
		["vertical", "ArrowUp", 51],
		["vertical", "ArrowDown", 49],
	] as const)("%s: %s sets 50 to %i", (orientation, key, expected) => {
		const { thumb } = renderSlider({ orientation });

		fireEvent.keyDown(thumb, { key });
		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", String(expected));
	});
});

describe("Slider readOnly", () => {
	stubPointerCapture();

	afterEach(() => {
		vi.restoreAllMocks();
	});

	function renderReadOnlySlider() {
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const rendered = render(() => (
			<TestSlider
				defaultValue={[20]}
				readOnly
				onChange={onChange}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();
		return { ...rendered, onChange, onChangeEnd };
	}

	it("exposes the read-only state on a focusable thumb", () => {
		const { getByTestId } = render(() => <TestSlider readOnly />);
		flush();

		const thumb = getByTestId("thumb");
		thumb.focus();

		expect(thumb).toHaveFocus();
		expect(thumb).toHaveAttribute("tabindex", "0");
		expect(thumb).toHaveAttribute("aria-readonly", "true");
		expect(thumb).toHaveAttribute("data-readonly");
	});

	it.each([
		"ArrowLeft",
		"ArrowRight",
		"ArrowUp",
		"ArrowDown",
		"Home",
		"End",
		"PageUp",
		"PageDown",
	])("ignores %s and leaves no pending change on blur", (key) => {
		const { getByTestId, onChange, onChangeEnd } = renderReadOnlySlider();
		const thumb = getByTestId("thumb");
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key });
		flush();
		thumb.blur();
		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", "20");
		expect(onChange).not.toHaveBeenCalled();
		expect(onChangeEnd).not.toHaveBeenCalled();
	});

	it.each(["track", "thumb"])("ignores pointer gestures on the %s", (part) => {
		const { getByTestId, onChange, onChangeEnd } = renderReadOnlySlider();
		mockTrackSize(getByTestId("track"));

		drag(getByTestId(part), 2, 10, 60);

		expect(getByTestId("thumb")).toHaveAttribute("aria-valuenow", "20");
		expect(onChange).not.toHaveBeenCalled();
		expect(onChangeEnd).not.toHaveBeenCalled();
	});

	it("restores the hidden range input after a read-only change event", () => {
		const { container, getByTestId, onChange, onChangeEnd } =
			renderReadOnlySlider();
		const input = container.querySelector("input")!;
		expect(input.readOnly).toBe(true);
		fireEvent.change(input, { target: { value: "60" } });
		flush();

		expect(input.value).toBe("20");
		expect(getByTestId("thumb")).toHaveAttribute("aria-valuenow", "20");
		expect(onChange).not.toHaveBeenCalled();
		expect(onChangeEnd).not.toHaveBeenCalled();
	});

	it("reports a pending keyboard change on blur when readOnly turns on before blur", () => {
		const [readOnly, setReadOnly] = createSignal(false);
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider
				defaultValue={[20]}
				readOnly={readOnly()}
				onChange={onChange}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();
		const thumb = getByTestId("thumb");
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "ArrowRight" });
		flush();
		expect(onChange).toHaveBeenCalledExactlyOnceWith([21]);

		setReadOnly(true);
		flush();
		fireEvent.keyDown(thumb, { key: "ArrowRight" });
		flush();
		thumb.blur();
		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", "21");
		expect(onChange).toHaveBeenCalledExactlyOnceWith([21]);
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([21]);
	});

	it("restores keyboard and pointer edits after mounting read only", () => {
		const [readOnly, setReadOnly] = createSignal(true);
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider
				defaultValue={[20]}
				readOnly={readOnly()}
				onChange={onChange}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();
		const thumb = getByTestId("thumb");
		const track = getByTestId("track");
		mockTrackSize(track);
		thumb.focus();
		flush();

		setReadOnly(false);
		flush();
		expect(thumb).not.toHaveAttribute("aria-readonly");
		expect(thumb).not.toHaveAttribute("data-readonly");
		fireEvent.keyDown(thumb, { key: "ArrowRight" });
		flush();
		thumb.blur();
		flush();
		drag(track, 1, 10, 60);
		drag(thumb, 1, 10);

		expect(thumb).toHaveAttribute("aria-valuenow", "80");
		expect(onChange.mock.calls).toEqual([[[21]], [[60]], [[70]], [[80]]]);
		expect(onChangeEnd.mock.calls).toEqual([[[21]], [[70]], [[80]]]);
	});

	it("ends an active drag and reports its value when readOnly turns on mid-drag", () => {
		const [readOnly, setReadOnly] = createSignal(false);
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider
				defaultValue={[20]}
				readOnly={readOnly()}
				onChange={onChange}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();
		const track = getByTestId("track");
		const thumb = getByTestId("thumb");
		mockTrackSize(track);
		fireEvent.pointerDown(track, { pointerId: 1, clientX: 60, clientY: 0 });
		flush();
		expect(onChange).toHaveBeenCalledExactlyOnceWith([60]);

		setReadOnly(true);
		flush();
		fireEvent.pointerMove(track, { pointerId: 1, clientX: 70, clientY: 0 });
		fireEvent.pointerUp(track, { pointerId: 1, clientX: 70, clientY: 0 });
		flush();

		expect(track.hasPointerCapture(1)).toBe(false);
		expect(thumb).toHaveAttribute("aria-valuenow", "60");
		expect(onChange).toHaveBeenCalledExactlyOnceWith([60]);
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([60]);

		setReadOnly(false);
		flush();
		drag(thumb, 1, 10);

		expect(thumb).toHaveAttribute("aria-valuenow", "70");
		expect(onChangeEnd.mock.calls).toEqual([[[60]], [[70]]]);
	});
});

describe("Slider stepping", () => {
	it("keeps the decimals of a fractional minValue when stepping", () => {
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider
				minValue={0.125}
				maxValue={10}
				step={0.5}
				defaultValue={[0.125]}
				onChange={onChange}
			/>
		));
		flush();
		const thumb = getByTestId("thumb");
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "ArrowRight" });
		flush();
		expect(onChange).toHaveBeenLastCalledWith([0.625]);
		fireEvent.keyDown(thumb, { key: "ArrowRight" });
		flush();
		expect(onChange).toHaveBeenLastCalledWith([1.125]);
		expect(thumb).toHaveAttribute("aria-valuenow", "1.125");
	});
});

describe("Slider locale", () => {
	it("formats the value with the current locale", () => {
		const [locale, setLocale] = createSignal("en-US");

		render(() => (
			<I18nProvider locale={locale()}>
				<Slider.Root defaultValue={[1500]} maxValue={2000}>
					<Slider.Track>
						<Slider.Thumb>
							<Slider.Input />
						</Slider.Thumb>
					</Slider.Track>
				</Slider.Root>
			</I18nProvider>
		));
		flush();

		const thumb = document.querySelector('span[role="slider"]');
		expect(thumb).toHaveAttribute("aria-valuetext", "1,500");

		setLocale("de-DE");
		flush();

		expect(thumb).toHaveAttribute("aria-valuetext", "1.500");
	});
});

describe("Slider reactivity diagnostics", () => {
	it("reports no reactivity diagnostics on mount", () => {
		const diagnostics = captureReactivityDiagnostics();

		try {
			render(() => (
				<Slider.Root defaultValue={[50]}>
					<Slider.Label>Label</Slider.Label>
					<Slider.Track>
						<Slider.Fill />
						<Slider.Thumb>
							<Slider.Input />
						</Slider.Thumb>
					</Slider.Track>
				</Slider.Root>
			));
			flush();

			expect(document.querySelector('span[role="slider"]')).toHaveAttribute(
				"aria-valuetext",
				"50",
			);
			expect(document.querySelector("input")).toHaveValue("50");
			expect(diagnostics.messages()).toEqual([]);
		} finally {
			diagnostics.stop();
		}
	});
});

describe("Slider strict reads", () => {
	it("does not log STRICT_READ_UNTRACKED for function-spread props", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const extra = () => ({ "data-extra": "" });

		try {
			const { container } = render(() => (
				<Slider.Root defaultValue={[50]} validationState="invalid" {...extra}>
					<Slider.Label {...extra}>Label</Slider.Label>
					<Slider.ValueLabel {...extra} />
					<Slider.Track {...extra}>
						<Slider.Fill {...extra} />
						<Slider.Thumb {...extra}>
							<Slider.Input {...extra} />
						</Slider.Thumb>
					</Slider.Track>
					<Slider.Description {...extra}>Description</Slider.Description>
					<Slider.ErrorMessage {...extra}>Error</Slider.ErrorMessage>
				</Slider.Root>
			));
			flush();

			expect(container.querySelectorAll("[data-extra]")).toHaveLength(9);

			const strict = warn.mock.calls
				.map((c) => c.join(" "))
				.filter((m) => m.includes("STRICT_READ_UNTRACKED"));

			expect(strict).toEqual([]);
		} finally {
			warn.mockRestore();
		}
	});
});

describe("Slider hidden form input (#811)", () => {
	function FormSlider(props: { disabled?: boolean }) {
		return (
			<form data-testid="form">
				<Slider.Root defaultValue={[50]} name="wand" disabled={props.disabled}>
					<Slider.Label>Wand length</Slider.Label>
					<Slider.Track>
						<Slider.Fill />
						<Slider.Thumb data-testid="thumb">
							<Slider.Input />
						</Slider.Thumb>
					</Slider.Track>
				</Slider.Root>
			</form>
		);
	}

	it("exposes only the thumb as a slider to assistive technology", () => {
		const { getAllByRole, getByTestId } = render(() => <FormSlider />);
		flush();

		const sliders = getAllByRole("slider");
		expect(sliders).toHaveLength(1);
		expect(sliders[0]).toBe(getByTestId("thumb"));
	});

	it("hides the nested input from everyone and keeps it out of the focus order", () => {
		const { container } = render(() => <FormSlider />);
		flush();

		const input = container.querySelector("input")!;
		expect(input.hidden).toBe(true);
		expect(input).toHaveAttribute("aria-hidden", "true");
		expect(input).toHaveAttribute("tabindex", "-1");
		expect(input).not.toHaveAttribute("aria-labelledby");
		expect(input).not.toHaveAttribute("aria-valuetext");
	});

	it("keeps the input out of the focus order when disabled and moves the state to the thumb", () => {
		const { container, getByTestId } = render(() => <FormSlider disabled />);
		flush();

		expect(container.querySelector("input")).toHaveAttribute("tabindex", "-1");
		expect(getByTestId("thumb")).toHaveAttribute("aria-disabled", "true");
	});

	it("exposes the invalid state on the thumb", () => {
		const { getByTestId } = render(() => (
			<Slider.Root defaultValue={[50]} validationState="invalid">
				<Slider.Track>
					<Slider.Thumb data-testid="thumb">
						<Slider.Input />
					</Slider.Thumb>
				</Slider.Track>
			</Slider.Root>
		));
		flush();

		expect(getByTestId("thumb")).toHaveAttribute("aria-invalid", "true");
	});

	it("moves focus to the thumb when the label is clicked", () => {
		const { getByTestId, getByText } = render(() => <FormSlider />);
		flush();

		fireEvent.click(getByText("Wand length"));
		flush();

		expect(document.activeElement).toBe(getByTestId("thumb"));
	});

	it("does not move focus to the thumb from the label when disabled", () => {
		const { getByTestId, getByText } = render(() => <FormSlider disabled />);
		flush();

		fireEvent.click(getByText("Wand length"));
		flush();

		expect(document.activeElement).not.toBe(getByTestId("thumb"));
	});

	it("keeps focus on the second thumb of a range slider inside a wrapping label", () => {
		const { getAllByRole } = render(() => (
			// biome-ignore lint/a11y/noLabelWithoutControl: the slider inputs are the controls
			<label>
				Price
				<Slider.Root defaultValue={[20, 80]}>
					<Slider.Track>
						<Slider.Thumb>
							<Slider.Input />
						</Slider.Thumb>
						<Slider.Thumb>
							<Slider.Input />
						</Slider.Thumb>
					</Slider.Track>
				</Slider.Root>
			</label>
		));
		flush();

		const thumbs = getAllByRole("slider");
		thumbs[1]!.focus();
		expect(document.activeElement).toBe(thumbs[1]);

		// The click on the thumb triggers label activation, which forwards a
		// click to the first thumb's input.
		fireEvent.click(thumbs[1]!);
		flush();

		expect(document.activeElement).toBe(thumbs[1]);
	});

	it("still submits the value with the form and syncs native changes", () => {
		const { container, getByTestId } = render(() => <FormSlider />);
		flush();

		const form = getByTestId("form") as HTMLFormElement;
		expect([...new FormData(form).entries()]).toEqual([["wand", "50"]]);

		fireEvent.change(container.querySelector("input")!, {
			target: { value: "70" },
		});
		flush();

		expect(getByTestId("thumb")).toHaveAttribute("aria-valuenow", "70");
		expect([...new FormData(form).entries()]).toEqual([["wand", "70"]]);
	});
});

describe("Slider keyboard onChangeEnd", () => {
	stubPointerCapture();

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("calls onChangeEnd on blur after pressing Home", () => {
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider
				defaultValue={[20]}
				onChange={onChange}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();

		const thumb = getByTestId("thumb");
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "Home" });
		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", "0");
		expect(onChange).toHaveBeenCalledExactlyOnceWith([0]);
		expect(onChangeEnd).not.toHaveBeenCalled();

		thumb.blur();
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([0]);
		flush();

		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([0]);
	});

	it("calls onChangeEnd on blur after pressing End", () => {
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider
				defaultValue={[20]}
				onChange={onChange}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();

		const thumb = getByTestId("thumb");
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "End" });
		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", "100");
		expect(onChange).toHaveBeenCalledExactlyOnceWith([100]);
		expect(onChangeEnd).not.toHaveBeenCalled();

		thumb.blur();
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([100]);
		flush();

		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([100]);
	});

	it("does not call onChangeEnd on blur when Home or End does not change the value", () => {
		const onChangeMin = vi.fn();
		const onChangeEndMin = vi.fn();
		const minRender = render(() => (
			<TestSlider
				defaultValue={[0]}
				onChange={onChangeMin}
				onChangeEnd={onChangeEndMin}
			/>
		));
		flush();

		const minThumb = minRender.getByTestId("thumb");
		minThumb.focus();
		flush();
		fireEvent.keyDown(minThumb, { key: "Home" });
		flush();
		minThumb.blur();
		flush();

		expect(onChangeMin).not.toHaveBeenCalled();
		expect(onChangeEndMin).not.toHaveBeenCalled();
		minRender.unmount();

		const onChangeMax = vi.fn();
		const onChangeEndMax = vi.fn();
		const maxRender = render(() => (
			<TestSlider
				defaultValue={[100]}
				onChange={onChangeMax}
				onChangeEnd={onChangeEndMax}
			/>
		));
		flush();

		const maxThumb = maxRender.getByTestId("thumb");
		maxThumb.focus();
		flush();
		fireEvent.keyDown(maxThumb, { key: "End" });
		flush();
		maxThumb.blur();
		flush();

		expect(onChangeMax).not.toHaveBeenCalled();
		expect(onChangeEndMax).not.toHaveBeenCalled();
	});

	it("keeps pending onChangeEnd when Home is pressed again at the bound after a change", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider defaultValue={[20]} onChangeEnd={onChangeEnd} />
		));
		flush();

		const thumb = getByTestId("thumb");
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "Home" });
		flush();
		fireEvent.keyDown(thumb, { key: "Home" });
		flush();
		thumb.blur();
		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", "0");
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([0]);
	});

	it("calls onChangeEnd on blur after pressing Home on the second thumb of a multi-thumb slider", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<Slider.Root
				defaultValue={[20, 80]}
				minStepsBetweenThumbs={5}
				onChangeEnd={onChangeEnd}
			>
				<Slider.Track>
					<Slider.Thumb data-testid="thumb-0">
						<Slider.Input />
					</Slider.Thumb>
					<Slider.Thumb data-testid="thumb-1">
						<Slider.Input />
					</Slider.Thumb>
				</Slider.Track>
			</Slider.Root>
		));
		flush();

		const thumb1 = getByTestId("thumb-1");
		thumb1.focus();
		flush();
		fireEvent.keyDown(thumb1, { key: "Home" });
		flush();
		thumb1.blur();
		flush();

		expect(thumb1).toHaveAttribute("aria-valuenow", "25");
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([20, 25]);
	});

	it("calls onChangeEnd on blur after pressing End on the first thumb of a multi-thumb slider", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<Slider.Root
				defaultValue={[20, 80]}
				minStepsBetweenThumbs={5}
				onChangeEnd={onChangeEnd}
			>
				<Slider.Track>
					<Slider.Thumb data-testid="thumb-0">
						<Slider.Input />
					</Slider.Thumb>
					<Slider.Thumb data-testid="thumb-1">
						<Slider.Input />
					</Slider.Thumb>
				</Slider.Track>
			</Slider.Root>
		));
		flush();

		const thumb0 = getByTestId("thumb-0");
		thumb0.focus();
		flush();
		fireEvent.keyDown(thumb0, { key: "End" });
		flush();
		thumb0.blur();
		flush();

		expect(thumb0).toHaveAttribute("aria-valuenow", "75");
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([75, 80]);
	});

	it("calls onChangeEnd on blur after End on a controlled slider", () => {
		const [value, setValue] = createSignal([20]);
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider
				value={value()}
				onChange={setValue}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();

		const thumb = getByTestId("thumb");
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "End" });
		flush();
		expect(value()).toEqual([100]);

		thumb.blur();
		flush();

		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([100]);
	});

	it("calls onChangeEnd on blur after Home when readOnly turns on before blur", () => {
		const [readOnly, setReadOnly] = createSignal(false);
		const onChange = vi.fn();
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider
				defaultValue={[20]}
				readOnly={readOnly()}
				onChange={onChange}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();

		const thumb = getByTestId("thumb");
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "Home" });
		flush();
		expect(onChange).toHaveBeenCalledExactlyOnceWith([0]);

		setReadOnly(true);
		flush();
		thumb.blur();
		flush();

		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([0]);
	});

	it("calls onChangeEnd when onChange blurs the thumb synchronously after Home", () => {
		const diagnostics = captureReactivityDiagnostics();
		let thumbEl!: HTMLElement;
		const onChangeEnd = vi.fn();

		try {
			const { getByTestId } = render(() => (
				<TestSlider
					defaultValue={[20]}
					onChange={() => {
						thumbEl.blur();
					}}
					onChangeEnd={onChangeEnd}
				/>
			));
			flush();

			thumbEl = getByTestId("thumb");
			thumbEl.focus();
			flush();
			fireEvent.keyDown(thumbEl, { key: "Home" });
			flush();

			expect(thumbEl).toHaveAttribute("aria-valuenow", "0");
			expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([0]);
			expect(diagnostics.messages()).toEqual([]);

			// Refocusing and blurring without editing must not replay the prior change.
			thumbEl.focus();
			flush();
			thumbEl.blur();
			flush();

			expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([0]);
		} finally {
			diagnostics.stop();
		}
	});

	it("reports the clamped controlled value when onChange clamps and blurs after End", () => {
		let thumbEl!: HTMLElement;
		const [value, setValue] = createSignal([20]);
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider
				value={value()}
				onChange={(next) => {
					setValue([Math.min(next[0]!, 80)]);
					thumbEl.blur();
				}}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();

		thumbEl = getByTestId("thumb");
		thumbEl.focus();
		flush();
		fireEvent.keyDown(thumbEl, { key: "End" });
		flush();

		expect(thumbEl).toHaveAttribute("aria-valuenow", "80");
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([80]);

		thumbEl.focus();
		flush();
		thumbEl.blur();
		flush();

		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([80]);
	});

	it("reports the clamped controlled value when onChange clamps, flushes, and blurs after End", () => {
		let thumbEl!: HTMLElement;
		const [value, setValue] = createSignal([20]);
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider
				value={value()}
				onChange={(next) => {
					setValue([Math.min(next[0]!, 80)]);
					flush();
					thumbEl.blur();
				}}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();

		thumbEl = getByTestId("thumb");
		thumbEl.focus();
		flush();
		fireEvent.keyDown(thumbEl, { key: "End" });
		flush();

		expect(thumbEl).toHaveAttribute("aria-valuenow", "80");
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([80]);
	});

	it("reports the retained controlled value when onChange rejects End and blurs", () => {
		let thumbEl!: HTMLElement;
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider
				value={[20]}
				onChange={() => {
					thumbEl.blur();
				}}
				onChangeEnd={onChangeEnd}
			/>
		));
		flush();

		thumbEl = getByTestId("thumb");
		thumbEl.focus();
		flush();
		fireEvent.keyDown(thumbEl, { key: "End" });
		flush();

		expect(thumbEl).toHaveAttribute("aria-valuenow", "20");
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([20]);
	});

	it("reports the updated value when blur occurs immediately after End before flush", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider defaultValue={[20]} onChangeEnd={onChangeEnd} />
		));
		flush();

		const thumb = getByTestId("thumb");
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "End" });
		thumb.blur();
		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", "100");
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([100]);
	});

	it.each([
		{ key: "ArrowRight", expected: 21 },
		{ key: "ArrowLeft", expected: 19 },
		{ key: "PageUp", expected: 30 },
		{ key: "PageDown", expected: 10 },
	])(
		"reports the updated value when blur occurs immediately after $key before flush (#918)",
		({ key, expected }) => {
			const onChange = vi.fn();
			const onChangeEnd = vi.fn();
			const { getByTestId } = render(() => (
				<TestSlider
					defaultValue={[20]}
					onChange={onChange}
					onChangeEnd={onChangeEnd}
				/>
			));
			flush();

			const thumb = getByTestId("thumb");
			thumb.focus();
			flush();
			fireEvent.keyDown(thumb, { key });
			thumb.blur();
			flush();

			expect(thumb).toHaveAttribute("aria-valuenow", String(expected));
			expect(onChange).toHaveBeenCalledExactlyOnceWith([expected]);
			expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([expected]);
		},
	);

	it("calls onChangeEnd once with the latest value when onChange blurs the thumb synchronously after an arrow key (#918)", () => {
		const diagnostics = captureReactivityDiagnostics();
		let thumbEl!: HTMLElement;
		const onChangeEnd = vi.fn();

		try {
			const { getByTestId } = render(() => (
				<TestSlider
					defaultValue={[20]}
					onChange={() => {
						thumbEl.blur();
					}}
					onChangeEnd={onChangeEnd}
				/>
			));
			flush();

			thumbEl = getByTestId("thumb");
			thumbEl.focus();
			flush();
			fireEvent.keyDown(thumbEl, { key: "ArrowRight" });
			flush();

			expect(thumbEl).toHaveAttribute("aria-valuenow", "21");
			expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([21]);
			expect(diagnostics.messages()).toEqual([]);

			thumbEl.focus();
			flush();
			thumbEl.blur();
			flush();

			expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([21]);
		} finally {
			diagnostics.stop();
		}
	});

	it("reports the latest value when several arrow keys and a blur run before flush (#918)", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider defaultValue={[20]} onChangeEnd={onChangeEnd} />
		));
		flush();

		const thumb = getByTestId("thumb");
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "ArrowRight" });
		flush();
		fireEvent.keyDown(thumb, { key: "ArrowRight" });
		thumb.blur();
		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", "22");
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([22]);
	});

	it("still calls onChangeEnd on blur after an arrow key at the bound (#918)", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider defaultValue={[100]} onChangeEnd={onChangeEnd} />
		));
		flush();

		const thumb = getByTestId("thumb");
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "ArrowRight" });
		thumb.blur();
		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", "100");
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([100]);
	});

	it.each(["Home", "ArrowRight"])(
		"calls onChangeEnd when the slider unmounts after %s and a blur before flush",
		(key) => {
			const diagnostics = captureReactivityDiagnostics();
			try {
				const [show, setShow] = createSignal(true);
				const onChangeEnd = vi.fn();
				const { getByTestId } = render(() => (
					<Show when={show()}>
						<TestSlider defaultValue={[20]} onChangeEnd={onChangeEnd} />
					</Show>
				));
				flush();

				const thumb = getByTestId("thumb");
				thumb.focus();
				flush();
				fireEvent.keyDown(thumb, { key });
				thumb.blur();
				setShow(false);
				flush();

				const expected = key === "Home" ? 0 : 21;
				expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([expected]);
				expect(diagnostics.messages()).toEqual([]);
			} finally {
				diagnostics.stop();
			}
		},
	);

	it("does not fire a duplicate onChangeEnd on blur when a drag follows Home", () => {
		const onChangeEnd = vi.fn();
		const { getByTestId } = render(() => (
			<TestSlider defaultValue={[20]} onChangeEnd={onChangeEnd} />
		));
		flush();

		const track = getByTestId("track");
		const thumb = getByTestId("thumb");
		mockTrackSize(track);

		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "Home" });
		flush();
		expect(thumb).toHaveAttribute("aria-valuenow", "0");

		drag(thumb, 1, 10);
		expect(thumb).toHaveAttribute("aria-valuenow", "10");
		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([10]);

		thumb.blur();
		flush();

		expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([10]);
	});
});

describe("Slider form reset", () => {
	it("keeps the hidden input synced synchronously with defaultValue when form.reset() runs without prior edits", () => {
		let form!: HTMLFormElement;
		const { getByTestId } = render(() => (
			<form ref={form}>
				<Slider.Root name="volume" defaultValue={[25]}>
					<Slider.Track>
						<Slider.Thumb data-testid="thumb">
							<Slider.Input data-testid="input" />
						</Slider.Thumb>
					</Slider.Track>
				</Slider.Root>
			</form>
		));
		flush();

		const input = getByTestId("input") as HTMLInputElement;
		expect(input.value).toBe("25");
		expect(new FormData(form).get("volume")).toBe("25");

		form.reset();

		expect(getByTestId("thumb")).toHaveAttribute("aria-valuenow", "25");
		expect(input.value).toBe("25");
		expect(new FormData(form).get("volume")).toBe("25");
	});

	it("restores the hidden input to defaultValue after edits and form.reset()", () => {
		let form!: HTMLFormElement;
		const { getByTestId } = render(() => (
			<form ref={form}>
				<Slider.Root name="volume" defaultValue={[25]}>
					<Slider.Track>
						<Slider.Thumb data-testid="thumb">
							<Slider.Input data-testid="input" />
						</Slider.Thumb>
					</Slider.Track>
				</Slider.Root>
			</form>
		));
		flush();

		const thumb = getByTestId("thumb");
		const input = getByTestId("input") as HTMLInputElement;
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "End" });
		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", "100");
		expect(new FormData(form).get("volume")).toBe("100");

		form.reset();
		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", "25");
		expect(input.value).toBe("25");
		expect(new FormData(form).get("volume")).toBe("25");
	});

	it("keeps the hidden input synced when clicking a reset button on an edited or unmoved slider", () => {
		let form!: HTMLFormElement;
		const { getByTestId } = render(() => (
			<form ref={form}>
				<Slider.Root name="volume" defaultValue={[25]}>
					<Slider.Track>
						<Slider.Thumb data-testid="thumb">
							<Slider.Input data-testid="input" />
						</Slider.Thumb>
					</Slider.Track>
				</Slider.Root>
				<button type="reset" data-testid="reset">
					Reset
				</button>
			</form>
		));
		flush();

		const thumb = getByTestId("thumb");
		const input = getByTestId("input") as HTMLInputElement;
		const resetBtn = getByTestId("reset");

		// Unmoved click
		fireEvent.click(resetBtn);
		flush();
		expect(input.value).toBe("25");
		expect(new FormData(form).get("volume")).toBe("25");

		// Edited click
		thumb.focus();
		flush();
		fireEvent.keyDown(thumb, { key: "End" });
		flush();
		expect(new FormData(form).get("volume")).toBe("100");

		fireEvent.click(resetBtn);
		flush();
		expect(thumb).toHaveAttribute("aria-valuenow", "25");
		expect(input.value).toBe("25");
		expect(new FormData(form).get("volume")).toBe("25");
	});

	it("keeps the hidden input synced with a controlled value after parent updates and form.reset()", () => {
		let form!: HTMLFormElement;
		const [value, setValue] = createSignal([25]);
		const onChange = vi.fn();
		const { getByTestId } = render(() => (
			<form ref={form}>
				<Slider.Root name="volume" value={value()} onChange={onChange}>
					<Slider.Track>
						<Slider.Thumb data-testid="thumb">
							<Slider.Input data-testid="input" />
						</Slider.Thumb>
					</Slider.Track>
				</Slider.Root>
			</form>
		));
		flush();

		const thumb = getByTestId("thumb");
		const input = getByTestId("input") as HTMLInputElement;
		expect(new FormData(form).get("volume")).toBe("25");

		// Update the controlled value after mount to verify `defaultValue` stays in sync.
		setValue([75]);
		flush();
		expect(thumb).toHaveAttribute("aria-valuenow", "75");
		expect(input.value).toBe("75");
		expect(new FormData(form).get("volume")).toBe("75");

		form.reset();

		expect(thumb).toHaveAttribute("aria-valuenow", "75");
		expect(input.value).toBe("75");
		expect(new FormData(form).get("volume")).toBe("75");

		flush();

		expect(thumb).toHaveAttribute("aria-valuenow", "75");
		expect(input.value).toBe("75");
		expect(new FormData(form).get("volume")).toBe("75");
	});

	it("keeps both hidden inputs synced synchronously on an unmoved multi-thumb slider after form.reset()", () => {
		let form!: HTMLFormElement;
		const { getByTestId } = render(() => (
			<form ref={form}>
				<Slider.Root name="range" defaultValue={[20, 80]}>
					<Slider.Track>
						<Slider.Thumb data-testid="thumb-0">
							<Slider.Input />
						</Slider.Thumb>
						<Slider.Thumb data-testid="thumb-1">
							<Slider.Input />
						</Slider.Thumb>
					</Slider.Track>
				</Slider.Root>
			</form>
		));
		flush();

		expect(new FormData(form).getAll("range")).toEqual(["20", "80"]);

		form.reset();

		expect(getByTestId("thumb-0")).toHaveAttribute("aria-valuenow", "20");
		expect(getByTestId("thumb-1")).toHaveAttribute("aria-valuenow", "80");
		expect(new FormData(form).getAll("range")).toEqual(["20", "80"]);
	});

	it("keeps both hidden inputs synced on a multi-thumb slider after editing one thumb and calling form.reset()", () => {
		let form!: HTMLFormElement;
		const { getByTestId } = render(() => (
			<form ref={form}>
				<Slider.Root name="range" defaultValue={[20, 80]}>
					<Slider.Track>
						<Slider.Thumb data-testid="thumb-0">
							<Slider.Input />
						</Slider.Thumb>
						<Slider.Thumb data-testid="thumb-1">
							<Slider.Input />
						</Slider.Thumb>
					</Slider.Track>
				</Slider.Root>
			</form>
		));
		flush();

		const thumb0 = getByTestId("thumb-0");
		const thumb1 = getByTestId("thumb-1");
		thumb1.focus();
		flush();
		fireEvent.keyDown(thumb1, { key: "End" });
		flush();
		expect(new FormData(form).getAll("range")).toEqual(["20", "100"]);

		form.reset();
		flush();

		expect(thumb0).toHaveAttribute("aria-valuenow", "20");
		expect(thumb1).toHaveAttribute("aria-valuenow", "80");
		expect(new FormData(form).getAll("range")).toEqual(["20", "80"]);
	});

	it("forwards user ref on Slider.Input while syncing on form.reset()", () => {
		let form!: HTMLFormElement;
		let inputRef: HTMLInputElement | undefined;
		render(() => (
			<form ref={form}>
				<Slider.Root name="volume" defaultValue={[15]}>
					<Slider.Track>
						<Slider.Thumb>
							<Slider.Input ref={(el) => (inputRef = el)} />
						</Slider.Thumb>
					</Slider.Track>
				</Slider.Root>
			</form>
		));
		flush();

		expect(inputRef).toBeInstanceOf(HTMLInputElement);
		expect(inputRef?.value).toBe("15");

		form.reset();

		expect(inputRef?.value).toBe("15");
		expect(new FormData(form).get("volume")).toBe("15");
	});
});
