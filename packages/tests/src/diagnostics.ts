import { OBSERVE } from "solid-js";
import { attribution } from "solid-js/attribution";

/**
 * Captures the reactivity diagnostics a test cares about: untracked strict
 * reads and effects that relay state by writing signals.
 * The EFFECT_* findings come from the attribution engine, so it is enabled for
 * the capture. Call `stop()` when done, ideally in a `finally` block.
 */
export function captureReactivityDiagnostics() {
	const release = attribution.enable({ log: false });
	const capture = OBSERVE!.diagnostics.capture();
	return {
		/** The messages of the matching diagnostics so far. */
		messages: () =>
			capture.events
				.filter((event) =>
					/^(STRICT_READ_UNTRACKED|EFFECT_WRITES_OWN_SOURCE|EFFECT_RELAY_TEAR)$/.test(
						event.code,
					),
				)
				.map((event) => event.message),
		clear: () => capture.clear(),
		stop: () => {
			capture.stop();
			release();
		},
	};
}
