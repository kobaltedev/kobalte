export interface BenchHandle {
	target: string;
	scenario: string;
	mount: () => void;
	unmount: () => void;
}

export type TimedEvent = "pointerdown" | "pointerup" | "keydown";

export interface EventTiming {
	/** Event dispatch -> first moment the DOM holds the expected state. */
	domMs: number;
	/** Event dispatch -> the frame showing that state has been produced. */
	paintMs: number;
	/** Animation frames waited for; paintMs is quantized to these. */
	frames: number;
}

export interface EventPaintTimer {
	/**
	 * `domCheck` must not read layout: it runs on every DOM mutation batch.
	 * `paintCheck` runs once per frame and may read layout.
	 */
	arm: (
		eventType: TimedEvent,
		domCheck: () => boolean,
		paintCheck: () => boolean,
	) => void;
	wait: () => Promise<EventTiming>;
}

declare global {
	interface Window {
		__bench?: BenchHandle;
		__hydrateMs?: number;
		__eventPaint?: EventPaintTimer;
	}
}

/**
 * Waits until after the browser has committed a paint frame.
 * Standard technique from js-framework-benchmark:
 * rAF fires before paint; posting a MessageChannel task inside rAF runs right after paint.
 */
export function afterNextPaint(): Promise<number> {
	return new Promise((resolve) => {
		requestAnimationFrame(() => {
			const channel = new MessageChannel();
			channel.port1.onmessage = () => resolve(performance.now());
			channel.port2.postMessage(null);
		});
	});
}

/**
 * Resolves after the first painted frame for which `isReady` holds. Solid and
 * React hydration both use this, armed at the same point (right after the
 * hydrate call), so neither is charged for an extra frame.
 */
export async function afterPaintWhen(isReady: () => boolean): Promise<number> {
	let end = await afterNextPaint();
	while (!isReady()) end = await afterNextPaint();
	return end;
}

function createEventPaintTimer(): EventPaintTimer {
	let pending: Promise<EventTiming> | undefined;

	return {
		arm(eventType, domCheck, paintCheck) {
			pending = new Promise<EventTiming>((resolve, reject) => {
				let t0 = 0;
				let domAt: number | undefined;
				let frames = 0;
				let finished = false;

				const noteDom = () => {
					if (domAt === undefined && domCheck()) domAt = performance.now();
				};
				// Focus moves don't mutate the DOM, so they are observed separately.
				const onFocus = () => queueMicrotask(noteDom);
				const observer = new MutationObserver(noteDom);

				const cleanup = () => {
					finished = true;
					clearTimeout(timeoutId);
					observer.disconnect();
					window.removeEventListener(eventType, onEvent, true);
					window.removeEventListener("focusin", onFocus, true);
				};
				const timeoutId = setTimeout(() => {
					cleanup();
					reject(
						new Error(
							`Timed out waiting for "${eventType}" event + paint completion`,
						),
					);
				}, 5000);

				const poll = () => {
					requestAnimationFrame(() => {
						if (finished) return;
						frames++;
						noteDom();
						if (domAt === undefined || !paintCheck()) {
							poll();
							return;
						}
						const domMs = domAt - t0;
						const ch = new MessageChannel();
						ch.port1.onmessage = () => {
							if (finished) return;
							const paintMs = performance.now() - t0;
							cleanup();
							resolve({ domMs, paintMs, frames });
						};
						ch.port2.postMessage(null);
					});
				};

				const onEvent = () => {
					window.removeEventListener(eventType, onEvent, true);
					t0 = performance.now();
					observer.observe(document, {
						subtree: true,
						childList: true,
						attributes: true,
					});
					window.addEventListener("focusin", onFocus, true);
					poll();
				};

				window.addEventListener(eventType, onEvent, true);
			});
		},
		wait() {
			if (!pending) {
				return Promise.reject(
					new Error("__eventPaint.wait() called without arm()"),
				);
			}
			const p = pending;
			pending = undefined;
			return p;
		},
	};
}

export function registerBench(handle: BenchHandle) {
	window.__bench = handle;
	window.__eventPaint = createEventPaintTimer();
	const params = new URLSearchParams(window.location.search);
	if (params.get("autorun") !== "0") {
		handle.mount();
	}
}
